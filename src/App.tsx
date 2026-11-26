import { useCallback, useEffect, useRef, useState } from 'react'
import { BarChart3, Grid3X3, Hash, Moon, Sun } from 'lucide-react'
import { CombinationRunner } from './components/CombinationRunner'
import { CombinatoricsCard } from './components/CombinatoricsCard'
import { CompareLab } from './components/CompareLab'
import { LockedVault } from './components/LockedVault'
import { PatternRunner } from './components/PatternRunner'
import { PatternVault } from './components/PatternVault'
import { TRANSLATIONS, type Language } from './i18n/translations'
import type {
  AppTab,
  AttackStrategy,
  AuditRecord,
  LogEntry,
  PatternLengthTarget,
  PatternSimulationStats,
  PatternWorkerInboundMessage,
  PatternWorkerOutboundMessage,
  RunnerStatus,
  SimulationStats,
  SpeedMode,
  VaultStatus,
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from './types/pinlab'
import {
  formatPatternHuman,
  getPatternKeyspace,
} from './utils/patternSecurity'
import { formatClockCompact } from './utils/pinSecurity'

const INITIAL_PIN_STATS: SimulationStats = {
  currentGuess: '',
  attempts: 0,
  elapsedMs: 0,
  ratePerSec: 0,
  foundPin: null,
  simulatedLockoutSec: 0,
  lockoutCountdownSec: 0,
  phase: 'sequential',
}

const INITIAL_PATTERN_STATS: PatternSimulationStats = {
  currentPattern: [],
  attempts: 0,
  elapsedMs: 0,
  ratePerSec: 0,
  foundPattern: null,
  simulatedLockoutSec: 0,
  phase: 'dfs',
}

function formatClockTime(): string {
  return new Date().toTimeString().slice(0, 8)
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('pin')

  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'en'
    const saved = window.localStorage.getItem('pinlab-lang')
    return saved === 'uz' ? 'uz' : 'en'
  })

  const [darkMode, setDarkMode] = useState<boolean>(false)

  const t = TRANSLATIONS[language]

  // Shared Audit Log (#5)
  const [auditHistory, setAuditHistory] = useState<AuditRecord[]>([])

  // ---------------- PIN LAB STATE ----------------
  const [vaultStatus, setVaultStatus] = useState<VaultStatus>('setup')
  const [pin, setPin] = useState('0429')
  const [secretNote, setSecretNote] = useState(
    () => TRANSLATIONS[language].vault.defaultSecretNote
  )
  const [phoneProtection, setPhoneProtection] = useState(false)
  const [autoWipe, setAutoWipe] = useState(true)
  const [unlockedBy, setUnlockedBy] = useState<'manual' | 'runner' | null>(null)

  const [selectedLength, setSelectedLength] = useState<number | 'auto'>('auto')
  const [strategy, setStrategy] = useState<AttackStrategy>('sequential')
  const [speedMode, setSpeedMode] = useState<SpeedMode>('live')
  const [runnerStatus, setRunnerStatus] = useState<RunnerStatus>('idle')
  const [stats, setStats] = useState<SimulationStats>(INITIAL_PIN_STATS)
  const [logs, setLogs] = useState<LogEntry[]>([])

  // ---------------- PATTERN LAB STATE ----------------
  const [patternVaultStatus, setPatternVaultStatus] =
    useState<VaultStatus>('setup')
  const [pattern, setPattern] = useState<number[]>([0, 3, 6, 7, 8])
  const [patternNote, setPatternNote] = useState(
    () => TRANSLATIONS[language].vault.defaultSecretNote
  )
  const [patternPhoneProtection, setPatternPhoneProtection] = useState(false)
  const [patternAutoWipe, setPatternAutoWipe] = useState(true)
  const [patternUnlockedBy, setPatternUnlockedBy] = useState<
    'manual' | 'runner' | null
  >(null)

  const [patternTargetLen, setPatternTargetLen] =
    useState<PatternLengthTarget>('auto')
  const [patternStrategy, setPatternStrategy] =
    useState<AttackStrategy>('dictionary')
  const [patternSpeedMode, setPatternSpeedMode] = useState<SpeedMode>('live')
  const [patternRunnerStatus, setPatternRunnerStatus] =
    useState<RunnerStatus>('idle')
  const [patternStats, setPatternStats] = useState<PatternSimulationStats>(
    INITIAL_PATTERN_STATS
  )
  const [patternLogs, setPatternLogs] = useState<LogEntry[]>([])

  // Refs
  const pinWorkerRef = useRef<Worker | null>(null)
  const patternWorkerRef = useRef<Worker | null>(null)
  const logIdRef = useRef(1)
  const langRef = useRef<Language>(language)
  const pinMetaRef = useRef({
    pin: '0429',
    length: 4,
    strategy: 'sequential' as AttackStrategy,
    speedMode: 'live' as SpeedMode,
    phoneProtection: false,
  })
  const patternMetaRef = useRef({
    pattern: [0, 3, 6, 7, 8],
    keyspace: 7152,
    strategy: 'dictionary' as AttackStrategy,
    speedMode: 'live' as SpeedMode,
    phoneProtection: false,
  })

  const appendPinLog = useCallback(
    (message: string, tone: LogEntry['tone'] = 'neutral') => {
      const id = logIdRef.current++
      setLogs((prev) => [
        ...prev.slice(-29),
        { id, timestamp: formatClockTime(), message, tone },
      ])
    },
    []
  )

  const appendPatternLog = useCallback(
    (message: string, tone: LogEntry['tone'] = 'neutral') => {
      const id = logIdRef.current++
      setPatternLogs((prev) => [
        ...prev.slice(-29),
        { id, timestamp: formatClockTime(), message, tone },
      ])
    },
    []
  )

  const recordAudit = useCallback((record: Omit<AuditRecord, 'id' | 'timestamp'>) => {
    setAuditHistory((prev) => [
      {
        ...record,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatClockTime(),
      },
      ...prev.slice(0, 49),
    ])
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  useEffect(() => {
    langRef.current = language
    window.localStorage.setItem('pinlab-lang', language)
  }, [language])

  // PIN Web Worker
  useEffect(() => {
    const worker = new Worker(
      new URL('./workers/combinatorics.worker.ts', import.meta.url),
      { type: 'module' }
    )
    pinWorkerRef.current = worker

    worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
      const msg = event.data
      const tr = TRANSLATIONS[langRef.current]
      const runnerT = tr.runner

      if (msg.type === 'progress') {
        setStats({
          currentGuess: msg.currentGuess,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          foundPin: null,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          lockoutCountdownSec: msg.lockoutCountdownSec,
          phase: msg.phase,
        })
        return
      }

      if (msg.type === 'paused') {
        setRunnerStatus('paused')
        setStats({
          currentGuess: msg.currentGuess,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          foundPin: null,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          lockoutCountdownSec: msg.lockoutCountdownSec,
          phase: msg.phase,
        })
        appendPinLog(
          runnerT.logPaused(msg.currentGuess, msg.attempts.toLocaleString()),
          'warning'
        )
        return
      }

      if (msg.type === 'stopped') {
        setRunnerStatus('stopped')
        setStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        }))
        appendPinLog(
          runnerT.logStopped(
            msg.attempts.toLocaleString(),
            msg.elapsedMs.toFixed(1)
          ),
          'warning'
        )
        return
      }

      if (msg.type === 'exhausted') {
        setRunnerStatus('exhausted')
        setStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          foundPin: null,
        }))
        appendPinLog(runnerT.logExhausted(msg.attempts.toLocaleString()), 'warning')
        recordAudit({
          mode: 'pin',
          targetLabel: `PIN (${pinMetaRef.current.length}d)`,
          keyspace: Math.pow(10, pinMetaRef.current.length),
          strategy: pinMetaRef.current.strategy,
          speedMode: pinMetaRef.current.speedMode,
          phoneProtection: pinMetaRef.current.phoneProtection,
          outcome: 'exhausted',
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        })
        return
      }

      if (msg.type === 'wiped') {
        setRunnerStatus('wiped')
        setVaultStatus('wiped')
        setSecretNote('')
        setStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          foundPin: null,
        }))
        appendPinLog(
          runnerT.logWiped(
            msg.attempts.toLocaleString(),
            formatClockCompact(msg.simulatedLockoutSec, tr.timeUnits)
          ),
          'danger'
        )
        recordAudit({
          mode: 'pin',
          targetLabel: `PIN (${pinMetaRef.current.pin.length}d)`,
          keyspace: Math.pow(10, pinMetaRef.current.length),
          strategy: pinMetaRef.current.strategy,
          speedMode: pinMetaRef.current.speedMode,
          phoneProtection: true,
          outcome: 'wiped',
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        })
        return
      }

      if (msg.type === 'rate_limited') {
        setRunnerStatus('rate_limited')
        setStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          foundPin: null,
        }))
        return
      }

      if (msg.type === 'matched') {
        setRunnerStatus('matched')
        setStats({
          currentGuess: msg.foundPin,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          foundPin: msg.foundPin,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          lockoutCountdownSec: 0,
          phase: msg.phase,
        })
        setVaultStatus('unlocked')
        setUnlockedBy('runner')
        appendPinLog(
          runnerT.logMatched(
            msg.foundPin,
            msg.attempts.toLocaleString(),
            msg.elapsedMs.toFixed(1)
          ),
          'success'
        )
        recordAudit({
          mode: 'pin',
          targetLabel: `PIN ${msg.foundPin}`,
          keyspace: Math.pow(10, pinMetaRef.current.length),
          strategy: pinMetaRef.current.strategy,
          speedMode: pinMetaRef.current.speedMode,
          phoneProtection: pinMetaRef.current.phoneProtection,
          outcome: 'matched',
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        })
      }
    }

    return () => {
      worker.terminate()
      pinWorkerRef.current = null
    }
  }, [appendPinLog, recordAudit])

  // Pattern Web Worker
  useEffect(() => {
    const worker = new Worker(
      new URL('./workers/pattern.worker.ts', import.meta.url),
      { type: 'module' }
    )
    patternWorkerRef.current = worker

    worker.onmessage = (event: MessageEvent<PatternWorkerOutboundMessage>) => {
      const msg = event.data
      const tr = TRANSLATIONS[langRef.current]
      const runnerT = tr.runner

      if (msg.type === 'progress') {
        setPatternStats({
          currentPattern: msg.currentPattern,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          foundPattern: null,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          phase: msg.phase,
        })
        return
      }

      if (msg.type === 'paused') {
        setPatternRunnerStatus('paused')
        setPatternStats({
          currentPattern: msg.currentPattern,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          foundPattern: null,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          phase: msg.phase,
        })
        appendPatternLog(
          runnerT.logPaused(
            formatPatternHuman(msg.currentPattern),
            msg.attempts.toLocaleString()
          ),
          'warning'
        )
        return
      }

      if (msg.type === 'stopped') {
        setPatternRunnerStatus('stopped')
        setPatternStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        }))
        appendPatternLog(
          runnerT.logStopped(
            msg.attempts.toLocaleString(),
            msg.elapsedMs.toFixed(1)
          ),
          'warning'
        )
        return
      }

      if (msg.type === 'exhausted') {
        setPatternRunnerStatus('exhausted')
        setPatternStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          foundPattern: null,
        }))
        appendPatternLog(
          runnerT.logExhausted(msg.attempts.toLocaleString()),
          'warning'
        )
        recordAudit({
          mode: 'pattern',
          targetLabel: `Pattern (${patternMetaRef.current.pattern.length} dots)`,
          keyspace: patternMetaRef.current.keyspace,
          strategy: patternMetaRef.current.strategy,
          speedMode: patternMetaRef.current.speedMode,
          phoneProtection: patternMetaRef.current.phoneProtection,
          outcome: 'exhausted',
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        })
        return
      }

      if (msg.type === 'wiped') {
        setPatternRunnerStatus('wiped')
        setPatternVaultStatus('wiped')
        setPatternNote('')
        setPatternStats((prev) => ({
          ...prev,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          foundPattern: null,
        }))
        appendPatternLog(
          runnerT.logWiped(
            msg.attempts.toLocaleString(),
            formatClockCompact(msg.simulatedLockoutSec, tr.timeUnits)
          ),
          'danger'
        )
        recordAudit({
          mode: 'pattern',
          targetLabel: `Pattern (${patternMetaRef.current.pattern.length} dots)`,
          keyspace: patternMetaRef.current.keyspace,
          strategy: patternMetaRef.current.strategy,
          speedMode: patternMetaRef.current.speedMode,
          phoneProtection: true,
          outcome: 'wiped',
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        })
        return
      }

      if (msg.type === 'matched') {
        setPatternRunnerStatus('matched')
        setPatternStats({
          currentPattern: msg.foundPattern,
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          ratePerSec: msg.ratePerSec,
          foundPattern: msg.foundPattern,
          simulatedLockoutSec: msg.simulatedLockoutSec,
          phase: msg.phase,
        })
        setPatternVaultStatus('unlocked')
        setPatternUnlockedBy('runner')
        const humanPath = formatPatternHuman(msg.foundPattern)
        appendPatternLog(
          runnerT.logMatched(
            humanPath,
            msg.attempts.toLocaleString(),
            msg.elapsedMs.toFixed(1)
          ),
          'success'
        )
        recordAudit({
          mode: 'pattern',
          targetLabel: `Pattern ${humanPath}`,
          keyspace: patternMetaRef.current.keyspace,
          strategy: patternMetaRef.current.strategy,
          speedMode: patternMetaRef.current.speedMode,
          phoneProtection: patternMetaRef.current.phoneProtection,
          outcome: 'matched',
          attempts: msg.attempts,
          elapsedMs: msg.elapsedMs,
          simulatedLockoutSec: msg.simulatedLockoutSec,
        })
      }
    }

    return () => {
      worker.terminate()
      patternWorkerRef.current = null
    }
  }, [appendPatternLog, recordAudit])

  const postPinWorker = (msg: WorkerInboundMessage) => {
    pinWorkerRef.current?.postMessage(msg)
  }

  const postPatternWorker = (msg: PatternWorkerInboundMessage) => {
    patternWorkerRef.current?.postMessage(msg)
  }

  const handleLanguageChange = (nextLang: Language) => {
    const prevDefault = TRANSLATIONS[language].vault.defaultSecretNote
    if (secretNote === prevDefault) {
      setSecretNote(TRANSLATIONS[nextLang].vault.defaultSecretNote)
    }
    if (patternNote === prevDefault) {
      setPatternNote(TRANSLATIONS[nextLang].vault.defaultSecretNote)
    }
    setLanguage(nextLang)
  }

  // PIN Handlers
  const handleLockVault = useCallback(() => {
    postPinWorker({ type: 'stop' })
    setVaultStatus('locked')
    setUnlockedBy(null)
    setRunnerStatus('idle')
    setStats(INITIAL_PIN_STATS)
    appendPinLog(
      TRANSLATIONS[langRef.current].runner.logVaultLocked(
        pin.length,
        phoneProtection
      ),
      'info'
    )
  }, [appendPinLog, phoneProtection, pin.length])

  const handleManualUnlock = useCallback(() => {
    postPinWorker({ type: 'stop' })
    setVaultStatus('unlocked')
    setUnlockedBy('manual')
    setRunnerStatus((prev) =>
      prev === 'running' || prev === 'paused' ? 'stopped' : prev
    )
    appendPinLog(TRANSLATIONS[langRef.current].runner.logManualUnlock, 'success')
  }, [appendPinLog])

  const handleManualWipe = useCallback(() => {
    postPinWorker({ type: 'stop' })
    setVaultStatus('wiped')
    setSecretNote('')
    setRunnerStatus('idle')
    setStats(INITIAL_PIN_STATS)
    appendPinLog(
      TRANSLATIONS[langRef.current].runner.logVaultWipedManual,
      'danger'
    )
  }, [appendPinLog])

  const handleEditVault = useCallback(() => {
    postPinWorker({ type: 'stop' })
    setVaultStatus('setup')
    setUnlockedBy(null)
    setRunnerStatus('idle')
    setStats(INITIAL_PIN_STATS)
  }, [])

  const handleRestoreVault = useCallback(() => {
    postPinWorker({ type: 'stop' })
    setVaultStatus('setup')
    setSecretNote(TRANSLATIONS[langRef.current].vault.defaultSecretNote)
    setUnlockedBy(null)
    setRunnerStatus('idle')
    setStats(INITIAL_PIN_STATS)
  }, [])

  const handleRunPinScript = () => {
    if (vaultStatus !== 'locked') return
    const length = selectedLength === 'auto' ? pin.length : selectedLength
    pinMetaRef.current = {
      pin,
      length,
      strategy,
      speedMode,
      phoneProtection,
    }
    setRunnerStatus('running')
    setStats({
      ...INITIAL_PIN_STATS,
      currentGuess: (strategy === 'dictionary' ? '1' : '0').padEnd(length, '0'),
      phase: strategy === 'dictionary' ? 'dictionary' : 'sequential',
    })
    const strategyLabel =
      strategy === 'dictionary'
        ? t.runner.strategyDictionary
        : t.runner.strategySequential
    const speedLabel =
      speedMode === 'live'
        ? t.runner.speedLive
        : speedMode === 'max'
          ? t.runner.speedMax
          : t.runner.speedEnclave
    appendPinLog(t.runner.logStarted(length, strategyLabel, speedLabel), 'info')
    postPinWorker({
      type: 'start',
      length,
      targetPin: pin,
      speedMode,
      strategy,
      phoneProtection,
      autoWipe,
    })
  }

  // Pattern Handlers
  const handleLockPatternVault = useCallback(() => {
    postPatternWorker({ type: 'stop' })
    setPatternVaultStatus('locked')
    setPatternUnlockedBy(null)
    setPatternRunnerStatus('idle')
    setPatternStats(INITIAL_PATTERN_STATS)
    appendPatternLog(
      TRANSLATIONS[langRef.current].runner.logVaultLocked(
        pattern.length,
        patternPhoneProtection
      ),
      'info'
    )
  }, [appendPatternLog, pattern.length, patternPhoneProtection])

  const handlePatternManualUnlock = useCallback(() => {
    postPatternWorker({ type: 'stop' })
    setPatternVaultStatus('unlocked')
    setPatternUnlockedBy('manual')
    setPatternRunnerStatus((prev) =>
      prev === 'running' || prev === 'paused' ? 'stopped' : prev
    )
    appendPatternLog(
      TRANSLATIONS[langRef.current].runner.logManualUnlock,
      'success'
    )
  }, [appendPatternLog])

  const handlePatternManualWipe = useCallback(() => {
    postPatternWorker({ type: 'stop' })
    setPatternVaultStatus('wiped')
    setPatternNote('')
    setPatternRunnerStatus('idle')
    setPatternStats(INITIAL_PATTERN_STATS)
    appendPatternLog(
      TRANSLATIONS[langRef.current].runner.logVaultWipedManual,
      'danger'
    )
  }, [appendPatternLog])

  const handleEditPatternVault = useCallback(() => {
    postPatternWorker({ type: 'stop' })
    setPatternVaultStatus('setup')
    setPatternUnlockedBy(null)
    setPatternRunnerStatus('idle')
    setPatternStats(INITIAL_PATTERN_STATS)
  }, [])

  const handleRestorePatternVault = useCallback(() => {
    postPatternWorker({ type: 'stop' })
    setPatternVaultStatus('setup')
    setPatternNote(TRANSLATIONS[langRef.current].vault.defaultSecretNote)
    setPatternUnlockedBy(null)
    setPatternRunnerStatus('idle')
    setPatternStats(INITIAL_PATTERN_STATS)
  }, [])

  const handleRunPatternScript = () => {
    if (patternVaultStatus !== 'locked') return
    const lengthTarget: 'all' | 4 | 5 | 6 | 7 | 8 | 9 =
      patternTargetLen === 'auto'
        ? (Math.max(4, Math.min(9, pattern.length)) as
            | 4
            | 5
            | 6
            | 7
            | 8
            | 9)
        : patternTargetLen
    const keyspace = getPatternKeyspace(lengthTarget)
    patternMetaRef.current = {
      pattern,
      keyspace,
      strategy: patternStrategy,
      speedMode: patternSpeedMode,
      phoneProtection: patternPhoneProtection,
    }
    setPatternRunnerStatus('running')
    setPatternStats({
      ...INITIAL_PATTERN_STATS,
      phase: patternStrategy === 'dictionary' ? 'smart' : 'dfs',
    })
    const strategyLabel =
      patternStrategy === 'dictionary'
        ? t.runner.strategyDictionary
        : t.runner.strategySequential
    const speedLabel =
      patternSpeedMode === 'live'
        ? t.runner.speedLive
        : patternSpeedMode === 'max'
          ? t.runner.speedMax
          : t.runner.speedEnclave
    appendPatternLog(
      t.runner.logStarted(pattern.length, strategyLabel, speedLabel),
      'info'
    )
    postPatternWorker({
      type: 'start',
      lengthTarget,
      targetPattern: pattern,
      speedMode: patternSpeedMode,
      strategy: patternStrategy,
      phoneProtection: patternPhoneProtection,
      autoWipe: patternAutoWipe,
    })
  }

  const effectiveLength =
    selectedLength === 'auto'
      ? Math.max(2, Math.min(6, pin.length || 4))
      : selectedLength

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#DFE2E7] via-[#EAECEF] to-[#D8DCE3] px-3 py-4 text-[#141416] transition-colors duration-200 sm:px-6 sm:py-8 dark:from-[#04060B] dark:via-[#070B14] dark:to-[#04060B] dark:text-[#F5F5F7]">
      <div className="mx-auto max-w-[1160px] rounded-[28px] bg-[#F5F6F8]/88 p-4 ring-1 ring-white/85 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.14)] backdrop-blur-2xl sm:p-6 lg:p-7 dark:bg-[#0B0E17]/90 dark:ring-white/10 dark:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.75)]">
        {/* Top Bar */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#141416] text-white shadow-xs dark:bg-white dark:text-[#141416]">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="5" y="11" width="14" height="10" rx="3" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                <circle cx="12" cy="16" r="1" fill="currentColor" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#141416] sm:text-2xl dark:text-[#F5F5F7]">
                PinLab
              </h1>
              <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Center Studio Mode Tabs (Image 3 pill navigation) */}
          <nav
            aria-label="Simulator mode"
            className="order-3 flex w-full justify-center lg:order-2 lg:w-auto"
          >
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-black/[0.08] bg-white p-1 shadow-xs dark:border-white/12 dark:bg-white/[0.06]">
              {(
                [
                  { id: 'pin', label: t.tabs.pin, icon: Hash },
                  { id: 'pattern', label: t.tabs.pattern, icon: Grid3X3 },
                  { id: 'compare', label: t.tabs.compare, icon: BarChart3 },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === id
                      ? 'bg-[#141416] text-white shadow-xs dark:bg-white dark:text-[#141416]'
                      : 'text-[#6E6E73] hover:text-[#141416] dark:text-[#98989D] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </nav>

          {/* Language & Theme */}
          <div className="order-2 flex items-center gap-2 lg:order-3">
            <div
              className="inline-flex rounded-full border border-black/[0.08] bg-white p-0.5 shadow-xs dark:border-white/12 dark:bg-white/[0.07]"
              role="group"
              aria-label="Language"
            >
              {(
                [
                  { id: 'uz', label: 'O‘Z' },
                  { id: 'en', label: 'EN' },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => handleLanguageChange(lang.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    language === lang.id
                      ? 'bg-[#141416] text-white dark:bg-white dark:text-[#141416]'
                      : 'text-[#6E6E73] hover:text-[#141416] dark:text-[#98989D] dark:hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? t.lightMode : t.darkMode}
              title={darkMode ? t.lightMode : t.darkMode}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#141416] shadow-xs transition hover:bg-[#F2F3F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141416] dark:border-white/12 dark:bg-white/[0.08] dark:text-[#F5F5F7] dark:hover:bg-white/14"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#515154]" />
              )}
            </button>
          </div>
        </header>

        {/* Tab Views */}
        {activeTab === 'pin' && (
          <main className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <LockedVault
                t={t.vault}
                timeUnits={t.timeUnits}
                vaultStatus={vaultStatus}
                pin={pin}
                secretNote={secretNote}
                phoneProtection={phoneProtection}
                autoWipe={autoWipe}
                unlockedBy={unlockedBy}
                runnerActive={
                  runnerStatus === 'running' || runnerStatus === 'paused'
                }
                onPinChange={setPin}
                onSecretNoteChange={setSecretNote}
                onPhoneProtectionChange={setPhoneProtection}
                onAutoWipeChange={setAutoWipe}
                onLockVault={handleLockVault}
                onManualUnlock={handleManualUnlock}
                onManualWipe={handleManualWipe}
                onEditVault={handleEditVault}
                onRestoreVault={handleRestoreVault}
              />

              <CombinationRunner
                t={t.runner}
                timeUnits={t.timeUnits}
                vaultStatus={vaultStatus}
                vaultPinLength={pin.length}
                phoneProtection={phoneProtection}
                selectedLength={selectedLength}
                strategy={strategy}
                speedMode={speedMode}
                runnerStatus={runnerStatus}
                stats={stats}
                logs={logs}
                onSelectLength={setSelectedLength}
                onSelectStrategy={setStrategy}
                onSelectSpeedMode={setSpeedMode}
                onRun={handleRunPinScript}
                onPause={() => postPinWorker({ type: 'pause' })}
                onResume={() => {
                  setRunnerStatus('running')
                  appendPinLog(t.runner.logResumed, 'info')
                  postPinWorker({ type: 'resume' })
                }}
                onStop={() => postPinWorker({ type: 'stop' })}
                onReset={() => {
                  postPinWorker({ type: 'stop' })
                  setRunnerStatus('idle')
                  setStats(INITIAL_PIN_STATS)
                  setLogs([])
                }}
              />
            </div>

            <CombinatoricsCard
              t={t.combinatorics}
              timeUnits={t.timeUnits}
              length={effectiveLength}
            />
          </main>
        )}

        {activeTab === 'pattern' && (
          <main className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <PatternVault
                tVault={t.vault}
                tPat={t.patternVault}
                timeUnits={t.timeUnits}
                vaultStatus={patternVaultStatus}
                pattern={pattern}
                secretNote={patternNote}
                phoneProtection={patternPhoneProtection}
                autoWipe={patternAutoWipe}
                unlockedBy={patternUnlockedBy}
                runnerActive={
                  patternRunnerStatus === 'running' ||
                  patternRunnerStatus === 'paused'
                }
                onPatternChange={setPattern}
                onSecretNoteChange={setPatternNote}
                onPhoneProtectionChange={setPatternPhoneProtection}
                onAutoWipeChange={setPatternAutoWipe}
                onLockVault={handleLockPatternVault}
                onManualUnlock={handlePatternManualUnlock}
                onManualWipe={handlePatternManualWipe}
                onEditVault={handleEditPatternVault}
                onRestoreVault={handleRestorePatternVault}
              />

              <PatternRunner
                tRunner={t.runner}
                tPatRunner={t.patternRunner}
                timeUnits={t.timeUnits}
                vaultStatus={patternVaultStatus}
                vaultPatternLength={pattern.length}
                phoneProtection={patternPhoneProtection}
                selectedLength={patternTargetLen}
                strategy={patternStrategy}
                speedMode={patternSpeedMode}
                runnerStatus={patternRunnerStatus}
                stats={patternStats}
                logs={patternLogs}
                onSelectLength={setPatternTargetLen}
                onSelectStrategy={setPatternStrategy}
                onSelectSpeedMode={setPatternSpeedMode}
                onRun={handleRunPatternScript}
                onPause={() => postPatternWorker({ type: 'pause' })}
                onResume={() => {
                  setPatternRunnerStatus('running')
                  appendPatternLog(t.runner.logResumed, 'info')
                  postPatternWorker({ type: 'resume' })
                }}
                onStop={() => postPatternWorker({ type: 'stop' })}
                onReset={() => {
                  postPatternWorker({ type: 'stop' })
                  setPatternRunnerStatus('idle')
                  setPatternStats(INITIAL_PATTERN_STATS)
                  setPatternLogs([])
                }}
              />
            </div>
          </main>
        )}

        {activeTab === 'compare' && (
          <main>
            <CompareLab
              lang={language}
              t={t.compare}
              tRunner={t.runner}
              timeUnits={t.timeUnits}
              auditHistory={auditHistory}
              onClearHistory={() => setAuditHistory([])}
            />
          </main>
        )}

        <footer className="mt-6 border-t border-black/[0.06] pt-4 text-center text-[11px] text-[#6E6E73] dark:border-white/[0.08] dark:text-[#98989D]">
          {t.footerDisclaimer}
        </footer>
      </div>
    </div>
  )
}

export default App
