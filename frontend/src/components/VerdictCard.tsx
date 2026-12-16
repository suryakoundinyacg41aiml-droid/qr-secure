import { AlertTriangle, CheckCircle2, XOctagon } from 'lucide-react'
import type { AnalysisReport, Classification } from '../api/types'

const THEME: Record<Classification, { title: string; Icon: typeof CheckCircle2; box: string; text: string; bar: string }> = {
  low_risk: { title: 'Low risk', Icon: CheckCircle2, box: 'border-emerald-500/50 bg-emerald-500/10', text: 'text-emerald-300', bar: 'bg-emerald-400' },
  suspicious: { title: 'Suspicious / unverified', Icon: AlertTriangle, box: 'border-amber-500/50 bg-amber-500/10', text: 'text-amber-300', bar: 'bg-amber-400' },
  malicious: { title: 'Dangerous – blocked', Icon: XOctagon, box: 'border-red-500/50 bg-red-500/10', text: 'text-red-300', bar: 'bg-red-500' },
}

export default function VerdictCard({ report }: { report: AnalysisReport }) {
  const t = THEME[report.classification]
  return (
    <section aria-labelledby="verdict-title" className={`rounded-2xl border p-6 ${t.box}`}>
      <div className="flex items-center gap-3">
        <t.Icon className={`h-9 w-9 ${t.text}`} aria-hidden="true" />
        <h1 id="verdict-title" className={`text-2xl font-bold ${t.text}`}>{t.title}</h1>
      </div>
      <p className="mt-3 text-slate-200">{report.summary}</p>

      <div className="mt-5">
        <div className="flex justify-between text-xs text-slate-300">
          <span>Risk score</span>
          <span>{report.score} / 100</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={report.score} aria-valuemin={0} aria-valuemax={100} aria-label="Risk score">
          <div className={`h-full ${t.bar}`} style={{ width: `${Math.max(report.score, 3)}%` }} />
        </div>
        <details className="mt-2 text-xs text-slate-300">
          <summary className="cursor-pointer">How is this calculated?</summary>
          <p className="mt-1">
            Each warning or failed check adds points (for example a look-alike brand name or an IP-address link).
            The total is capped at 100. A known threat from intelligence feeds always overrides the score.
            A low score reduces risk but never proves a site is safe.
          </p>
        </details>
      </div>
    </section>
  )
}