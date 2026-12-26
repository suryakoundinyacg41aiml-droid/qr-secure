import { useBackendStatus } from '../hooks/useBackendStatus'

const STYLES = {
  checking: { dot: 'bg-amber-400 animate-pulse', label: 'Checking backend…' },
  online: { dot: 'bg-emerald-400', label: 'Backend connected' },
  offline: { dot: 'bg-red-500', label: 'Backend offline' },
} as const

export default function StatusBadge() {
  const status = useBackendStatus()
  const s = STYLES[status]
  if (status === 'online') return null
  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300"
    >
      <span className={`h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  )
}