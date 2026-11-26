import type {
  AttackStrategy,
  PatternWorkerInboundMessage,
  PatternWorkerOutboundMessage,
  SpeedMode,
} from '../types/pinlab'
import {
  buildSmartPatternSeeds,
  encodePatternKey,
  MID_NODE_TABLE,
} from '../utils/patternSecurity'
import { getPhoneLockoutSeconds } from '../utils/pinSecurity'

let running = false
let paused = false
let speedMode: SpeedMode = 'live'
let strategy: AttackStrategy = 'sequential'
let phoneProtection = false
let autoWipe = false

let targetPattern: number[] = []
let targetLen = 0
let minLen = 4
let maxLen = 9
let currentLen = 4

// Iterative DFS state (zero recursion, pause/resume safe)
let dfsPath: number[] = []
const dfsNext = new Int32Array(10)
let dfsMask = 0

// Smart seeds state
let smartSeeds: number[][] = []
let smartSet = new Set<string>()
let smartCursor = 0
let phase: 'smart' | 'dfs' = 'dfs'

let attempts = 0
let lastShownPattern: number[] = []
let simulatedLockoutSec = 0
let accumulatedElapsedMs = 0
let segmentStartMs = 0
let lastPostMs = 0
let timerId: number | null = null

const maxYieldChannel = new MessageChannel()
maxYieldChannel.port1.onmessage = () => {
  runSlice()
}

function clearScheduledTick() {
  if (timerId !== null) {
    self.clearTimeout(timerId)
    timerId = null
  }
}

function post(msg: PatternWorkerOutboundMessage) {
  self.postMessage(msg)
}

function getElapsedMs(): number {
  if (paused || !running) return accumulatedElapsedMs
  return accumulatedElapsedMs + (performance.now() - segmentStartMs)
}

function calcRatePerSec(count: number, elapsedMs: number): number {
  const safeMs = Math.max(elapsedMs, 0.1)
  return Math.round((count / safeMs) * 1000)
}

function initDfsForLength(len: number) {
  currentLen = len
  dfsPath = []
  dfsNext.fill(0)
  dfsMask = 0
}

function matchesTarget(candidate: number[]): boolean {
  if (candidate.length !== targetLen) return false
  for (let i = 0; i < targetLen; i++) {
    if (candidate[i] !== targetPattern[i]) return false
  }
  return true
}

/**
 * Advances iterative DFS to the next valid pattern without allocating a copy.
 * Returns reference to internal dfsPath (copy only when emitting to main thread), or null when done.
 */
function nextPatternRef(): number[] | null {
  if (phase === 'smart') {
    if (smartCursor < smartSeeds.length) {
      return smartSeeds[smartCursor++]
    }
    phase = 'dfs'
  }

  while (currentLen <= maxLen) {
    while (dfsPath.length > 0 || dfsNext[0] < 9) {
      const depth = dfsPath.length
      if (depth === currentLen) {
        // Check if already tested in smart phase
        let skip = false
        if (smartSet.size > 0) {
          let key = ''
          for (let i = 0; i < currentLen; i++) key += dfsPath[i]
          if (smartSet.has(key)) skip = true
        }

        if (skip) {
          const popped = dfsPath.pop()!
          dfsMask &= ~(1 << popped)
          dfsNext[depth - 1]++
          continue
        }

        // Valid leaf found; copy into lastShownPattern before backtracking if needed
        lastShownPattern = dfsPath.slice()
        const popped = dfsPath.pop()!
        dfsMask &= ~(1 << popped)
        dfsNext[depth - 1]++
        return lastShownPattern
      }

      const candidate = dfsNext[depth]
      if (candidate >= 9) {
        if (depth === 0) break
        const popped = dfsPath.pop()!
        dfsMask &= ~(1 << popped)
        dfsNext[depth - 1]++
        continue
      }

      const last = depth > 0 ? dfsPath[depth - 1] : -1
      const mid = last === -1 ? -1 : MID_NODE_TABLE[last][candidate]
      if (
        (dfsMask & (1 << candidate)) !== 0 ||
        (mid !== -1 && (dfsMask & (1 << mid)) === 0)
      ) {
        dfsNext[depth]++
        continue
      }

      dfsPath.push(candidate)
      dfsMask |= 1 << candidate
      dfsNext[depth + 1] = 0
    }

    if (currentLen < maxLen) {
      initDfsForLength(currentLen + 1)
    } else {
      break
    }
  }

  return null
}

