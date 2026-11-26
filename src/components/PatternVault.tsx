import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Eye,
  EyeOff,
  FastForward,
  Grid3X3,
  Lock,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Unlock,
} from 'lucide-react'
import type { Translations } from '../i18n/translations'
import type { VaultStatus } from '../types/pinlab'
import {
  analyzePatternStrength,
  formatPatternHuman,
  generateRandomPattern,
  PATTERN_COUNTS_BY_LENGTH,
} from '../utils/patternSecurity'
import { formatClockCompact, getPhoneLockoutSeconds } from '../utils/pinSecurity'
import { PadlockVisual } from './PadlockVisual'
import { PatternGrid } from './PatternGrid'

interface PatternVaultProps {
  tVault: Translations['vault']
  tPat: Translations['patternVault']
  timeUnits: Translations['timeUnits']
  vaultStatus: VaultStatus
  pattern: number[]
  secretNote: string
  phoneProtection: boolean
  autoWipe: boolean
  unlockedBy: 'manual' | 'runner' | null
  runnerActive: boolean
  onPatternChange: (next: number[]) => void
  onSecretNoteChange: (nextNote: string) => void
  onPhoneProtectionChange: (enabled: boolean) => void
  onAutoWipeChange: (enabled: boolean) => void
  onLockVault: () => void
  onManualUnlock: () => void
  onManualWipe: () => void
  onEditVault: () => void
  onRestoreVault: () => void
}

