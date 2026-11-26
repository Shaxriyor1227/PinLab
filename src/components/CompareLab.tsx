import { memo, useState } from 'react'
import {
  Download,
  FileJson,
  FileText,
  Image as ImageIcon,
  Play,
  Trash2,
} from 'lucide-react'
import type { Language, Translations } from '../i18n/translations'
import type {
  AttackStrategy,
  AuditRecord,
  PatternWorkerOutboundMessage,
  WorkerOutboundMessage,
} from '../types/pinlab'
import {
  buildAuditMarkdownReport,
  downloadComparisonPngCard,
  downloadTextFile,
} from '../utils/exportAudit'
import {
  formatPatternHuman,
  generateRandomPattern,
  getPatternKeyspace,
} from '../utils/patternSecurity'
import { formatClockCompact } from '../utils/pinSecurity'

interface CompareLabProps {
  lang: Language
  t: Translations['compare']
  tRunner: Translations['runner']
  timeUnits: Translations['timeUnits']
  auditHistory: AuditRecord[]
  onClearHistory: () => void
}

interface VariantConfig {
  mode: 'pin' | 'pattern'
  pin: string
  patternDots: 4 | 5 | 6 | 7
  pattern: number[]
}

interface BenchmarkSideResult {
  label: string
  keyspace: number
  attempts: number
  elapsedMs: number
  enclaveSeconds: number
}

interface BenchmarkOutput {
  a: BenchmarkSideResult
  b: BenchmarkSideResult
}

function runPinWorkerOnce(
  pin: string,
  strategy: AttackStrategy
): Promise<BenchmarkSideResult> {
  return new Promise((resolve) => {
    const worker = new Worker(
      new URL('../workers/combinatorics.worker.ts', import.meta.url),
      { type: 'module' }
    )
    const length = pin.length
    const keyspace = Math.pow(10, length)
    worker.onmessage = (e: MessageEvent<WorkerOutboundMessage>) => {
      if (e.data.type === 'matched' || e.data.type === 'exhausted') {
        const attempts = e.data.attempts
        const elapsedMs = e.data.elapsedMs
        worker.terminate()
        resolve({
          label: `PIN ${pin}`,
          keyspace,
          attempts,
          elapsedMs,
          enclaveSeconds: attempts * 0.08,
        })
      }
    }
    worker.postMessage({
      type: 'start',
      length,
      targetPin: pin,
      speedMode: 'max',
      strategy,
      phoneProtection: false,
      autoWipe: false,
    })
  })
}

function runPatternWorkerOnce(
  pattern: number[],
  strategy: AttackStrategy
): Promise<BenchmarkSideResult> {
  return new Promise((resolve) => {
    const worker = new Worker(
      new URL('../workers/pattern.worker.ts', import.meta.url),
      { type: 'module' }
    )
    const len = Math.max(4, Math.min(9, pattern.length)) as 4 | 5 | 6 | 7 | 8 | 9
    const keyspace = getPatternKeyspace(len)
    worker.onmessage = (e: MessageEvent<PatternWorkerOutboundMessage>) => {
      if (e.data.type === 'matched' || e.data.type === 'exhausted') {
        const attempts = e.data.attempts
        const elapsedMs = e.data.elapsedMs
        worker.terminate()
        resolve({
          label: `Pattern ${formatPatternHuman(pattern)}`,
          keyspace,
          attempts,
          elapsedMs,
          enclaveSeconds: attempts * 0.08,
        })
      }
    }
    worker.postMessage({
      type: 'start',
      lengthTarget: len,
      targetPattern: pattern,
      speedMode: 'max',
      strategy,
      phoneProtection: false,
      autoWipe: false,
    })
  })
}

