import { useEffect, useRef } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Terminal,
} from 'lucide-react'
import type { Translations } from '../i18n/translations'
import type {
  AttackStrategy,
  LogEntry,
  RunnerStatus,
  SimulationStats,
  SpeedMode,
  VaultStatus,
} from '../types/pinlab'
import { formatClockCompact } from '../utils/pinSecurity'

interface CombinationRunnerProps {
  t: Translations['runner']
  timeUnits: Translations['timeUnits']
  vaultStatus: VaultStatus
  vaultPinLength: number
  phoneProtection: boolean
  selectedLength: number | 'auto'
  strategy: AttackStrategy
  speedMode: SpeedMode
  runnerStatus: RunnerStatus
  stats: SimulationStats
  logs: LogEntry[]
  onSelectLength: (length: number | 'auto') => void
  onSelectStrategy: (strategy: AttackStrategy) => void
  onSelectSpeedMode: (mode: SpeedMode) => void
  onRun: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onReset: () => void
}

function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms.toFixed(1)} ms`
  }
  return `${(ms / 1000).toFixed(2)} s`
}

export function CombinationRunner({
  t,
  timeUnits,
  vaultStatus,
  vaultPinLength,
  phoneProtection,
  selectedLength,
  strategy,
  speedMode,
  runnerStatus,
  stats,
  logs,
  onSelectLength,
  onSelectStrategy,
  onSelectSpeedMode,
  onRun,
  onPause,
  onResume,
  onStop,
  onReset,
}: CombinationRunnerProps) {
  const logBoxRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight
    }
  }, [logs.length])

  const effectiveLength =
    selectedLength === 'auto'
      ? Math.max(2, Math.min(6, vaultPinLength))
      : selectedLength
  const totalCombinations = Math.pow(10, effectiveLength)
  const progressRatio = Math.min(1, stats.attempts / totalCombinations)

  const isRunning = runnerStatus === 'running'
  const isPaused = runnerStatus === 'paused'
  const isActive = isRunning || isPaused
  const isVaultLocked = vaultStatus === 'locked'

  const displayDigits = (
    stats.currentGuess || '0'.repeat(effectiveLength)
  ).padStart(effectiveLength, '0')

  const showSixDigitWarning = effectiveLength >= 6 && !phoneProtection

  const speedLabel =
    speedMode === 'live'
      ? t.speedLive
      : speedMode === 'max'
        ? t.speedMax
        : t.speedEnclave

  const minMainStr = '1'.padEnd(effectiveLength, '0')
  const maxMainStr = '9'.repeat(effectiveLength)
  const maxZeroStr = '0' + '9'.repeat(effectiveLength - 1)

  const phaseLabel =
    stats.phase === 'dictionary'
      ? t.phaseDictionary
      : stats.phase === 'main_range'
        ? t.phaseMainRange(minMainStr, maxMainStr)
        : stats.phase === 'leading_zero'
          ? t.phaseLeadingZero(maxZeroStr)
          : t.phaseSequential

  const estFullHardwareTime = formatClockCompact(
    totalCombinations * 3600,
    timeUnits
  )

  return (
    <section
      aria-labelledby="runner-heading"
      className="flex flex-col rounded-[24px] border border-black/10 bg-[#141519] p-5 text-[#F5F5F7] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.28)] sm:p-6 dark:border-white/[0.09] dark:bg-[#0E1320] dark:shadow-[0_20px_50px_-14px_rgba(0,0,0,0.6)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
              isRunning
                ? 'border-white/30 bg-white/15 text-white'
                : runnerStatus === 'matched'
                  ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                  : runnerStatus === 'wiped' || runnerStatus === 'rate_limited'
                    ? 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                    : 'border-white/12 bg-white/[0.07] text-white/85'
            }`}
          >
            <Terminal className="h-4 w-4" strokeWidth={2} />
          </div>
          <div>
            <h2
              id="runner-heading"
              className="text-[17px] font-semibold tracking-[-0.015em] text-white"
            >
              {t.title}
            </h2>
            <p className="text-xs text-[#94A3B8]">{t.subtitle}</p>
          </div>
        </div>

        {/* Speed Mode Control */}
        <div
          className="inline-flex rounded-full border border-white/10 bg-white/[0.06] p-0.5"
          role="group"
          aria-label={t.speedLabel}
        >
          {(
            [
              { id: 'live', label: t.speedLive },
              { id: 'max', label: t.speedMax },
              { id: 'enclave', label: t.speedEnclave },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              disabled={isActive}
              onClick={() => onSelectSpeedMode(mode.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                speedMode === mode.id
                  ? 'bg-white text-[#141416] shadow-xs'
                  : 'text-[#94A3B8] hover:text-white'
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Strategy & Length Controls */}
      <div className="mt-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94A3B8]">
            {t.strategyLabel}
          </span>
          <div
            className="inline-flex rounded-full border border-white/10 bg-white/[0.05] p-0.5"
            role="group"
            aria-label={t.strategyLabel}
          >
            {(
              [
                { id: 'sequential', label: t.strategySequential },
                { id: 'dictionary', label: t.strategyDictionary },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isActive}
                onClick={() => onSelectStrategy(opt.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  strategy === opt.id
                    ? 'bg-white/16 text-white'
                    : 'text-[#94A3B8] hover:text-white'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94A3B8]">
            {t.targetLength}
          </span>
          <div
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.05] p-0.5"
            role="group"
            aria-label={t.targetLength}
          >
            <button
              type="button"
              disabled={isActive}
              onClick={() => onSelectLength('auto')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                selectedLength === 'auto'
                  ? 'bg-white/16 text-white'
                  : 'text-[#94A3B8] hover:text-white'
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {t.autoLabel}
              {isVaultLocked ? ` (${vaultPinLength})` : ''}
            </button>
            {[2, 3, 4, 5, 6].map((len) => (
              <button
                key={len}
                type="button"
                disabled={isActive}
                onClick={() => onSelectLength(len)}
                className={`tabular-nums-data rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  selectedLength === len
                    ? 'bg-white/16 text-white'
                    : 'text-[#94A3B8] hover:text-white'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {t.digitsShort(len)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 6-digit Speed Warning */}
      {showSixDigitWarning && (
        <div
          role="note"
          className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>
            {t.sixDigitWarningStart}
            <strong>1,000,000</strong>
            {speedMode === 'max'
              ? t.sixDigitWarningMax
              : t.sixDigitWarningPaced(speedLabel)}
          </span>
        </div>
      )}

      {/* Live Digit Stage */}
      <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/35 p-4">
        <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
          <span className="font-mono-data">
            10^{effectiveLength} ·{' '}
            {strategy === 'dictionary' && isActive
              ? phaseLabel
              : `${totalCombinations.toLocaleString()}`}
          </span>
          <span
            className={`font-medium ${
              isRunning
                ? 'text-white'
                : isPaused
                  ? 'text-amber-300'
                  : runnerStatus === 'matched'
                    ? 'text-emerald-400'
                    : runnerStatus === 'wiped' ||
                        runnerStatus === 'rate_limited' ||
                        runnerStatus === 'exhausted'
                      ? 'text-rose-400'
                      : 'text-[#94A3B8]'
            }`}
          >
            {runnerStatus === 'idle' && t.statusReady}
            {runnerStatus === 'running' && t.statusRunning}
            {runnerStatus === 'paused' && t.statusPaused}
            {runnerStatus === 'matched' && t.statusMatched}
            {runnerStatus === 'exhausted' && t.statusExhausted}
            {runnerStatus === 'wiped' && t.statusWiped}
            {runnerStatus === 'rate_limited' && t.statusRateLimited}
            {runnerStatus === 'stopped' && t.statusStopped}
          </span>
        </div>

        {/* Glassmorphic Digit Cells matching Image 2 */}
        <div className="my-5 flex items-center justify-center gap-2">
          {displayDigits.split('').map((char, idx) => (
            <div
              key={idx}
              className={`font-mono-data flex h-12 w-10 items-center justify-center rounded-xl border text-2xl font-semibold transition-colors sm:h-13 sm:w-11 ${
                runnerStatus === 'matched'
                  ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-300 shadow-[0_0_20px_-6px_rgba(52,211,153,0.45)]'
                  : runnerStatus === 'wiped' || runnerStatus === 'rate_limited'
                    ? 'border-rose-400/45 bg-rose-500/12 text-rose-300'
                    : isRunning
                      ? 'border-white/40 bg-white/[0.08] text-white'
                      : 'border-white/12 bg-white/[0.04] text-white/80'
              }`}
            >
              {char}
            </div>
          ))}
        </div>

        {/* GPU-composited 60fps Progress Bar */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full w-full origin-left will-change-transform rounded-full transition-transform duration-75 ${
              runnerStatus === 'matched'
                ? 'bg-emerald-400'
                : runnerStatus === 'wiped' || runnerStatus === 'rate_limited'
                  ? 'bg-rose-400'
                  : isPaused
                    ? 'bg-amber-400'
                    : 'bg-white'
            }`}
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        {/* Telemetry */}
        <div
          className={`mt-4 grid gap-2 border-t border-white/[0.08] pt-3 ${
            phoneProtection || stats.simulatedLockoutSec > 0
              ? 'grid-cols-2 sm:grid-cols-4'
              : 'grid-cols-3'
          }`}
        >
          <div>
            <p className="text-[11px] text-[#94A3B8]">{t.attemptsLabel}</p>
            <p className="font-mono-data mt-0.5 text-sm font-semibold text-white">
              {stats.attempts.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94A3B8]">{t.rateLabel}</p>
            <p className="font-mono-data mt-0.5 text-sm font-semibold text-white">
              {stats.ratePerSec.toLocaleString()}/s
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94A3B8]">{t.elapsedLabel}</p>
            <p className="font-mono-data mt-0.5 text-sm font-semibold text-white">
              {formatDuration(stats.elapsedMs)}
            </p>
          </div>
          {(phoneProtection || stats.simulatedLockoutSec > 0) && (
            <div>
              <p className="text-[11px] text-amber-300/80">{t.simLockoutLabel}</p>
              <p className="font-mono-data mt-0.5 text-sm font-semibold text-amber-300">
                {formatClockCompact(stats.simulatedLockoutSec, timeUnits)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Pill Controls (Image 1 & 3 contrast style) */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!isActive ? (
          <button
            type="button"
            disabled={!isVaultLocked}
            onClick={onRun}
            className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#141416] shadow-xs transition hover:bg-white/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Play className="h-4 w-4 fill-current" />
            {t.runScript}
          </button>
        ) : (
          <>
            {isRunning ? (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Pause className="h-4 w-4" />
                {t.pause}
              </button>
            ) : (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#141416] transition hover:bg-white/90"
              >
                <Play className="h-4 w-4 fill-current" />
                {t.resume}
              </button>
            )}
            <button
              type="button"
              onClick={onStop}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              {t.stop}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={isActive || (runnerStatus === 'idle' && stats.attempts === 0)}
          onClick={onReset}
          aria-label={t.reset}
          className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <RotateCcw className="h-4 w-4" />
          {t.reset}
        </button>
      </div>

      {!isVaultLocked && runnerStatus === 'idle' && (
        <p className="mt-2.5 text-xs text-[#94A3B8]">{t.lockFirstHint}</p>
      )}

      {/* Result Cards */}
      {runnerStatus === 'matched' && stats.foundPin && (
        <div
          role="status"
          className="animate-unlock mt-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4"
        >
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="text-sm font-semibold">{t.matchedTitle}</span>
          </div>
          <div
            className={`mt-3 grid gap-3 border-t border-emerald-400/15 pt-3 ${
              stats.simulatedLockoutSec > 0
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-3'
            }`}
          >
            <div>
              <p className="text-[11px] text-emerald-200/75">{t.foundPin}</p>
              <p className="font-mono-data mt-0.5 text-base font-bold text-emerald-100">
                {stats.foundPin}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-200/75">{t.totalAttempts}</p>
              <p className="font-mono-data mt-0.5 text-base font-bold text-emerald-100">
                {stats.attempts.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-200/75">{t.timeTaken}</p>
              <p className="font-mono-data mt-0.5 text-base font-bold text-emerald-100">
                {formatDuration(stats.elapsedMs)}
              </p>
            </div>
            {stats.simulatedLockoutSec > 0 && (
              <div>
                <p className="text-[11px] text-emerald-200/75">{t.simPhoneDelay}</p>
                <p className="font-mono-data mt-0.5 text-base font-bold text-emerald-100">
                  {formatClockCompact(stats.simulatedLockoutSec, timeUnits)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {runnerStatus === 'wiped' && (
        <div
          role="status"
          className="animate-unlock mt-4 rounded-2xl border border-rose-400/25 bg-rose-500/12 p-4"
        >
          <div className="flex items-center gap-2 text-rose-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span className="text-sm font-semibold">{t.wipedCardTitle}</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-rose-200">
            {t.wipedCardBody(
              stats.attempts.toLocaleString(),
              formatClockCompact(stats.simulatedLockoutSec, timeUnits)
            )}
          </p>
        </div>
      )}

      {runnerStatus === 'rate_limited' && (
        <div
          role="status"
          className="animate-unlock mt-4 rounded-2xl border border-amber-400/25 bg-amber-500/12 p-4"
        >
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="text-sm font-semibold">{t.rateLimitedCardTitle}</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-100/90">
            {t.rateLimitedCardBody(
              stats.attempts.toLocaleString(),
              formatClockCompact(stats.simulatedLockoutSec, timeUnits),
              estFullHardwareTime
            )}
          </p>
        </div>
      )}

      {runnerStatus === 'exhausted' && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-rose-400/25 bg-rose-500/12 px-4 py-3 text-xs text-rose-200"
        >
          {t.exhaustedMessage(totalCombinations.toLocaleString(), effectiveLength)}
        </div>
      )}

      {/* Minimal Console Stream */}
      <div className="mt-4 flex-1 rounded-2xl border border-white/[0.07] bg-black/30 p-3">
        <p className="mb-1.5 text-[11px] font-medium text-[#94A3B8]">
          {t.executionLogTitle}
        </p>
        <div
          ref={logBoxRef}
          className="font-mono-data max-h-24 space-y-1 overflow-y-auto text-[11px] leading-relaxed"
        >
          {logs.length === 0 ? (
            <p className="text-[#64748B]">{t.awaitingExecution}</p>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.tone === 'success'
                    ? 'text-emerald-300'
                    : entry.tone === 'danger'
                      ? 'text-rose-300'
                      : entry.tone === 'warning'
                        ? 'text-amber-300'
                        : entry.tone === 'info'
                          ? 'text-sky-300'
                          : 'text-[#CBD5E1]'
                }
              >
                <span className="opacity-50">[{entry.timestamp}] </span>
                <span>{entry.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
