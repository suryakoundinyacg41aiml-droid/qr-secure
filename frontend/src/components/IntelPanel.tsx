import { ShieldX } from 'lucide-react'
import type { AnalysisReport } from '../api/types'

export default function IntelPanel({ report }: { report: AnalysisReport }) {
  if (report.intel.length === 0) return null
  return (
    <section aria-labelledby="intel-title" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5">
      <h2 id="intel-title" className="flex items-center gap-2 font-semibold text-red-200">
        <ShieldX className="h-5 w-5" aria-hidden="true" /> Threat intelligence findings
      </h2>
      <ul className="mt-3 space-y-2">
        {report.intel.map((f, i) => (
          <li key={`${f.source}-${i}`} className="text-sm text-slate-100">
            <span className="font-semibold">{f.source}</span> · {f.category}
            <p className="text-slate-300">{f.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}