export const CompareLab = memo(function CompareLab({
  lang,
  t,
  tRunner,
  timeUnits,
  auditHistory,
  onClearHistory,
}: CompareLabProps) {
  const [strategy, setStrategy] = useState<AttackStrategy>('dictionary')
  const [variantA, setVariantA] = useState<VariantConfig>({
    mode: 'pin',
    pin: '1999',
    patternDots: 4,
    pattern: [0, 3, 6, 7, 8],
  })
  const [variantB, setVariantB] = useState<VariantConfig>({
    mode: 'pin',
    pin: '849201',
    patternDots: 6,
    pattern: generateRandomPattern(6),
  })
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<BenchmarkOutput | null>(null)

  const handleRunBenchmark = async () => {
    if (running) return
    if (variantA.mode === 'pin' && variantA.pin.length < 2) return
    if (variantB.mode === 'pin' && variantB.pin.length < 2) return

    setRunning(true)
    try {
      const [resA, resB] = await Promise.all([
        variantA.mode === 'pin'
          ? runPinWorkerOnce(variantA.pin, strategy)
          : runPatternWorkerOnce(variantA.pattern, strategy),
        variantB.mode === 'pin'
          ? runPinWorkerOnce(variantB.pin, strategy)
          : runPatternWorkerOnce(variantB.pattern, strategy),
      ])
      setResult({ a: resA, b: resB })
    } finally {
      setRunning(false)
    }
  }

  const ratioSummary = (() => {
    if (!result) return null
    const maxA = result.a.attempts
    const maxB = result.b.attempts
    if (maxA === maxB) return t.equalBadge
    if (maxB > maxA) {
      const mult = Math.max(1, Math.round(maxB / Math.max(1, maxA)))
      return t.strongerBadge(mult.toLocaleString(), t.variantB)
    }
    const mult = Math.max(1, Math.round(maxA / Math.max(1, maxB)))
    return t.strongerBadge(mult.toLocaleString(), t.variantA)
  })()

  const renderVariantEditor = (
    label: string,
    cfg: VariantConfig,
    setCfg: (next: VariantConfig) => void,
    darkTheme: boolean
  ) => (
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-4 ${
        darkTheme
          ? 'border-white/10 bg-[#141519] text-white dark:bg-[#0E1320]'
          : 'border-black/[0.06] bg-[#F5F6F8] text-[#141416] dark:border-white/10 dark:bg-white/[0.05] dark:text-[#F5F5F7]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
          {label}
        </span>
        <div
          className={`inline-flex rounded-full p-0.5 ${
            darkTheme
              ? 'bg-white/10'
              : 'bg-black/[0.06] dark:bg-white/10'
          }`}
        >
          {(['pin', 'pattern'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setCfg({ ...cfg, mode: m })}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                cfg.mode === m
                  ? darkTheme
                    ? 'bg-white text-[#141416]'
                    : 'bg-[#141416] text-white dark:bg-white dark:text-[#141416]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {m === 'pin' ? t.typePin : t.typePattern}
            </button>
          ))}
        </div>
      </div>

      {cfg.mode === 'pin' ? (
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={cfg.pin}
          onChange={(e) =>
            setCfg({
              ...cfg,
              pin: e.target.value.replace(/\D/g, '').slice(0, 6),
            })
          }
          placeholder={t.pinPlaceholder}
          className={`font-mono-data rounded-xl border px-3.5 py-2.5 text-lg font-semibold tracking-[0.22em] focus:outline-none ${
            darkTheme
              ? 'border-white/15 bg-white/[0.06] text-white focus:border-white/50'
              : 'border-black/10 bg-white text-[#141416] focus:border-[#141416] dark:border-white/12 dark:bg-[#141720] dark:text-white'
          }`}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {([4, 5, 6, 7] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() =>
                  setCfg({
                    ...cfg,
                    patternDots: d,
                    pattern: generateRandomPattern(d),
                  })
                }
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  cfg.patternDots === d
                    ? darkTheme
                      ? 'bg-white text-[#141416]'
                      : 'bg-[#141416] text-white dark:bg-white dark:text-[#141416]'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <span className="font-mono-data text-xs font-semibold opacity-85">
            {formatPatternHuman(cfg.pattern)}
          </span>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Side-by-Side Benchmark Card */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_28px_-10px_rgba(0,0,0,0.06)] sm:p-6 dark:border-white/[0.09] dark:bg-[#141720]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#141416] dark:text-[#F5F5F7]">
              {t.title}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {t.subtitle}
            </p>
          </div>

          <div className="inline-flex rounded-full border border-black/[0.08] bg-[#F5F6F8] p-0.5 dark:border-white/10 dark:bg-white/[0.06]">
            {(
              [
                { id: 'sequential', label: tRunner.strategySequential },
                { id: 'dictionary', label: tRunner.strategyDictionary },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStrategy(opt.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  strategy === opt.id
                    ? 'bg-[#141416] text-white dark:bg-white dark:text-[#141416]'
                    : 'text-[#6E6E73] hover:text-[#141416] dark:text-[#98989D] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {renderVariantEditor(t.variantA, variantA, setVariantA, false)}
          {renderVariantEditor(t.variantB, variantB, setVariantB, true)}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={
              running ||
              (variantA.mode === 'pin' && variantA.pin.length < 2) ||
              (variantB.mode === 'pin' && variantB.pin.length < 2)
            }
            onClick={handleRunBenchmark}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#141416] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#27272A] disabled:opacity-40 dark:bg-white dark:text-[#141416] dark:hover:bg-white/90"
          >
            <Play className="h-4 w-4 fill-current" />
            {running ? t.running : t.runBenchmark}
          </button>

          {result && (
            <div className="flex flex-wrap items-center gap-2">
              {ratioSummary && (
                <span className="rounded-full bg-emerald-600/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                  {ratioSummary}
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  downloadComparisonPngCard({
                    title: 'PinLab Security Benchmark',
                    subtitle: `${t.strategyLabel}: ${strategy === 'dictionary' ? tRunner.strategyDictionary : tRunner.strategySequential}`,
                    labelA: result.a.label,
                    labelB: result.b.label,
                    keyspaceA: result.a.keyspace,
                    keyspaceB: result.b.keyspace,
                    attemptsA: result.a.attempts,
                    attemptsB: result.b.attempts,
                    enclaveA: formatClockCompact(result.a.enclaveSeconds, timeUnits),
                    enclaveB: formatClockCompact(result.b.enclaveSeconds, timeUnits),
                    ratioText: ratioSummary ?? '',
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/10 bg-[#F5F6F8] px-3.5 py-1.5 text-xs font-medium text-[#141416] transition hover:bg-[#E5E7EB] dark:border-white/12 dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/15"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {t.exportPng}
              </button>
            </div>
          )}
        </div>

        {/* Comparison Results */}
        {result && (
          <div className="animate-unlock mt-5 grid gap-4 md:grid-cols-2">
            {[
              { tag: t.variantA, item: result.a, dark: false },
              { tag: t.variantB, item: result.b, dark: true },
            ].map(({ tag, item, dark }) => {
              const maxAttempts = Math.max(
                1,
                result.a.attempts,
                result.b.attempts
              )
              const barScale = Math.max(
                0.06,
                Math.log10(Math.max(10, item.attempts)) /
                  Math.log10(Math.max(10, maxAttempts))
              )
              return (
                <div
                  key={tag}
                  className={`rounded-2xl border p-4 ${
                    dark
                      ? 'border-white/10 bg-[#141519] text-white dark:bg-[#0E1320]'
                      : 'border-black/[0.06] bg-[#F5F6F8] text-[#141416] dark:border-white/10 dark:bg-white/[0.04] dark:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold opacity-70">{tag}</span>
                    <span className="font-mono-data text-sm font-bold">
                      {item.label}
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                        dark ? 'bg-emerald-400' : 'bg-[#141416] dark:bg-white'
                      }`}
                      style={{ transform: `scaleX(${barScale})` }}
                    />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <p className="opacity-65">{t.keyspaceLabel}</p>
                      <p className="font-mono-data mt-0.5 font-semibold">
                        {item.keyspace.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="opacity-65">{t.attemptsLabel}</p>
                      <p className="font-mono-data mt-0.5 font-semibold">
                        {item.attempts.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="opacity-65">{t.realTimeLabel}</p>
                      <p className="font-mono-data mt-0.5 font-semibold">
                        {item.elapsedMs.toFixed(1)} ms
                      </p>
                    </div>
                    <div>
                      <p className="opacity-65">{t.enclaveLabel}</p>
                      <p className="font-mono-data mt-0.5 font-semibold">
                        ~{formatClockCompact(item.enclaveSeconds, timeUnits)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Session Audit Log & Export */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_28px_-10px_rgba(0,0,0,0.06)] sm:p-6 dark:border-white/[0.09] dark:bg-[#141720]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-[#6E6E73] dark:text-[#98989D]" />
            <h2 className="text-base font-semibold tracking-[-0.015em] text-[#141416] dark:text-[#F5F5F7]">
              {t.auditTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={auditHistory.length === 0}
              onClick={() =>
                downloadTextFile(
                  `pinlab-audit-${Date.now()}.json`,
                  JSON.stringify(auditHistory, null, 2),
                  'application/json'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F5F6F8] px-3 py-1.5 text-xs font-medium text-[#141416] transition hover:bg-[#E5E7EB] disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.07] dark:text-white"
            >
              <FileJson className="h-3.5 w-3.5" />
              {t.exportJson}
            </button>
            <button
              type="button"
              disabled={auditHistory.length === 0}
              onClick={() =>
                downloadTextFile(
                  `pinlab-audit-${Date.now()}.md`,
                  buildAuditMarkdownReport(auditHistory, lang),
                  'text/markdown'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F5F6F8] px-3 py-1.5 text-xs font-medium text-[#141416] transition hover:bg-[#E5E7EB] disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.07] dark:text-white"
            >
              <FileText className="h-3.5 w-3.5" />
              {t.exportMd}
            </button>
            <button
              type="button"
              disabled={auditHistory.length === 0}
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-40 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.clearHistory}
            </button>
          </div>
        </div>

        {auditHistory.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#6E6E73] dark:text-[#98989D]">
            {t.auditEmpty}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] text-[#6E6E73] dark:border-white/[0.08] dark:text-[#98989D]">
                  <th className="pb-2 font-medium">{t.colTime}</th>
                  <th className="pb-2 font-medium">{t.colTarget}</th>
                  <th className="pb-2 font-medium">{t.colSpace}</th>
                  <th className="pb-2 font-medium">{t.colOutcome}</th>
                  <th className="pb-2 text-right font-medium">{t.colAttempts}</th>
                  <th className="pb-2 text-right font-medium">{t.colDuration}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                {auditHistory.map((row) => (
                  <tr key={row.id}>
                    <td className="font-mono-data py-2.5 text-[#6E6E73] dark:text-[#98989D]">
                      {row.timestamp}
                    </td>
                    <td className="font-mono-data py-2.5 font-semibold">
                      {row.targetLabel}
                    </td>
                    <td className="font-mono-data py-2.5">
                      {row.keyspace.toLocaleString()}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          row.outcome === 'matched'
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : row.outcome === 'wiped'
                              ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                              : 'bg-black/[0.05] text-[#515154] dark:bg-white/10 dark:text-[#CBD5E1]'
                        }`}
                      >
                        {row.outcome}
                      </span>
                    </td>
                    <td className="font-mono-data py-2.5 text-right">
                      {row.attempts.toLocaleString()}
                    </td>
                    <td className="font-mono-data py-2.5 text-right">
                      {row.elapsedMs.toFixed(1)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
})
