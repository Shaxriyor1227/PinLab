import type {
  AttackStrategy,
  SearchPhase,
  SpeedMode,
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from '../types/pinlab'
import {
  buildSmartDictionaryIndices,
  getPhoneLockoutSeconds,
} from '../utils/pinSecurity'

let running = false
let paused = false
let pinLength = 4
let maxCombinations = 0
let minNonZero = 1000
let canMatch = false
let targetNumber = -1

let speedMode: SpeedMode = 'live'
let strategy: AttackStrategy = 'sequential'
let phoneProtection = false
let autoWipe = false

let dictIndices: number[] = []
let dictSet = new Set<number>()
let dictCursor = 0
let mainCursor = 0
let zeroCursor = 0
let seqCursor = 0
let phase: SearchPhase = 'sequential'

let attempts = 0
let lastGuessStr = '0000'
let simulatedLockoutSec = 0
let lastLockoutStepSec = 0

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

function formatPin(value: number, length: number): string {
  return value.toString().padStart(length, '0')
}

function getElapsedMs(): number {
  if (paused || !running) {
    return accumulatedElapsedMs
  }
  return accumulatedElapsedMs + (performance.now() - segmentStartMs)
}

function calcRatePerSec(count: number, elapsedMs: number): number {
  const safeMs = Math.max(elapsedMs, 0.1)
  return Math.round((count / safeMs) * 1000)
}

function post(msg: WorkerOutboundMessage) {
  self.postMessage(msg)
}

function getLiveBatchSize(length: number): number {
  switch (length) {
    case 2:
      return 2
    case 3:
      return 12
    case 4:
      return 95
    case 5:
      return 750
    case 6:
    default:
      return 2_500
  }
}

function nextCandidate(): number | null {
  if (strategy === 'sequential') {
    if (seqCursor < maxCombinations) {
      return seqCursor++
    }
    return null
  }

  // Smart search: 1) dictionary -> 2) 10^(L-1)..10^L-1 -> 3) 0..10^(L-1)-1
  if (phase === 'dictionary') {
    if (dictCursor < dictIndices.length) {
      return dictIndices[dictCursor++]
    }
    phase = 'main_range'
  }

  if (phase === 'main_range') {
    while (mainCursor < maxCombinations) {
      const val = mainCursor++
      if (!dictSet.has(val)) {
        return val
      }
    }
    phase = 'leading_zero'
  }

  while (zeroCursor < minNonZero) {
    const val = zeroCursor++
    if (!dictSet.has(val)) {
      return val
    }
  }

  return null
}

function recordMissDelay(): number {
  if (!phoneProtection) return 0
  const sec = getPhoneLockoutSeconds(attempts)
  if (sec > 0) {
    simulatedLockoutSec += sec
  }
  return sec
}

function runSingleStep(stepDelayMs: number) {
  if (!running || paused) return

  const candidate = nextCandidate()
  if (candidate === null) {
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
  lastGuessStr = formatPin(candidate, pinLength)

  if (canMatch && candidate === targetNumber) {
    const elapsedMs = getElapsedMs()
    running = false
    clearScheduledTick()
    post({
      type: 'matched',
      foundPin: lastGuessStr,
      attempts,
      elapsedMs,
      ratePerSec: calcRatePerSec(attempts, elapsedMs),
      simulatedLockoutSec,
      phase,
    })
    return
  }

  const penaltySec = recordMissDelay()
  lastLockoutStepSec = penaltySec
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
    currentGuess: lastGuessStr,
    attempts,
    elapsedMs,
    ratePerSec: calcRatePerSec(attempts, elapsedMs),
    simulatedLockoutSec,
    lockoutCountdownSec: penaltySec,
    phase,
  })

  if (stepDelayMs >= 0) {
    const nextDelay =
      phoneProtection && attempts < 10 && penaltySec > 0 ? 280 : stepDelayMs
    timerId = self.setTimeout(runSlice, nextDelay)
  }
}