function recordMissDelay(): number {
  if (!phoneProtection) return 0
  const sec = getPhoneLockoutSeconds(attempts)
  if (sec > 0) simulatedLockoutSec += sec
  return sec
}

function getLiveBatchSize(): number {
  if (minLen === maxLen) {
    if (minLen <= 4) return 18
    if (minLen === 5) return 90
    if (minLen === 6) return 320
    return 1_200
  }
  return 600
}

function runSingleStep(delayMs: number) {
  if (!running || paused) return

  const cand = nextPatternRef()
  if (cand === null) {
    const elapsedMs = getElapsedMs()
    running = false
    clearScheduledTick()
    post({
      type: 'exhausted',
      attempts,
      elapsedMs,
      ratePerSec: calcRatePerSec(attempts, elapsedMs),
      simulatedLockoutSec,
    })
    return
  }

  attempts++
  lastShownPattern = cand.slice()

  if (matchesTarget(cand)) {
    const elapsedMs = getElapsedMs()
    running = false
    clearScheduledTick()
    post({
      type: 'matched',
      foundPattern: lastShownPattern,
      attempts,
      elapsedMs,
      ratePerSec: calcRatePerSec(attempts, elapsedMs),
      simulatedLockoutSec,
      phase,
    })
    return
  }

  const penalty = recordMissDelay()
  const elapsedMs = getElapsedMs()

  if (phoneProtection && autoWipe && attempts >= 10) {
    running = false
    clearScheduledTick()
    post({
      type: 'wiped',
      attempts,
      elapsedMs,
      simulatedLockoutSec,
    })
    return
  }

  post({
    type: 'progress',
    currentPattern: lastShownPattern,
    attempts,
    elapsedMs,
    ratePerSec: calcRatePerSec(attempts, elapsedMs),
    simulatedLockoutSec,
    phase,
  })

  const nextDelay =
    phoneProtection && attempts < 10 && penalty > 0 ? 280 : delayMs
  timerId = self.setTimeout(runSlice, nextDelay)
}

