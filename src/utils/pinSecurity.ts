import type { PinStrengthReport } from '../types/pinlab'

const TOP_COMMON_PINS = new Set([
  '00',
  '11',
  '12',
  '22',
  '69',
  '77',
  '88',
  '99',
  '000',
  '111',
  '123',
  '321',
  '777',
  '999',
  '0000',
  '1111',
  '1234',
  '1212',
  '7777',
  '1004',
  '2000',
  '4444',
  '2222',
  '6969',
  '9999',
  '3333',
  '5555',
  '6666',
  '1122',
  '1313',
  '8888',
  '4321',
  '2580',
  '0852',
  '1010',
  '2468',
  '0007',
  '1990',
  '2001',
  '00000',
  '11111',
  '12345',
  '54321',
  '12321',
  '77777',
  '99999',
  '000000',
  '123456',
  '111111',
  '654321',
  '123123',
  '000001',
  '112233',
  '121212',
  '777777',
  '999999',
  '159753',
  '258025',
])

const KEYPAD_PATTERNS = new Set([
  '2580',
  '0852',
  '147',
  '741',
  '258',
  '852',
  '369',
  '963',
  '159',
  '951',
  '357',
  '753',
  '1470',
  '3690',
  '1590',
  '159753',
  '258000',
])

function isSequentialRun(pin: string): boolean {
  if (pin.length < 3) return false
  let asc = true
  let desc = true
  for (let i = 1; i < pin.length; i++) {
    const prev = pin.charCodeAt(i - 1)
    const curr = pin.charCodeAt(i)
    if (curr !== prev + 1) asc = false
    if (curr !== prev - 1) desc = false
  }
  return asc || desc
}

function isPairedPattern(pin: string): boolean {
  if (pin.length === 4) {
    return (
      (pin[0] === pin[2] && pin[1] === pin[3]) ||
      (pin[0] === pin[1] && pin[2] === pin[3])
    )
  }
  if (pin.length === 6) {
    return (
      pin.slice(0, 3) === pin.slice(3, 6) ||
      (pin.slice(0, 2) === pin.slice(2, 4) &&
        pin.slice(2, 4) === pin.slice(4, 6)) ||
      (pin[0] === pin[1] && pin[2] === pin[3] && pin[4] === pin[5])
    )
  }
  return false
}

export function analyzePinStrength(pin: string): PinStrengthReport {
  if (pin.length < 2) {
    return { level: 'weak', reason: 'top_common' }
  }
  if (/^(\d)\1+$/.test(pin)) {
    return { level: 'weak', reason: 'repeated_digits' }
  }
  if (KEYPAD_PATTERNS.has(pin)) {
    return { level: 'weak', reason: 'keypad_pattern' }
  }
  if (TOP_COMMON_PINS.has(pin)) {
    return { level: 'weak', reason: 'top_common' }
  }
  if (isSequentialRun(pin)) {
    return { level: 'weak', reason: 'sequential_run' }
  }
  if (isPairedPattern(pin)) {
    return { level: 'predictable', reason: 'paired_pattern' }
  }
  if (pin.length === 4) {
    const yr = Number.parseInt(pin, 10)
    if (yr >= 1950 && yr <= 2029) {
      return { level: 'predictable', reason: 'year_pattern' }
    }
  }
  return { level: 'strong', reason: 'good_entropy' }
}

/**
 * Generates an ordered list of high-probability PIN indices (0..10^L - 1)
 * for the Smart Dictionary phase before falling back to sequential search.
 */
export function buildSmartDictionaryIndices(length: number): number[] {
  const max = Math.pow(10, length)
  const seen = new Set<number>()
  const result: number[] = []

  const addPin = (pin: string) => {
    if (pin.length !== length) return
    const val = Number.parseInt(pin, 10)
    if (!Number.isNaN(val) && val >= 0 && val < max && !seen.has(val)) {
      seen.add(val)
      result.push(val)
    }
  }

  // 1. Curated leaked / top common PINs matching length
  for (const pin of TOP_COMMON_PINS) {
    addPin(pin)
  }

  // 2. All repeated digits (00..0 to 99..9)
  for (let d = 0; d <= 9; d++) {
    addPin(String(d).repeat(length))
  }

  // 3. Ascending & descending sequences
  for (let start = 0; start <= 10 - length; start++) {
    let asc = ''
    let desc = ''
    for (let offset = 0; offset < length; offset++) {
      asc += String(start + offset)
      desc += String(9 - start - offset)
    }
    addPin(asc)
    addPin(desc)
  }

  // 4. Keypad lines
  for (const p of KEYPAD_PATTERNS) {
    addPin(p)
  }

  // 5. Common paired & palindrome patterns
  if (length === 4) {
    // ABAB, AABB, ABBA
    for (let a = 0; a <= 9; a++) {
      for (let b = 0; b <= 9; b++) {
        if (a === b) continue
        addPin(`${a}${b}${a}${b}`)
        addPin(`${a}${a}${b}${b}`)
        addPin(`${a}${b}${b}${a}`)
      }
    }
    // Birth/calendar years (1990-2026 first, then 1950-1989)
    for (let y = 2026; y >= 1990; y--) {
      addPin(String(y))
    }
    for (let y = 1989; y >= 1950; y--) {
      addPin(String(y))
    }
    // DDMM date combinations (0101..3112)
    for (let m = 1; m <= 12; m++) {
      const mm = String(m).padStart(2, '0')
      for (let d = 1; d <= 31; d++) {
        const dd = String(d).padStart(2, '0')
        addPin(`${dd}${mm}`)
      }
    }
  } else if (length === 6) {
    // ABCABC & ABABAB & AABBCC
    for (let a = 0; a <= 9; a++) {
      for (let b = 0; b <= 9; b++) {
        if (a === b) continue
        addPin(`${a}${b}${a}${b}${a}${b}`)
        addPin(`${a}${a}${b}${b}${a}${a}`)
      }
    }
  }

  return result
}

/**
 * iOS-inspired progressive lockout schedule in simulated seconds.
 * Attempts 1-4 are immediate; attempt 5+ enforces exponential delays.
 */
export function getPhoneLockoutSeconds(failedAttemptNumber: number): number {
  if (failedAttemptNumber < 5) return 0
  if (failedAttemptNumber === 5) return 60 // 1 min
  if (failedAttemptNumber === 6) return 300 // 5 min
  if (failedAttemptNumber === 7) return 900 // 15 min
  return 3600 // 1 hour
}

export function formatClockCompact(
  totalSeconds: number,
  labels: { sec: string; min: string; hr: string; day: string; yr: string }
): string {
  if (totalSeconds < 60) {
    return `${Math.round(totalSeconds)} ${labels.sec}`
  }
  if (totalSeconds < 3600) {
    const mins = Math.floor(totalSeconds / 60)
    const secs = Math.round(totalSeconds % 60)
    return secs > 0
      ? `${mins}${labels.min} ${secs}${labels.sec}`
      : `${mins} ${labels.min}`
  }
  if (totalSeconds < 86400) {
    const hrs = Math.floor(totalSeconds / 3600)
    const mins = Math.round((totalSeconds % 3600) / 60)
    return mins > 0
      ? `${hrs}${labels.hr} ${mins}${labels.min}`
      : `${hrs} ${labels.hr}`
  }
  if (totalSeconds < 31_536_000) {
    const days = Math.round(totalSeconds / 86400)
    return `${days.toLocaleString()} ${labels.day}`
  }
  const years = totalSeconds / 31_536_000
  return `${years >= 100 ? Math.round(years).toLocaleString() : years.toFixed(1)} ${labels.yr}`
}