function runSlice() {
  if (!running || paused) return

  // If phone protection + auto-wipe is enabled, strictly step through attempts 1..10
  if (phoneProtection && autoWipe) {
    runSingleStep(speedMode === 'max' ? 40 : speedMode === 'enclave' ? 80 : 120)
    return
  }

  // If phone protection is enabled without auto-wipe, animate first 9 attempts in Live/Enclave
  // so user sees exponential lockout tiers, then proceed at full chosen speed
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
    let lastVal = 0

    if (strategy === 'sequential') {
      while (seqCursor < maxCombinations) {
        const innerEnd = Math.min(seqCursor + 10_000, maxCombinations)
        for (; seqCursor < innerEnd; seqCursor++) {
          lastVal = seqCursor
          attempts++
          if (canMatch && seqCursor === targetNumber) {
            const foundPin = formatPin(seqCursor, pinLength)
            const elapsedMs = getElapsedMs()
            running = false
            clearScheduledTick()
            post({
              type: 'matched',
              foundPin,
              attempts,
              elapsedMs,
              ratePerSec: calcRatePerSec(attempts, elapsedMs),
              simulatedLockoutSec,
              phase: 'sequential',
            })
            return
          }
          recordMissDelay()
        }
        if (performance.now() >= sliceDeadline) {
          break
        }
      }
    } else {
      while (performance.now() < sliceDeadline) {
        const candidate = nextCandidate()
        if (candidate === null) {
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
        lastVal = candidate
        attempts++
        if (canMatch && candidate === targetNumber) {
          const foundPin = formatPin(candidate, pinLength)
          const elapsedMs = getElapsedMs()
          running = false
          clearScheduledTick()
          post({
            type: 'matched',
            foundPin,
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
    }

    lastGuessStr = formatPin(lastVal, pinLength)
    const elapsedMs = getElapsedMs()
    const ratePerSec = calcRatePerSec(attempts, elapsedMs)

    if (strategy === 'sequential' && seqCursor >= maxCombinations) {
      running = false
      clearScheduledTick()
      post({
        type: 'exhausted',
        attempts,
        elapsedMs,
        ratePerSec,
        simulatedLockoutSec,
      })
      return
    }

    const now = performance.now()
    if (now - lastPostMs >= 16) {
      lastPostMs = now
      post({
        type: 'progress',
        currentGuess: lastGuessStr,
        attempts,
        elapsedMs,
        ratePerSec,
        simulatedLockoutSec,
        lockoutCountdownSec: 0,
        phase,
      })
    }

    maxYieldChannel.port2.postMessage(undefined)
    return
  }

  // 'live' 60fps calibrated slice
  const batchSize = getLiveBatchSize(pinLength)
  let lastVal: number | null = null

  for (let step = 0; step < batchSize; step++) {
    const candidate = nextCandidate()
    if (candidate === null) {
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

    lastVal = candidate
    attempts++
    if (canMatch && candidate === targetNumber) {
      const foundPin = formatPin(candidate, pinLength)
      const elapsedMs = getElapsedMs()
      running = false
      clearScheduledTick()
      post({
        type: 'matched',
        foundPin,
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

  if (lastVal !== null) {
    lastGuessStr = formatPin(lastVal, pinLength)
  }

  const elapsedMs = getElapsedMs()
  post({
    type: 'progress',
    currentGuess: lastGuessStr,
    attempts,
    elapsedMs,
    ratePerSec: calcRatePerSec(attempts, elapsedMs),
    simulatedLockoutSec,
    lockoutCountdownSec: 0,
    phase,
  })

  timerId = self.setTimeout(runSlice, 16)
}

self.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
  const data = event.data

  if (data.type === 'start') {
    clearScheduledTick()
    pinLength = data.length
    speedMode = data.speedMode
    strategy = data.strategy
    phoneProtection = data.phoneProtection
    autoWipe = data.autoWipe

    canMatch = data.targetPin.length === pinLength && /^\d+$/.test(data.targetPin)
    targetNumber = canMatch ? Number.parseInt(data.targetPin, 10) : -1
    maxCombinations = Math.pow(10, pinLength)
    minNonZero = Math.pow(10, pinLength - 1)

    if (strategy === 'dictionary') {
      dictIndices = buildSmartDictionaryIndices(pinLength)
      dictSet = new Set(dictIndices)
      dictCursor = 0
      mainCursor = minNonZero
      zeroCursor = 0
      phase = dictIndices.length > 0 ? 'dictionary' : 'main_range'
    } else {
      dictIndices = []
      dictSet = new Set()
      dictCursor = 0
      mainCursor = 0
      zeroCursor = 0
      phase = 'sequential'
    }

    seqCursor = 0
    attempts = 0
    lastGuessStr = strategy === 'dictionary' ? '1'.padEnd(pinLength, '0') : '0'.repeat(pinLength)
    simulatedLockoutSec = 0
    lastLockoutStepSec = 0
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
      currentGuess: lastGuessStr,
      attempts,
      elapsedMs: accumulatedElapsedMs,
      ratePerSec: calcRatePerSec(attempts, accumulatedElapsedMs),
      simulatedLockoutSec,
      lockoutCountdownSec: lastLockoutStepSec,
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
