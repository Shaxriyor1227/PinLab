import { useEffect, useRef } from 'react'
import {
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
  PatternLengthTarget,
  PatternSimulationStats,
  RunnerStatus,
  SpeedMode,
  VaultStatus,
} from '../types/pinlab'
import {
  formatPatternHuman,
  getPatternKeyspace,
} from '../utils/patternSecurity'
import { formatClockCompact } from '../utils/pinSecurity'
import { PatternGrid } from './PatternGrid'

interface PatternRunnerProps {
  tRunner: Translations['runner']
  tPatRunner: Translations['patternRunner']
  timeUnits: Translations['timeUnits']
  vaultStatus: VaultStatus
  vaultPatternLength: number
  phoneProtection: boolean
  selectedLength: PatternLengthTarget
  strategy: AttackStrategy
  speedMode: SpeedMode
  runnerStatus: RunnerStatus
  stats: PatternSimulationStats
  logs: LogEntry[]
  onSelectLength: (target: PatternLengthTarget) => void
  onSelectStrategy: (strategy: AttackStrategy) => void
  onSelectSpeedMode: (mode: SpeedMode) => void
  onRun: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onReset: () => void
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms.toFixed(1)} ms`
  return `${(ms / 1000).toFixed(2)} s`
}

export function PatternRunner({
  tRunner,
  tPatRunner,
  timeUnits,
  vaultStatus,
  vaultPatternLength,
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
}: PatternRunnerProps) {
  const logBoxRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight
    }
  }, [logs.length])

  const effectiveTarget: 'all' | 4 | 5 | 6 | 7 | 8 | 9 =
    selectedLength === 'auto'
      ? (Math.max(4, Math.min(9, vaultPatternLength || 5)) as
          | 4
          | 5
          | 6
          | 7
          | 8
          | 9)
      : selectedLength

  const totalKeyspace = getPatternKeyspace(effectiveTarget)
  const progressRatio = Math.min(1, stats.attempts / totalKeyspace)

  const isRunning = runnerStatus === 'running'
  const isPaused = runnerStatus === 'paused'
  const isActive = isRunning || isPaused
  const isVaultLocked = vaultStatus === 'locked'

  const gridStatus =
    runnerStatus === 'matched'
      ? 'matched'
      : runnerStatus === 'wiped'
        ? 'wiped'
        : isRunning
          ? 'active'
          : 'idle'

  return (
    <section
      aria-labelledby="pattern-runner-heading"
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
                  : runnerStatus === 'wiped'
                    ? 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                    : 'border-white/12 bg-white/[0.07] text-white/85'
            }`}
          >
            <Terminal className="h-4 w-4" strokeWidth={2} />
          </div>
          <div>
            <h2
              id="pattern-runner-heading"
              className="text-[17px] font-semibold tracking-[-0.015em] text-white"
            >
              {tPatRunner.title}
            </h2>
            <p className="text-xs text-[#94A3B8]">{tPatRunner.subtitle}</p>
          </div>
        </div>

        <div
          className="inline-flex rounded-full border border-white/10 bg-white/[0.06] p-0.5"
          role="group"
          aria-label={tRunner.speedLabel}
        >
          {(
            [
              { id: 'live', label: tRunner.speedLive },
              { id: 'max', label: tRunner.speedMax },
              { id: 'enclave', label: tRunner.speedEnclave },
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

      {/* Strategy & Length */}
      <div className="mt-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94A3B8]">
            {tRunner.strategyLabel}
          </span>
          <div className="inline-flex rounded-full border border-white/10 bg-white/[0.05] p-0.5">
            {(
              [
                { id: 'sequential', label: tRunner.strategySequential },
                { id: 'dictionary', label: tRunner.strategyDictionary },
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
            {tRunner.targetLength}
          </span>
          <div className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.05] p-0.5">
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
              {tRunner.autoLabel}
              {isVaultLocked ? ` (${vaultPatternLength})` : ''}
            </button>
            <button
              type="button"
              disabled={isActive}
              onClick={() => onSelectLength('all')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                selectedLength === 'all'
                  ? 'bg-white/16 text-white'
                  : 'text-[#94A3B8] hover:text-white'
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {tPatRunner.targetAll}
            </button>
            {([4, 5, 6, 7, 8, 9] as const).map((len) => (
              <button
                key={len}
                type="button"
                disabled={isActive}
                onClick={() => onSelectLength(len)}
                className={`tabular-nums-data rounded-full px-2 py-1 text-xs font-medium transition ${
                  selectedLength === len
                    ? 'bg-white/16 text-white'
                    : 'text-[#94A3B8] hover:text-white'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {len}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live 3x3 Scanner Stage */}
      <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/35 p-4">
        <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
          <span className="font-mono-data">
            {totalKeyspace.toLocaleString()} ·{' '}
            {strategy === 'dictionary' && isActive
              ? stats.phase === 'smart'
                ? tPatRunner.phaseSmart
                : tPatRunner.phaseDfs
              : stats.currentPattern.length > 0
                ? formatPatternHuman(stats.currentPattern)
                : '3×3 DFS'}
          </span>
          <span
            className={`font-medium ${
              isRunning
                ? 'text-white'
                : isPaused
                  ? 'text-amber-300'
                  : runnerStatus === 'matched'
                    ? 'text-emerald-400'
                    : runnerStatus === 'wiped' || runnerStatus === 'exhausted'
                      ? 'text-rose-400'
                      : 'text-[#94A3B8]'
            }`}
          >
            {runnerStatus === 'idle' && tRunner.statusReady}
            {runnerStatus === 'running' && tRunner.statusRunning}
            {runnerStatus === 'paused' && tRunner.statusPaused}
            {runnerStatus === 'matched' && tRunner.statusMatched}
            {runnerStatus === 'exhausted' && tRunner.statusExhausted}
            {runnerStatus === 'wiped' && tRunner.statusWiped}
            {runnerStatus === 'stopped' && tRunner.statusStopped}
          </span>
        </div>

        <div className="my-3 flex items-center justify-center">
          <PatternGrid
            pattern={stats.currentPattern}
            theme="dark"
            status={gridStatus}
            sizeClass="w-44 h-44 sm:w-48 sm:h-48"
          />
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full w-full origin-left will-change-transform rounded-full transition-transform duration-75 ${
              runnerStatus === 'matched'
                ? 'bg-emerald-400'
                : runnerStatus === 'wiped'
                  ? 'bg-rose-400'
                  : isPaused
                    ? 'bg-amber-400'
                    : 'bg-white'
            }`}
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        <div
          className={`mt-4 grid gap-2 border-t border-white/[0.08] pt-3 ${
            phoneProtection || stats.simulatedLockoutSec > 0
              ? 'grid-cols-2 sm:grid-cols-4'
              : 'grid-cols-3'
          }`}
        >
          <div>
            <p className="text-[11px] text-[#94A3B8]">{tRunner.attemptsLabel}</p>
            <p className="font-mono-data mt-0.5 text-sm font-semibold text-white">
              {stats.attempts.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94A3B8]">{tRunner.rateLabel}</p>
            <p className="font-mono-data mt-0.5 text-sm font-semibold text-white">
              {stats.ratePerSec.toLocaleString()}/s
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94A3B8]">{tRunner.elapsedLabel}</p>
            <p className="font-mono-data mt-0.5 text-sm font-semibold text-white">
              {formatDuration(stats.elapsedMs)}
            </p>
          </div>
          {(phoneProtection || stats.simulatedLockoutSec > 0) && (
            <div>
              <p className="text-[11px] text-amber-300/80">
                {tRunner.simLockoutLabel}
              </p>
              <p className="font-mono-data mt-0.5 text-sm font-semibold text-amber-300">
                {formatClockCompact(stats.simulatedLockoutSec, timeUnits)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!isActive ? (
          <button
            type="button"
            disabled={!isVaultLocked}
            onClick={onRun}
            className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#141416] shadow-xs transition hover:bg-white/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Play className="h-4 w-4 fill-current" />
            {tRunner.runScript}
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
                {tRunner.pause}
              </button>
            ) : (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#141416] transition hover:bg-white/90"
              >
                <Play className="h-4 w-4 fill-current" />
                {tRunner.resume}
              </button>
            )}
            <button
              type="button"
              onClick={onStop}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              {tRunner.stop}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={isActive || (runnerStatus === 'idle' && stats.attempts === 0)}
          onClick={onReset}
          aria-label={tRunner.reset}
          className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <RotateCcw className="h-4 w-4" />
          {tRunner.reset}
        </button>
      </div>

      {!isVaultLocked && runnerStatus === 'idle' && (
        <p className="mt-2.5 text-xs text-[#94A3B8]">
          {tPatRunner.lockFirstHint}
        </p>
      )}

      {runnerStatus === 'matched' && stats.foundPattern && (
        <div
          role="status"
          className="animate-unlock mt-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4"
        >
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="text-sm font-semibold">{tRunner.matchedTitle}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-emerald-400/15 pt-3">
            <div>
              <p className="text-[11px] text-emerald-200/75">
                {tPatRunner.foundPatternLabel}
              </p>
              <p className="font-mono-data mt-0.5 text-sm font-bold text-emerald-100">
                {formatPatternHuman(stats.foundPattern)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-200/75">
                {tRunner.totalAttempts}
              </p>
              <p className="font-mono-data mt-0.5 text-sm font-bold text-emerald-100">
                {stats.attempts.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-200/75">
                {tRunner.timeTaken}
              </p>
              <p className="font-mono-data mt-0.5 text-sm font-bold text-emerald-100">
                {formatDuration(stats.elapsedMs)}
              </p>
            </div>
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
            <span className="text-sm font-semibold">{tRunner.wipedCardTitle}</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-rose-200">
            {tRunner.wipedCardBody(
              stats.attempts.toLocaleString(),
              formatClockCompact(stats.simulatedLockoutSec, timeUnits)
            )}
          </p>
        </div>
      )}

      {runnerStatus === 'exhausted' && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-rose-400/25 bg-rose-500/12 px-4 py-3 text-xs text-rose-200"
        >
          {tPatRunner.exhaustedPatternMsg(totalKeyspace.toLocaleString())}
        </div>
      )}

      <div className="mt-4 flex-1 rounded-2xl border border-white/[0.07] bg-black/30 p-3">
        <p className="mb-1.5 text-[11px] font-medium text-[#94A3B8]">
          {tRunner.executionLogTitle}
        </p>
        <div
          ref={logBoxRef}
          className="font-mono-data max-h-24 space-y-1 overflow-y-auto text-[11px] leading-relaxed"
        >
          {logs.length === 0 ? (
            <p className="text-[#64748B]">{tRunner.awaitingExecution}</p>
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
