export type AppTab = 'pin' | 'pattern' | 'compare'

export type VaultStatus = 'setup' | 'locked' | 'unlocked' | 'wiped'

export type RunnerStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'matched'
  | 'exhausted'
  | 'wiped'
  | 'rate_limited'
  | 'stopped'

export type SpeedMode = 'live' | 'max' | 'enclave'

export type AttackStrategy = 'sequential' | 'dictionary'

export type PinStrengthLevel = 'weak' | 'predictable' | 'strong'

export type PinStrengthReason =
  | 'top_common'
  | 'repeated_digits'
  | 'sequential_run'
  | 'keypad_pattern'
  | 'paired_pattern'
  | 'year_pattern'
  | 'good_entropy'

export interface PinStrengthReport {
  level: PinStrengthLevel
  reason: PinStrengthReason
}

export type PatternStrengthReason =
  | 'too_short'
  | 'common_shape'
  | 'top_left_linear'
  | 'short_pattern'
  | 'complex_pattern'

export interface PatternStrengthReport {
  level: PinStrengthLevel
  reason: PatternStrengthReason
}

export type SearchPhase = 'dictionary' | 'main_range' | 'leading_zero' | 'sequential'

export interface SimulationStats {
  currentGuess: string
  attempts: number
  elapsedMs: number
  ratePerSec: number
  foundPin: string | null
  simulatedLockoutSec: number
  lockoutCountdownSec: number
  phase: SearchPhase
}

export interface PatternSimulationStats {
  currentPattern: number[]
  attempts: number
  elapsedMs: number
  ratePerSec: number
  foundPattern: number[] | null
  simulatedLockoutSec: number
  phase: 'smart' | 'dfs'
}

export interface LogEntry {
  id: number
  timestamp: string
  message: string
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface AuditRecord {
  id: string
  timestamp: string
  mode: 'pin' | 'pattern'
  targetLabel: string
  keyspace: number
  strategy: AttackStrategy
  speedMode: SpeedMode
  phoneProtection: boolean
  outcome: 'matched' | 'wiped' | 'exhausted' | 'stopped'
  attempts: number
  elapsedMs: number
  simulatedLockoutSec: number
}

export type WorkerInboundMessage =
  | {
      type: 'start'
      length: number
      targetPin: string
      speedMode: SpeedMode
      strategy: AttackStrategy
      phoneProtection: boolean
      autoWipe: boolean
    }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' }

export type WorkerOutboundMessage =
  | {
      type: 'progress'
      currentGuess: string
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
      lockoutCountdownSec: number
      phase: SearchPhase
    }
  | {
      type: 'matched'
      foundPin: string
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
      phase: SearchPhase
    }
  | {
      type: 'exhausted'
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
    }
  | {
      type: 'wiped'
      attempts: number
      elapsedMs: number
      simulatedLockoutSec: number
    }
  | {
      type: 'rate_limited'
      attempts: number
      elapsedMs: number
      simulatedLockoutSec: number
    }
  | {
      type: 'paused'
      currentGuess: string
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
      lockoutCountdownSec: number
      phase: SearchPhase
    }
  | {
      type: 'stopped'
      attempts: number
      elapsedMs: number
      simulatedLockoutSec: number
    }

export type PatternLengthTarget = 'auto' | 'all' | 4 | 5 | 6 | 7 | 8 | 9

export type PatternWorkerInboundMessage =
  | {
      type: 'start'
      lengthTarget: 'all' | 4 | 5 | 6 | 7 | 8 | 9
      targetPattern: number[]
      speedMode: SpeedMode
      strategy: AttackStrategy
      phoneProtection: boolean
      autoWipe: boolean
    }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' }

export type PatternWorkerOutboundMessage =
  | {
      type: 'progress'
      currentPattern: number[]
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
      phase: 'smart' | 'dfs'
    }
  | {
      type: 'matched'
      foundPattern: number[]
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
      phase: 'smart' | 'dfs'
    }
  | {
      type: 'exhausted'
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
    }
  | {
      type: 'wiped'
      attempts: number
      elapsedMs: number
      simulatedLockoutSec: number
    }
  | {
      type: 'paused'
      currentPattern: number[]
      attempts: number
      elapsedMs: number
      ratePerSec: number
      simulatedLockoutSec: number
      phase: 'smart' | 'dfs'
    }
  | {
      type: 'stopped'
      attempts: number
      elapsedMs: number
      simulatedLockoutSec: number
    }
