import type { PatternStrengthReport } from '../types/pinlab'

/**
 * Exact mathematical counts of valid Android 3x3 patterns by length.
 * Total across lengths 4..9 = 389,112.
 */
export const PATTERN_COUNTS_BY_LENGTH: Record<4 | 5 | 6 | 7 | 8 | 9, number> = {
  4: 1_624,
  5: 7_152,
  6: 26_016,
  7: 72_912,
  8: 140_704,
  9: 140_704,
}

export const TOTAL_ANDROID_PATTERNS = 389_112

/**
 * Precomputed 9x9 lookup table of intermediate nodes for moves a -> b.
 * -1 means no intermediate node exists between a and b.
 */
export const MID_NODE_TABLE: number[][] = Array.from({ length: 9 }, (_, a) => {
  const ra = Math.floor(a / 3)
  const ca = a % 3
  return Array.from({ length: 9 }, (_, b) => {
    if (a === b) return -1
    const rb = Math.floor(b / 3)
    const cb = b % 3
    if ((ra + rb) % 2 === 0 && (ca + cb) % 2 === 0) {
      return ((ra + rb) >> 1) * 3 + ((ca + cb) >> 1)
    }
    return -1
  })
})

export function getRequiredMidNode(a: number, b: number): number {
  if (a < 0 || a > 8 || b < 0 || b > 8) return -1
  return MID_NODE_TABLE[a][b]
}

export function isValidPattern(pattern: number[]): boolean {
  if (pattern.length < 4 || pattern.length > 9) return false
  let mask = 0
  for (let i = 0; i < pattern.length; i++) {
    const node = pattern[i]
    if (node < 0 || node > 8 || !Number.isInteger(node)) return false
    if ((mask & (1 << node)) !== 0) return false
    if (i > 0) {
      const mid = MID_NODE_TABLE[pattern[i - 1]][node]
      if (mid !== -1 && (mask & (1 << mid)) === 0) {
        return false
      }
    }
    mask |= 1 << node
  }
  return true
}

export function getPatternKeyspace(
  target: 'all' | 4 | 5 | 6 | 7 | 8 | 9
): number {
  if (target === 'all') return TOTAL_ANDROID_PATTERNS
  return PATTERN_COUNTS_BY_LENGTH[target]
}

/**
 * Encodes a pattern into a unique canonical key for O(1) duplicate checks.
 */
export function encodePatternKey(pattern: number[]): string {
  return pattern.join('')
}

const COMMON_SHAPE_KEYS = new Set([
  '01258', // top-right L
  '03678', // classic L
  '0124678', // Z
  '0364258', // N
  '2103678', // C
  '0367852', // U
  '0123',
  '0124',
  '0147',
  '0485',
  '0125',
  '0345',
  '1478',
  '2587',
  '0487',
  '2467',
  '01236',
  '0148',
  '0158',
  '0378',
])

export function analyzePatternStrength(
  pattern: number[]
): PatternStrengthReport {
  if (pattern.length < 4) {
    return { level: 'weak', reason: 'too_short' }
  }

  const key = encodePatternKey(pattern)
  if (COMMON_SHAPE_KEYS.has(key)) {
    return { level: 'weak', reason: 'common_shape' }
  }

  let knightMoves = 0
  for (let i = 1; i < pattern.length; i++) {
    const r1 = Math.floor(pattern[i - 1] / 3)
    const c1 = pattern[i - 1] % 3
    const r2 = Math.floor(pattern[i] / 3)
    const c2 = pattern[i] % 3
    const dr = Math.abs(r1 - r2)
    const dc = Math.abs(c1 - c2)
    if ((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) {
      knightMoves++
    }
  }

  if (pattern[0] === 0 && knightMoves === 0 && pattern.length <= 5) {
    return { level: 'predictable', reason: 'top_left_linear' }
  }

  if (pattern.length <= 4) {
    return { level: 'predictable', reason: 'short_pattern' }
  }

  if (pattern.length >= 6 && knightMoves >= 1) {
    return { level: 'strong', reason: 'complex_pattern' }
  }

  if (pattern.length >= 7) {
    return { level: 'strong', reason: 'complex_pattern' }
  }

  return { level: 'predictable', reason: 'short_pattern' }
}

/**
 * Generates common human-drawn patterns first for Smart Search.
 */
export function buildSmartPatternSeeds(
  lengthTarget: 'all' | 4 | 5 | 6 | 7 | 8 | 9
): number[][] {
  const candidates: number[][] = [
    [0, 3, 6, 7, 8], // Classic L
    [0, 1, 2, 5, 8], // Reverse L
    [0, 1, 2, 4, 6, 7, 8], // Z
    [2, 1, 0, 3, 6, 7, 8], // C
    [0, 3, 6, 4, 2, 5, 8], // N
    [0, 3, 6, 7, 8, 5, 2], // U
    [0, 1, 2, 5],
    [0, 1, 2, 4],
    [0, 3, 6, 7],
    [0, 4, 8, 5],
    [0, 1, 4, 7],
    [0, 1, 4, 8],
    [0, 3, 4, 5],
    [1, 4, 7, 8],
    [2, 5, 8, 7],
    [0, 1, 2, 3],
    [2, 4, 6, 7],
    [0, 1, 2, 5, 4, 3, 6, 7, 8], // Snake
    [0, 3, 6, 7, 4, 1, 2, 5, 8], // Vertical snake
    [0, 1, 2, 5, 8, 7, 6, 3, 4], // Spiral
  ]

  const seen = new Set<string>()
  const filtered: number[][] = []
  for (const p of candidates) {
    if (!isValidPattern(p)) continue
    if (lengthTarget !== 'all' && p.length !== lengthTarget) continue
    const k = encodePatternKey(p)
    if (!seen.has(k)) {
      seen.add(k)
      filtered.push(p)
    }
  }
  return filtered
}

export function generateRandomPattern(length: number): number[] {
  const targetLen = Math.max(4, Math.min(9, length))
  // Random walk with backtracking guarantees a valid random pattern in <1ms
  const path: number[] = []
  const build = (mask: number): boolean => {
    if (path.length === targetLen) return true
    const last = path.length > 0 ? path[path.length - 1] : -1
    const choices: number[] = []
    for (let next = 0; next < 9; next++) {
      if ((mask & (1 << next)) !== 0) continue
      if (last !== -1) {
        const mid = MID_NODE_TABLE[last][next]
        if (mid !== -1 && (mask & (1 << mid)) === 0) continue
      }
      choices.push(next)
    }
    // Fisher-Yates shuffle
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = choices[i]
      choices[i] = choices[j]
      choices[j] = tmp
    }
    for (const next of choices) {
      path.push(next)
      if (build(mask | (1 << next))) return true
      path.pop()
    }
    return false
  }
  build(0)
  return path
}

export function formatPatternHuman(pattern: number[]): string {
  return pattern.map((n) => n + 1).join('→')
}
