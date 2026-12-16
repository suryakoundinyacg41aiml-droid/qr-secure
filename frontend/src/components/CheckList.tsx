import { CheckCircle2, HelpCircle, TriangleAlert, XCircle } from 'lucide-react'
import type { CheckResult, CheckStatus } from '../api/types'

const GROUPS: { status: CheckStatus; title: string; Icon: typeof XCircle; color: string }[] = [
  { status: 'fail', title: 'Failed checks', Icon: XCircle, color: 'text-red-400' },
  { status: 'warn', title: 'Warnings', Icon: TriangleAlert, color: 'text-amber-400' },
  { status: 'pass', title: 'Passed checks', Icon: CheckCircle2, color: 'text-emerald-400' },
  { status: 'unavailable', title: 'Unavailable / not checked', Icon: HelpCircle, color: 'text-slate-400' },
]

export default function CheckList({ checks }: { checks: CheckResult[] }) {
  return (
    <div className="space-y-6">
      {GROUPS.map(({ status, title, Icon, color }) => {
        const items = checks.filter((c) => c.status === status)
        if (items.length === 0) return null
        return (
          <section key={status} aria-label={title}>
            <h2 className={`text-sm font-semibold uppercase tracking-wide ${color}`}>{title}</h2>
            <ul className="mt-2 space-y-2">
              {items.map((c) => (
                <li key={c.id} className="flex gap-3 rounded-lg border border-slate-800 bg-slate-900 p-3">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {c.title}
                      {c.points > 0 && <span className="ml-2 text-xs text-slate-400">+{c.points}</span>}
                    </p>
                    <p className="text-sm text-slate-300">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}