function patternsMatch(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export const PatternVault = memo(function PatternVault({
  tVault,
  tPat,
  timeUnits,
  vaultStatus,
  pattern,
  secretNote,
  phoneProtection,
  autoWipe,
  unlockedBy,
  runnerActive,
  onPatternChange,
  onSecretNoteChange,
  onPhoneProtectionChange,
  onAutoWipeChange,
  onLockVault,
  onManualUnlock,
  onManualWipe,
  onEditVault,
  onRestoreVault,
}: PatternVaultProps) {
  const [showLines, setShowLines] = useState(true)
  const [setupError, setSetupError] = useState<string | null>(null)
  const [manualPattern, setManualPattern] = useState<number[]>([])
  const [manualError, setManualError] = useState<string | null>(null)
  const [manualStatus, setManualStatus] = useState<'idle' | 'error'>('idle')
  const [manualFailures, setManualFailures] = useState(0)
  const [lockoutRemainingSec, setLockoutRemainingSec] = useState(0)
  const noteRef = useRef<HTMLTextAreaElement | null>(null)

  const strength = useMemo(() => analyzePatternStrength(pattern), [pattern])

  useLayoutEffect(() => {
    const el = noteRef.current
    if (!el || vaultStatus !== 'setup') return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [secretNote, vaultStatus])

  useEffect(() => {
    if (lockoutRemainingSec <= 0) return
    const id = window.setInterval(() => {
      setLockoutRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [lockoutRemainingSec])

  const handleLockClick = () => {
    if (pattern.length < 4) {
      setSetupError(tPat.minDotsError)
      return
    }
    setSetupError(null)
    setManualPattern([])
    setManualError(null)
    setManualStatus('idle')
    setManualFailures(0)
    setLockoutRemainingSec(0)
    onLockVault()
  }

  const handleManualDrawComplete = (drawn: number[]) => {
    if (lockoutRemainingSec > 0 || runnerActive) return
    if (drawn.length < 4) {
      setManualError(tPat.tooShortManualError)
      setManualStatus('error')
      window.setTimeout(() => {
        setManualPattern([])
        setManualStatus('idle')
      }, 420)
      return
    }

    if (patternsMatch(drawn, pattern)) {
      setManualError(null)
      setManualPattern([])
      setManualStatus('idle')
      setManualFailures(0)
      setLockoutRemainingSec(0)
      onManualUnlock()
      return
    }

    const nextFails = manualFailures + 1
    setManualFailures(nextFails)

    if (phoneProtection && autoWipe && nextFails >= 10) {
      setManualPattern([])
      setManualError(null)
      setLockoutRemainingSec(0)
      onManualWipe()
      return
    }

    if (phoneProtection) {
      const penalty = getPhoneLockoutSeconds(nextFails)
      if (penalty > 0) setLockoutRemainingSec(penalty)
    }

    setManualError(tPat.wrongPatternError)
    setManualStatus('error')
    window.setTimeout(() => {
      setManualPattern([])
      setManualStatus('idle')
    }, 480)
  }

  const isLocked = vaultStatus === 'locked'
  const isUnlocked = vaultStatus === 'unlocked'
  const isWiped = vaultStatus === 'wiped'
  const isManualBlocked = lockoutRemainingSec > 0 || runnerActive

  const remainingBeforeWipe =
    phoneProtection && autoWipe ? Math.max(0, 10 - manualFailures) : null

  const spaceForLength =
    pattern.length >= 4 && pattern.length <= 9
      ? PATTERN_COUNTS_BY_LENGTH[pattern.length as 4 | 5 | 6 | 7 | 8 | 9].toLocaleString()
      : '—'

  if (isLocked || isWiped) {
    return (
      <section
        aria-labelledby="pattern-vault-heading"
        className="vault-scanlines relative flex flex-col overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-b from-[#0E1320] via-[#0A0E18] to-[#060910] p-5 text-[#F5F5F7] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.45)] sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.06]">
              <Lock className="h-4 w-4 text-white/80" />
            </span>
            <h2
              id="pattern-vault-heading"
              className="text-sm font-semibold tracking-[-0.01em] text-white"
            >
              {tPat.title}
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              isWiped
                ? 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                : 'border-white/12 bg-white/[0.06] text-white/80'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isWiped ? 'bg-rose-400' : 'bg-amber-400'
              }`}
            />
            {isWiped ? tVault.statusWiped : tVault.statusLocked}
          </span>
        </div>

        <div className="mt-2 flex flex-1 flex-col items-center text-center">
          <PadlockVisual state={isWiped ? 'wiped' : 'locked'} />

          {isWiped ? (
            <div className="animate-unlock mt-2 flex flex-col items-center gap-3 pb-4">
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-white">
                {tVault.wipedTitle}
              </h3>
              <p className="max-w-xs text-xs leading-relaxed text-[#94A3B8]">
                {tVault.wipedSubtitle}
              </p>
              <button
                type="button"
                onClick={onRestoreVault}
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#0B0E17] transition hover:bg-white/90 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                {tVault.restoreVault}
              </button>
            </div>
          ) : (
            <>
              <h3 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-white">
                {lockoutRemainingSec > 0
                  ? tVault.lockoutTitle(
                      formatClockCompact(lockoutRemainingSec, timeUnits)
                    )
                  : tPat.sealedTitle}
              </h3>
              <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                {phoneProtection
                  ? tVault.sealedProtectedSubtitle(remainingBeforeWipe)
                  : tPat.sealedOpenSubtitle}
              </p>

              {lockoutRemainingSec > 0 && (
                <button
                  type="button"
                  onClick={() => setLockoutRemainingSec(0)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/15"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  {tVault.lockoutFastForward}
                </button>
              )}

              <div className="mt-4 flex flex-col items-center">
                <PatternGrid
                  pattern={manualPattern}
                  interactive
                  disabled={isManualBlocked}
                  theme="dark"
                  status={manualStatus}
                  sizeClass="w-56 h-56 sm:w-60 sm:h-60"
                  onPatternChange={setManualPattern}
                  onPatternComplete={handleManualDrawComplete}
                />
              </div>

              {manualError && lockoutRemainingSec === 0 && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-400">
                  {manualError}
                </p>
              )}

              <div className="mt-auto flex w-full items-center justify-end border-t border-white/10 pt-3">
                <button
                  type="button"
                  disabled={runnerActive}
                  onClick={onEditVault}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#94A3B8] transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {tVault.resetToSetup}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="pattern-vault-heading"
      className="flex flex-col rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_28px_-10px_rgba(0,0,0,0.06)] transition-colors sm:p-6 dark:border-white/[0.09] dark:bg-[#141720] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_18px_40px_-12px_rgba(0,0,0,0.55)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isUnlocked
                ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                : 'bg-[#141416] text-white dark:bg-white dark:text-[#141416]'
            }`}
          >
            {isUnlocked ? (
              <Unlock className="h-4 w-4" strokeWidth={2} />
            ) : (
              <Grid3X3 className="h-4 w-4" strokeWidth={2} />
            )}
          </div>
          <div>
            <h2
              id="pattern-vault-heading"
              className="text-[17px] font-semibold tracking-[-0.015em] text-[#141416] dark:text-[#F5F5F7]"
            >
              {tPat.title}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {tPat.subtitle}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            isUnlocked
              ? 'bg-emerald-600/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
              : 'bg-[#F2F3F5] text-[#515154] dark:bg-white/[0.08] dark:text-[#AEAEB2]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isUnlocked ? 'bg-emerald-500' : 'bg-[#8E8E93]'
            }`}
          />
          {isUnlocked ? tVault.statusUnlocked : tVault.statusSetup}
        </span>
      </div>

      {vaultStatus === 'setup' && (
        <div className="mt-4 flex flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {tPat.drawHint}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onPatternChange([0, 3, 6, 7, 8])
                  setSetupError(null)
                }}
                className="rounded-full bg-[#F2F3F5] px-2.5 py-1 text-[11px] font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:bg-white/[0.08] dark:text-[#F5F5F7] dark:hover:bg-white/[0.14]"
              >
                {tPat.presetL}
              </button>
              <button
                type="button"
                onClick={() => {
                  onPatternChange([0, 1, 2, 4, 6, 7, 8])
                  setSetupError(null)
                }}
                className="rounded-full bg-[#F2F3F5] px-2.5 py-1 text-[11px] font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:bg-white/[0.08] dark:text-[#F5F5F7] dark:hover:bg-white/[0.14]"
              >
                {tPat.presetZ}
              </button>
              <button
                type="button"
                onClick={() => {
                  const len = Math.max(4, Math.min(7, pattern.length || 5))
                  onPatternChange(generateRandomPattern(len))
                  setSetupError(null)
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#F2F3F5] px-2.5 py-1 text-[11px] font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:bg-white/[0.08] dark:text-[#F5F5F7] dark:hover:bg-white/[0.14]"
              >
                <Shuffle className="h-3 w-3" />
                {tPat.randomBtn}
              </button>
              <button
                type="button"
                onClick={() => setShowLines((prev) => !prev)}
                aria-label={showLines ? tPat.hideLines : tPat.showLines}
                className="inline-flex items-center gap-1 rounded-full bg-[#F2F3F5] px-2.5 py-1 text-[11px] font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:bg-white/[0.08] dark:text-[#F5F5F7] dark:hover:bg-white/[0.14]"
              >
                {showLines ? (
                  <EyeOff className="h-3 w-3" />
                ) : (
                  <Eye className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center rounded-2xl border border-black/[0.06] bg-[#F5F6F8] py-3 dark:border-white/[0.08] dark:bg-[#0D111C]">
            <PatternGrid
              pattern={pattern}
              interactive
              masked={!showLines}
              theme="light"
              sizeClass="w-52 h-52 sm:w-56 sm:h-56 dark:hidden"
              onPatternChange={(next) => {
                onPatternChange(next)
                if (next.length >= 4) setSetupError(null)
              }}
              onPatternComplete={(next) => {
                onPatternChange(next)
                if (next.length < 4) {
                  setSetupError(tPat.minDotsError)
                } else {
                  setSetupError(null)
                }
              }}
            />
            <PatternGrid
              pattern={pattern}
              interactive
              masked={!showLines}
              theme="dark"
              sizeClass="hidden w-52 h-52 sm:w-56 sm:h-56 dark:block"
              onPatternChange={(next) => {
                onPatternChange(next)
                if (next.length >= 4) setSetupError(null)
              }}
              onPatternComplete={(next) => {
                onPatternChange(next)
                if (next.length < 4) {
                  setSetupError(tPat.minDotsError)
                } else {
                  setSetupError(null)
                }
              }}
            />
          </div>

          {/* Strength + Node Path */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${
                strength.level === 'weak'
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                  : strength.level === 'predictable'
                    ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-600/12 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {tVault.strengthLevels[strength.level]} ·{' '}
              {tPat.strengthReasons[strength.reason]}
            </span>

            <span className="font-mono-data text-[#6E6E73] dark:text-[#98989D]">
              {pattern.length >= 4
                ? `${showLines ? formatPatternHuman(pattern) : `${pattern.length} dots`} · ${spaceForLength}`
                : tPat.dotsCount(pattern.length, spaceForLength)}
            </span>
          </div>

          {setupError && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {setupError}
            </p>
          )}

          {/* Security Policy Switches */}
          <div className="divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-[#F5F6F8] dark:divide-white/[0.07] dark:border-white/[0.08] dark:bg-white/[0.04]">
            <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-[#141416] dark:text-[#F5F5F7]">
                  {tVault.phoneProtectionLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  {tVault.phoneProtectionHint}
                </p>
              </div>
              <input
                type="checkbox"
                checked={phoneProtection}
                onChange={(e) => onPhoneProtectionChange(e.target.checked)}
                className="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-black/15 p-0.5 transition-colors before:block before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow-xs before:transition-transform checked:bg-[#141416] checked:before:translate-x-4 dark:bg-white/20 dark:checked:bg-[#30D158]"
              />
            </label>

            {phoneProtection && (
              <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#141416] dark:text-[#F5F5F7]">
                    {tVault.autoWipeLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                    {tVault.autoWipeHint}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoWipe}
                  onChange={(e) => onAutoWipeChange(e.target.checked)}
                  className="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-black/15 p-0.5 transition-colors before:block before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow-xs before:transition-transform checked:bg-rose-500 checked:before:translate-x-4 dark:bg-white/20 dark:checked:bg-rose-500"
                />
              </label>
            )}
          </div>

          <div>
            <label
              htmlFor="pattern-secret-note"
              className="mb-1.5 block text-sm font-medium text-[#141416] dark:text-[#F5F5F7]"
            >
              {tVault.secretNoteLabel}
            </label>
            <textarea
              ref={noteRef}
              id="pattern-secret-note"
              rows={3}
              value={secretNote}
              onChange={(e) => onSecretNoteChange(e.target.value)}
              placeholder={tVault.secretNotePlaceholder}
              className="min-h-[88px] w-full resize-none overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F5F6F8] px-3.5 py-2.5 text-sm leading-relaxed text-[#141416] placeholder:text-[#86868B] focus:border-[#141416] focus:bg-white focus:outline-none focus:ring-4 focus:ring-black/[0.06] dark:border-white/12 dark:bg-white/[0.05] dark:text-[#F5F5F7] dark:placeholder:text-[#6E6E73] dark:focus:border-white/50 dark:focus:bg-[#1A1E29]"
            />
          </div>

          <div className="mt-auto pt-1">
            <button
              type="button"
              disabled={pattern.length < 4}
              onClick={handleLockClick}
              className="inline-flex min-h-[46px] w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-[#141416] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#27272A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-[#141416] dark:hover:bg-white/90"
            >
              <Lock className="h-4 w-4" />
              {tPat.lockPatternBtn}
            </button>
          </div>
        </div>
      )}

      {isUnlocked && (
        <div className="animate-unlock mt-5 flex flex-1 flex-col gap-4">
          <div className="rounded-2xl border border-emerald-600/20 bg-emerald-500/10 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="text-sm font-semibold">
                  {unlockedBy === 'runner'
                    ? tVault.unlockedByRunner
                    : tVault.unlockedManually}
                </span>
              </div>
              <span className="font-mono-data rounded-full bg-emerald-600/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                {formatPatternHuman(pattern)}
              </span>
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-black/[0.06] bg-[#F5F6F8] p-4 dark:border-white/10 dark:bg-white/[0.05]">
            <p className="mb-1.5 text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
              {tVault.revealedNoteLabel}
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#141416] dark:text-[#F5F5F7]">
              {secretNote.trim() || tVault.emptyNoteFallback}
            </p>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onEditVault}
              className="min-h-[44px] rounded-full border border-black/10 bg-[#F5F6F8] px-4 py-2.5 text-sm font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:border-white/12 dark:bg-white/8 dark:text-[#F5F5F7] dark:hover:bg-white/12"
            >
              {tVault.editPinAndNote}
            </button>
            <button
              type="button"
              onClick={() => {
                setManualPattern([])
                setManualError(null)
                setManualFailures(0)
                setLockoutRemainingSec(0)
                onLockVault()
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#141416] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#27272A] dark:bg-white dark:text-[#141416] dark:hover:bg-white/90"
            >
              <Lock className="h-4 w-4" />
              {tVault.lockAgain}
            </button>
          </div>
        </div>
      )}
    </section>
  )
})
