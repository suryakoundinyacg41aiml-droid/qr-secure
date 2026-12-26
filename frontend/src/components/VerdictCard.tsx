import { useEffect } from 'react'
import type { AnalysisReport, Classification } from '../api/types'

const THEME: Record<Classification, { title: string; advice: string; bg: string; paths: string[] }> = {
  low_risk: {
    title: 'No threats found',
    advice: 'You can open it if you trust where this QR code came from.',
    bg: 'bg-emerald-500',
    paths: ['M32 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56', 'M20 33l8 8l16-17'],
  },
  suspicious: {
    title: 'Be careful',
    advice: 'This link could not be trusted. It is better not to open it.',
    bg: 'bg-amber-400',
    paths: ['M32 8L60 56H4Z', 'M32 25v14', 'M32 47v1'],
  },
  malicious: {
    title: 'Unsafe – blocked',
    advice: 'Do not open this link. It is listed as a known threat.',
    bg: 'bg-red-500',
    paths: ['M22 4h20l18 18v20L42 60H22L4 42V22Z', 'M22 22l20 20', 'M42 22L22 42'],
  },
}

export default function VerdictCard({ report }: { report: AnalysisReport }) {
  const kind = report.classification
  const t = THEME[kind]

  useEffect(() => {
    if (kind === 'malicious') navigator.vibrate?.([120, 80, 120])
  }, [kind])

  return (
    <section aria-labelledby="verdict-title" className={`vc vc-${kind} overflow-hidden rounded-3xl bg-slate-900 shadow-lg`}>
      <div className={`flex flex-col items-center gap-3 px-6 py-10 text-center text-white ${t.bg}`}>
        <div className="vc-badge relative h-24 w-24">
          <span className="vc-ring" aria-hidden="true" />
          <span className="vc-ring vc-ring-late" aria-hidden="true" />
          <svg viewBox="0 0 64 64" className="relative h-full w-full" fill="none" stroke="currentColor"
            strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {t.paths.map((d, i) => (
              <path key={d} d={d} pathLength={1} className="vc-draw" style={{ animationDelay: `${i * 0.3}s` }} />
            ))}
          </svg>
        </div>
        <h1 id="verdict-title" className="text-3xl font-bold">{t.title}</h1>
      </div>

      <div className="p-6 text-center">
        <p className="text-lg font-semibold">{t.advice}</p>
        <details className="mt-4 text-left text-sm text-slate-300">
          <summary className="cursor-pointer text-center">Why this result?</summary>
          <p className="mt-2">{report.summary}</p>
          <p className="mt-2">
            Risk score: {report.score} out of 100. Warnings and failed checks add points, and a known threat
            always overrides the score. The full list of checks is below.
          </p>
        </details>
      </div>
    </section>
  )
}