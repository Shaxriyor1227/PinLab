import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import {
  Delete,
  Eye,
  EyeOff,
  FastForward,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Unlock,
} from 'lucide-react'
import type { Translations } from '../i18n/translations'
import type { VaultStatus } from '../types/pinlab'
import {
  analyzePinStrength,
  formatClockCompact,
  getPhoneLockoutSeconds,
} from '../utils/pinSecurity'
import { PadlockVisual } from './PadlockVisual'

interface LockedVaultProps {
  t: Translations['vault']
  timeUnits: Translations['timeUnits']
  vaultStatus: VaultStatus
  pin: string
  secretNote: string
  phoneProtection: boolean
  autoWipe: boolean
  unlockedBy: 'manual' | 'runner' | null
  runnerActive: boolean
  onPinChange: (nextPin: string) => void
  onSecretNoteChange: (nextNote: string) => void
  onPhoneProtectionChange: (enabled: boolean) => void
  onAutoWipeChange: (enabled: boolean) => void
  onLockVault: () => void
  onManualUnlock: () => void
  onManualWipe: () => void
  onEditVault: () => void
  onRestoreVault: () => void
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

export const LockedVault = memo(function LockedVault({
  t,
  timeUnits,
  vaultStatus,
  pin,
  secretNote,
  phoneProtection,
  autoWipe,
  unlockedBy,
  runnerActive,
  onPinChange,
  onSecretNoteChange,
  onPhoneProtectionChange,
  onAutoWipeChange,
  onLockVault,
  onManualUnlock,
  onManualWipe,
  onEditVault,
  onRestoreVault,
}: LockedVaultProps) {
  const [showPin, setShowPin] = useState(true)
  const [setupError, setSetupError] = useState<string | null>(null)
  const [manualAttempt, setManualAttempt] = useState('')
  const [manualError, setManualError] = useState<string | null>(null)
  const [shakePad, setShakePad] = useState(false)
  const [manualFailures, setManualFailures] = useState(0)
  const [lockoutRemainingSec, setLockoutRemainingSec] = useState(0)
  const noteRef = useRef<HTMLTextAreaElement | null>(null)

  const pinStrength = useMemo(() => analyzePinStrength(pin), [pin])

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

  const handlePinInput = (raw: string) => {
    const sanitized = raw.replace(/\D/g, '').slice(0, 6)
    onPinChange(sanitized)
    if (setupError && sanitized.length >= 2) {
      setSetupError(null)
    }
  }

  const handleGenerateRandomPin = () => {
    const length = pin.length >= 2 && pin.length <= 6 ? pin.length : 4
    const max = Math.pow(10, length)
    const randomVal = Math.floor(Math.random() * max)
    onPinChange(randomVal.toString().padStart(length, '0'))
    setSetupError(null)
  }

  const handleLockSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (pin.length < 2 || pin.length > 6) {
      setSetupError(t.pinLengthError)
      return
    }
    setSetupError(null)
    setManualAttempt('')
    setManualError(null)
    setManualFailures(0)
    setLockoutRemainingSec(0)
    onLockVault()
  }

  const verifyManualPin = (candidate: string) => {
    if (lockoutRemainingSec > 0 || runnerActive) return
    if (candidate.length < pin.length) {
      setManualError(t.manualIncompleteError(pin.length))
      return
    }
    if (candidate === pin) {
      setManualError(null)
      setManualAttempt('')
      setManualFailures(0)
      setLockoutRemainingSec(0)
      onManualUnlock()
      return
    }

    const nextFails = manualFailures + 1
    setManualFailures(nextFails)

    if (phoneProtection && autoWipe && nextFails >= 10) {
      setManualAttempt('')
      setManualError(null)
      setLockoutRemainingSec(0)
      onManualWipe()
      return
    }

    if (phoneProtection) {
      const penaltySec = getPhoneLockoutSeconds(nextFails)
      if (penaltySec > 0) {
        setLockoutRemainingSec(penaltySec)
      }
    }

    setManualError(t.manualWrongError)
    setShakePad(true)
    window.setTimeout(() => {
      setShakePad(false)
      setManualAttempt('')
    }, 340)
  }

  const handleKeypadDigit = (digit: string) => {
    if (lockoutRemainingSec > 0 || runnerActive) return
    if (manualAttempt.length >= pin.length) return
    const next = manualAttempt + digit
    setManualAttempt(next)
    setManualError(null)
    if (next.length === pin.length) {
      verifyManualPin(next)
    }
  }

  const handleManualInput = (raw: string) => {
    if (lockoutRemainingSec > 0 || runnerActive) return
    const sanitized = raw.replace(/\D/g, '').slice(0, pin.length)
    setManualAttempt(sanitized)
    setManualError(null)
    if (sanitized.length === pin.length) {
      verifyManualPin(sanitized)
    }
  }

  const isLocked = vaultStatus === 'locked'
  const isUnlocked = vaultStatus === 'unlocked'
  const isWiped = vaultStatus === 'wiped'
  const isManualBlocked = lockoutRemainingSec > 0 || runnerActive

  const remainingBeforeWipe =
    phoneProtection && autoWipe ? Math.max(0, 10 - manualFailures) : null

  // Locked & Wiped states adopt the Image 2 deep obsidian hardware vault look
  if (isLocked || isWiped) {
    return (
      <section
        aria-labelledby="vault-heading"
        className="vault-scanlines relative flex flex-col overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-b from-[#0E1320] via-[#0A0E18] to-[#060910] p-5 text-[#F5F5F7] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.45)] sm:p-6"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.06]">
              <Lock className="h-4 w-4 text-white/80" />
            </span>
            <div>
              <h2
                id="vault-heading"
                className="text-sm font-semibold tracking-[-0.01em] text-white"
              >
                {t.title}
              </h2>
            </div>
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
            {isWiped ? t.statusWiped : t.statusLocked}
          </span>
        </div>

        {/* Sculpted Padlock Focal Point (Image 2 style) */}
        <div className="mt-2 flex flex-col items-center text-center">
          <PadlockVisual state={isWiped ? 'wiped' : 'locked'} />

          {isWiped ? (
            <div className="animate-unlock mt-2 flex flex-col items-center gap-3 pb-4">
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-white">
                {t.wipedTitle}
              </h3>
              <p className="max-w-xs text-xs leading-relaxed text-[#94A3B8]">
                {t.wipedSubtitle}
              </p>
              <button
                type="button"
                onClick={onRestoreVault}
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#0B0E17] transition hover:bg-white/90 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                {t.restoreVault}
              </button>
            </div>
          ) : (
            <>
              <h3 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-white">
                {lockoutRemainingSec > 0
                  ? t.lockoutTitle(formatClockCompact(lockoutRemainingSec, timeUnits))
                  : t.sealedTitle(pin.length)}
              </h3>
              <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                {phoneProtection
                  ? t.sealedProtectedSubtitle(remainingBeforeWipe)
                  : t.sealedOpenSubtitle}
              </p>

              {/* Image 2 Glassmorphic Digit Slots */}
              <div
                className={`mt-5 flex items-center justify-center gap-2 ${shakePad ? 'animate-shake' : ''}`}
                aria-label={`${manualAttempt.length} / ${pin.length}`}
              >
                {Array.from({ length: pin.length }).map((_, idx) => {
                  const filled = idx < manualAttempt.length
                  const isActiveSlot =
                    idx === manualAttempt.length && !isManualBlocked
                  return (
                    <div
                      key={idx}
                      className={`flex h-12 w-10 items-center justify-center rounded-xl border transition-all duration-150 sm:h-13 sm:w-11 ${
                        isActiveSlot
                          ? 'border-white/70 bg-white/[0.08] shadow-[0_0_0_3px_rgba(255,255,255,0.08)]'
                          : filled
                            ? 'border-white/25 bg-white/[0.09]'
                            : 'border-white/12 bg-white/[0.03]'
                      }`}
                    >
                      {filled ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                      ) : isActiveSlot ? (
                        <span className="h-5 w-[1.5px] animate-pulse rounded-full bg-white/80" />
                      ) : null}
                    </div>
                  )
                })}
              </div>

              {lockoutRemainingSec > 0 && (
                <button
                  type="button"
                  onClick={() => setLockoutRemainingSec(0)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/15"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  {t.lockoutFastForward}
                </button>
              )}

              {manualError && lockoutRemainingSec === 0 && (
                <p
                  role="alert"
                  className="mt-2.5 text-xs font-medium text-rose-400"
                >
                  {manualError}
                </p>
              )}
            </>
          )}
        </div>

        {/* Manual Input + Keypad (only while locked) */}
        {isLocked && (
          <div className="mt-5 flex flex-1 flex-col gap-3">
            <div className="mx-auto grid w-full max-w-[264px] grid-cols-3 gap-2">
              {KEYPAD_KEYS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={isManualBlocked}
                  onClick={() => handleKeypadDigit(digit)}
                  className="tabular-nums-data flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-base font-medium text-white transition hover:bg-white/[0.12] active:scale-95 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                disabled={isManualBlocked}
                onClick={() => {
                  setManualAttempt('')
                  setManualError(null)
                }}
                className="flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl text-xs font-medium text-[#94A3B8] transition hover:bg-white/[0.06] hover:text-white active:scale-95 disabled:opacity-40"
              >
                {t.clearBtn}
              </button>
              <button
                type="button"
                disabled={isManualBlocked}
                onClick={() => handleKeypadDigit('0')}
                className="tabular-nums-data flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-base font-medium text-white transition hover:bg-white/[0.12] active:scale-95 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                0
              </button>
              <button
                type="button"
                disabled={isManualBlocked}
                onClick={() => {
                  setManualAttempt((prev) => prev.slice(0, -1))
                  setManualError(null)
                }}
                aria-label={t.deleteDigitAria}
                className="flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl text-[#94A3B8] transition hover:bg-white/[0.06] hover:text-white active:scale-95 disabled:opacity-40"
              >
                <Delete className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                disabled={isManualBlocked}
                maxLength={pin.length}
                value={manualAttempt}
                onChange={(e) => handleManualInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    verifyManualPin(manualAttempt)
                  }
                }}
                placeholder={t.manualInputPlaceholder(pin.length)}
                aria-label={t.manualInputAria}
                className="font-mono-data min-h-[38px] w-36 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs text-white placeholder:font-sans placeholder:text-[#94A3B8] focus:border-white/40 focus:outline-none disabled:opacity-40"
              />
              <button
                type="button"
                disabled={runnerActive}
                onClick={onEditVault}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#94A3B8] transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.resetToSetup}
              </button>
            </div>
          </div>
        )}
      </section>
    )
  }

  // Setup & Unlocked states adopt the crisp Image 1 & 3 Bento White surface
  return (
    <section
      aria-labelledby="vault-heading"
      className="flex flex-col rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_28px_-10px_rgba(0,0,0,0.06)] transition-colors sm:p-6 dark:border-white/[0.09] dark:bg-[#141720] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_18px_40px_-12px_rgba(0,0,0,0.55)]"
    >
      {/* Header */}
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
              <KeyRound className="h-4 w-4" strokeWidth={2} />
            )}
          </div>
          <div>
            <h2
              id="vault-heading"
              className="text-[17px] font-semibold tracking-[-0.015em] text-[#141416] dark:text-[#F5F5F7]"
            >
              {t.title}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {t.subtitle}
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
          {isUnlocked ? t.statusUnlocked : t.statusSetup}
        </span>
      </div>

      {/* Setup Form */}
      {vaultStatus === 'setup' && (
        <form onSubmit={handleLockSubmit} className="mt-5 flex flex-1 flex-col gap-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="vault-pin-input"
                className="text-sm font-medium text-[#141416] dark:text-[#F5F5F7]"
              >
                {t.setPinLabel}
              </label>
              <button
                type="button"
                onClick={handleGenerateRandomPin}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F3F5] px-2.5 py-1 text-xs font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:bg-white/[0.08] dark:text-[#F5F5F7] dark:hover:bg-white/[0.14]"
              >
                <Shuffle className="h-3 w-3" />
                {t.randomize}
              </button>
            </div>

            <div className="relative">
              <input
                id="vault-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={pin}
                onChange={(e) => handlePinInput(e.target.value)}
                placeholder={t.pinPlaceholder}
                className="font-mono-data w-full rounded-2xl border border-black/[0.08] bg-[#F5F6F8] px-4 py-3 pr-11 text-xl font-semibold tracking-[0.28em] text-[#141416] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#86868B] focus:border-[#141416] focus:bg-white focus:outline-none focus:ring-4 focus:ring-black/[0.06] dark:border-white/12 dark:bg-white/[0.05] dark:text-[#F5F5F7] dark:placeholder:text-[#6E6E73] dark:focus:border-white/50 dark:focus:bg-[#1A1E29]"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? t.hidePinAria : t.showPinAria}
                className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#6E6E73] transition hover:bg-black/5 hover:text-[#141416] dark:text-[#98989D] dark:hover:bg-white/10 dark:hover:text-white"
              >
                {showPin ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Real-time Strength Pill + Search Space */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              {pin.length >= 2 ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${
                    pinStrength.level === 'weak'
                      ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      : pinStrength.level === 'predictable'
                        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-600/12 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {t.strengthLevels[pinStrength.level]} ·{' '}
                  {t.strengthReasons[pinStrength.reason]}
                </span>
              ) : (
                <span className="text-[#6E6E73] dark:text-[#98989D]">
                  {t.digitsProgress(pin.length)}
                </span>
              )}

              {pin.length >= 2 && (
                <span className="tabular-nums-data text-[#6E6E73] dark:text-[#98989D]">
                  {t.combinationsCount(
                    pin.length,
                    Math.pow(10, pin.length).toLocaleString()
                  )}
                </span>
              )}
            </div>

            {setupError && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
                {setupError}
              </p>
            )}
          </div>

          {/* Smartphone Security Policy Switches */}
          <div className="divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-[#F5F6F8] dark:divide-white/[0.07] dark:border-white/[0.08] dark:bg-white/[0.04]">
            <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-[#141416] dark:text-[#F5F5F7]">
                  {t.phoneProtectionLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  {t.phoneProtectionHint}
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
                    {t.autoWipeLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                    {t.autoWipeHint}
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
              htmlFor="vault-secret-note"
              className="mb-1.5 block text-sm font-medium text-[#141416] dark:text-[#F5F5F7]"
            >
              {t.secretNoteLabel}
            </label>
            <textarea
              ref={noteRef}
              id="vault-secret-note"
              rows={3}
              value={secretNote}
              onChange={(e) => onSecretNoteChange(e.target.value)}
              placeholder={t.secretNotePlaceholder}
              className="min-h-[88px] w-full resize-none overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F5F6F8] px-3.5 py-2.5 text-sm leading-relaxed text-[#141416] placeholder:text-[#86868B] focus:border-[#141416] focus:bg-white focus:outline-none focus:ring-4 focus:ring-black/[0.06] dark:border-white/12 dark:bg-white/[0.05] dark:text-[#F5F5F7] dark:placeholder:text-[#6E6E73] dark:focus:border-white/50 dark:focus:bg-[#1A1E29]"
            />
          </div>

          <div className="mt-auto pt-1">
            <button
              type="submit"
              disabled={pin.length < 2}
              className="inline-flex min-h-[46px] w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-[#141416] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#27272A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-[#141416] dark:hover:bg-white/90"
            >
              <Lock className="h-4 w-4" />
              {t.lockVault}
            </button>
          </div>
        </form>
      )}

      {/* Unlocked State */}
      {isUnlocked && (
        <div className="animate-unlock mt-5 flex flex-1 flex-col gap-4">
          <div className="rounded-2xl border border-emerald-600/20 bg-emerald-500/10 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="text-sm font-semibold">
                  {unlockedBy === 'runner'
                    ? t.unlockedByRunner
                    : t.unlockedManually}
                </span>
              </div>
              <span className="font-mono-data rounded-full bg-emerald-600/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                {pin}
              </span>
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-black/[0.06] bg-[#F5F6F8] p-4 dark:border-white/10 dark:bg-white/[0.05]">
            <p className="mb-1.5 text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
              {t.revealedNoteLabel}
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#141416] dark:text-[#F5F5F7]">
              {secretNote.trim() || t.emptyNoteFallback}
            </p>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onEditVault}
              className="min-h-[44px] rounded-full border border-black/10 bg-[#F5F6F8] px-4 py-2.5 text-sm font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:border-white/12 dark:bg-white/8 dark:text-[#F5F5F7] dark:hover:bg-white/12"
            >
              {t.editPinAndNote}
            </button>
            <button
              type="button"
              onClick={() => {
                setManualAttempt('')
                setManualError(null)
                setManualFailures(0)
                setLockoutRemainingSec(0)
                onLockVault()
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#141416] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#27272A] dark:bg-white dark:text-[#141416] dark:hover:bg-white/90"
            >
              <Lock className="h-4 w-4" />
              {t.lockAgain}
            </button>
          </div>
        </div>
      )}
    </section>
  )
})