function runSlice() {
  if (!running || paused) return

  if (phoneProtection && autoWipe) {
    runSingleStep(speedMode === 'max' ? 40 : speedMode === 'enclave' ? 80 : 120)
    return
  }

  if (phoneProtection && speedMode !== 'max' && attempts < 9) {
    runSingleStep(speedMode === 'enclave' ? 80 : 120)
    return
  }

  if (speedMode === 'enclave') {
    runSingleStep(80)
    return
  }

  if (speedMode === 'max') {
    const sliceDeadline = performance.now() + 12

    while (performance.now() < sliceDeadline) {
      const cand = nextPatternRef()
      if (cand === null) {
        const elapsedMs = getElapsedMs()
        running = false
        clearScheduledTick()
        post({
          type: 'exhausted',
          attempts,
          elapsedMs,
          ratePerSec: calcRatePerSec(attempts, elapsedMs),
          simulatedLockoutSec,
        })
        return
      }

      attempts++
      if (matchesTarget(cand)) {
        const found = cand.slice()
        const elapsedMs = getElapsedMs()
        running = false
        clearScheduledTick()
        post({
          type: 'matched',
          foundPattern: found,
          attempts,
          elapsedMs,
          ratePerSec: calcRatePerSec(attempts, elapsedMs),
          simulatedLockoutSec,
          phase,
        })
        return
      }
      recordMissDelay()
    }

    const now = performance.now()
    if (now - lastPostMs >= 16) {
      lastPostMs = now
      const elapsedMs = getElapsedMs()
      post({
        type: 'progress',
        currentPattern: lastShownPattern,
        attempts,
        elapsedMs,
        ratePerSec: calcRatePerSec(attempts, elapsedMs),
        simulatedLockoutSec,
        phase,
      })
    }

    maxYieldChannel.port2.postMessage(undefined)
    return
  }

  // 'live' 60fps calibrated slice
  const batch = getLiveBatchSize()
  for (let i = 0; i < batch; i++) {
    const cand = nextPatternRef()
    if (cand === null) {
      const elapsedMs = getElapsedMs()
      running = false
      clearScheduledTick()
      post({
        type: 'exhausted',
        attempts,
        elapsedMs,
        ratePerSec: calcRatePerSec(attempts, elapsedMs),
        simulatedLockoutSec,
      })
      return
    }
    attempts++
    if (matchesTarget(cand)) {
      const found = cand.slice()
      const elapsedMs = getElapsedMs()
      running = false
      clearScheduledTick()
      post({
        type: 'matched',
        foundPattern: found,
        attempts,
        elapsedMs,
        ratePerSec: calcRatePerSec(attempts, elapsedMs),
        simulatedLockoutSec,
        phase,
      })
      return
    }
    recordMissDelay()
  }

  const elapsedMs = getElapsedMs()
  post({
    type: 'progress',
    currentPattern: lastShownPattern,
    attempts,
    elapsedMs,
    ratePerSec: calcRatePerSec(attempts, elapsedMs),
    simulatedLockoutSec,
    phase,
  })

  timerId = self.setTimeout(runSlice, 16)
}

self.onmessage = (event: MessageEvent<PatternWorkerInboundMessage>) => {
  const data = event.data

  if (data.type === 'start') {
    clearScheduledTick()
    speedMode = data.speedMode
    strategy = data.strategy
    phoneProtection = data.phoneProtection
    autoWipe = data.autoWipe
    targetPattern = data.targetPattern.slice()
    targetLen = targetPattern.length

    if (data.lengthTarget === 'all') {
      minLen = 4
      maxLen = 9
    } else {
      minLen = data.lengthTarget
      maxLen = data.lengthTarget
    }

    initDfsForLength(minLen)

    if (strategy === 'dictionary') {
      smartSeeds = buildSmartPatternSeeds(data.lengthTarget)
      smartSet = new Set(smartSeeds.map(encodePatternKey))
      smartCursor = 0
      phase = smartSeeds.length > 0 ? 'smart' : 'dfs'
    } else {
      smartSeeds = []
      smartSet = new Set()
      smartCursor = 0
      phase = 'dfs'
    }

    attempts = 0
    lastShownPattern = []
    simulatedLockoutSec = 0
    accumulatedElapsedMs = 0
    paused = false
    running = true
    segmentStartMs = performance.now()
    lastPostMs = 0
    runSlice()
    return
  }

  if (data.type === 'pause') {
    if (!running || paused) return
    accumulatedElapsedMs += performance.now() - segmentStartMs
    paused = true
    clearScheduledTick()
    post({
      type: 'paused',
      currentPattern: lastShownPattern,
      attempts,
      elapsedMs: accumulatedElapsedMs,
      ratePerSec: calcRatePerSec(attempts, accumulatedElapsedMs),
      simulatedLockoutSec,
      phase,
    })
    return
  }

  if (data.type === 'resume') {
    if (!running || !paused) return
    paused = false
    segmentStartMs = performance.now()
    runSlice()
    return
  }

  if (data.type === 'stop') {
    const elapsedMs = getElapsedMs()
    running = false
    paused = false
    clearScheduledTick()
    post({
      type: 'stopped',
      attempts,
      elapsedMs,
      simulatedLockoutSec,
    })
  }
}
