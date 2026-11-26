import { memo } from 'react'
import type { Translations } from '../i18n/translations'
import { formatClockCompact } from '../utils/pinSecurity'

interface CombinatoricsCardProps {
  t: Translations['combinatorics']
  timeUnits: Translations['timeUnits']
  length: number
}

export const CombinatoricsCard = memo(function CombinatoricsCard({
  t,
  timeUnits,
  length,
}: CombinatoricsCardProps) {
  const safeLength = Math.max(2, Math.min(6, length))
  const baseNumericTotal = Math.pow(10, safeLength)
  const maxLog = Math.log10(Math.pow(94, safeLength))

  const tiers = [
    {
      label: t.tierNumeric,
      charset: t.tierNumericCharset,
      base: 10,
      highlight: false,
    },
    {
      label: t.tierLowercase,
      charset: t.tierLowercaseCharset,
      base: 36,
      highlight: false,
    },
    {
      label: t.tierAlphanumeric,
      charset: t.tierAlphanumericCharset,
      base: 62,
      highlight: false,
    },
    {
      label: t.tierSymbols,
      charset: t.tierSymbolsCharset,
      base: 94,
      highlight: true,
    },
  ]

  const formatLargeCount = (value: number): string => {
    if (value >= 1e12) {
      return `${(value / 1e12).toFixed(1)} ${t.trillion}`
    }
    if (value >= 1e9) {
      return `${(value / 1e9).toFixed(1)} ${t.billion}`
    }
    if (value >= 1e6) {
      return `${(value / 1e6).toFixed(1)}M`
    }
    return value.toLocaleString()
  }

  return (
    <section
      aria-labelledby="combinatorics-heading"
      className="rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_28px_-10px_rgba(0,0,0,0.06)] transition-colors sm:p-6 dark:border-white/[0.09] dark:bg-[#141720] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_18px_40px_-12px_rgba(0,0,0,0.55)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="combinatorics-heading"
            className="text-base font-semibold tracking-[-0.015em] text-[#141416] dark:text-[#F5F5F7]"
          >
            {t.title}
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
            {t.descPrefix}
            <span className="font-mono-data font-semibold text-[#141416] dark:text-[#F5F5F7]">
              N
            </span>
            {t.descMiddle}
            <span className="font-mono-data font-semibold text-[#141416] dark:text-[#F5F5F7]">
              L
            </span>
            {t.descCurrentLength}
            <span className="font-mono-data font-semibold text-[#141416] dark:text-[#F5F5F7]">
              L = {safeLength}
            </span>
            {t.descSuffix}
          </p>
        </div>

        <span className="font-mono-data rounded-full bg-[#141416] px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-[#141416]">
          {t.formulaPrefix} = N^{safeLength}
        </span>
      </div>

      {/* Image 1 & 3 inspired Monochrome Bento Metrics + Vertical Bar Graph */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[220px_1fr] lg:items-end">
        {/* Compact Vertical Monochrome Bar Chart (Jobgio Statistics style) */}
        <div className="flex h-36 items-end justify-around gap-3 rounded-2xl border border-black/[0.06] bg-[#F5F6F8] px-4 pb-3 pt-8 dark:border-white/[0.08] dark:bg-white/[0.04]">
          {tiers.map((tier) => {
            const total = Math.pow(tier.base, safeLength)
            const ratio = Math.max(0.16, Math.log10(total) / maxLog)
            return (
              <div
                key={tier.base}
                className="relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                {tier.highlight && (
                  <span className="font-mono-data -top-6 absolute whitespace-nowrap rounded-full bg-[#141416] px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs dark:bg-white dark:text-[#141416]">
                    {formatLargeCount(total)}
                  </span>
                )}
                <div className="flex h-full w-full items-end justify-center">
                  <div
                    className={`w-3.5 origin-bottom rounded-full transition-transform duration-300 ${
                      tier.highlight
                        ? 'bg-[#141416] dark:bg-white'
                        : 'bg-[#CBD5E1] dark:bg-white/25'
                    }`}
                    style={{ height: `${Math.round(ratio * 100)}%` }}
                  />
                </div>
                <span className="font-mono-data text-[10px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                  {tier.base}
                </span>
              </div>
            )
          })}
        </div>

        {/* 4 Clean Bento Tier Cards */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tiers.map((tier) => {
            const total = Math.pow(tier.base, safeLength)
            const multiplier = Math.round(total / baseNumericTotal)
            const enclaveSeconds = total * 0.08

            return (
              <div
                key={tier.base}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                  tier.highlight
                    ? 'border-[#141416]/15 bg-[#141416] text-white dark:border-white/20 dark:bg-white dark:text-[#141416]'
                    : 'border-black/[0.06] bg-[#F5F6F8] text-[#141416] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#F5F5F7]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{tier.label}</span>
                    <span
                      className={`font-mono-data text-[11px] ${
                        tier.highlight
                          ? 'text-white/70 dark:text-[#515154]'
                          : 'text-[#6E6E73] dark:text-[#98989D]'
                      }`}
                    >
                      N={tier.base}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      tier.highlight
                        ? 'text-white/70 dark:text-[#515154]'
                        : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    {tier.charset}
                  </p>
                </div>

                <div className="mt-3">
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="tabular-nums-data text-sm font-bold">
                      {formatLargeCount(total)}
                    </span>
                    <span
                      className={`font-mono-data text-[11px] font-medium ${
                        tier.highlight
                          ? 'text-white/75 dark:text-[#515154]'
                          : 'text-[#6E6E73] dark:text-[#98989D]'
                      }`}
                    >
                      {multiplier === 1 ? '1×' : `${multiplier.toLocaleString()}×`}
                    </span>
                  </div>
                  <p
                    className={`mt-2 flex items-center justify-between border-t pt-2 text-[11px] ${
                      tier.highlight
                        ? 'border-white/15 text-white/75 dark:border-black/10 dark:text-[#515154]'
                        : 'border-black/[0.06] text-[#6E6E73] dark:border-white/[0.08] dark:text-[#98989D]'
                    }`}
                  >
                    <span>{t.enclaveEstimateLabel}</span>
                    <span className="font-mono-data font-semibold">
                      ~{formatClockCompact(enclaveSeconds, timeUnits)}
                    </span>
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
})
