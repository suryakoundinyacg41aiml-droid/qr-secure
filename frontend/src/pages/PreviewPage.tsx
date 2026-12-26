import { Link, Navigate } from 'react-router-dom'
import { AlertTriangle, Info } from 'lucide-react'
import { useScan } from '../state/ScanContext'

export default function PreviewPage() {
  const { content, reset } = useScan()
  if (!content) return <Navigate to="/scan" replace />
  if (content.type === 'url') return <Navigate to="/result" replace />

  const danger = content.type === 'dangerous_uri'
  const payment = content.type === 'payment'
  const Icon = danger || payment ? AlertTriangle : Info
  const message = danger
    ? 'Blocked. This code can run code or open other apps, so do not use it.'
    : payment
      ? 'This is a payment request. You never need to enter a UPI PIN to receive money. Check the name and amount before paying.'
      : 'This is not a website link. Nothing has been opened or performed.'

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-6">
      <h1 className="text-2xl font-bold">{content.label}</h1>

      <div role="alert" className={`flex gap-3 rounded-2xl border p-4 text-sm ${
        danger ? 'border-red-500/40 bg-red-500/10 text-red-100'
          : payment ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
          : 'border-slate-700 bg-slate-900'}`}>
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p>{message}</p>
      </div>

      <div className="rounded-2xl bg-slate-900 p-4">
        {Object.entries(content.fields).map(([name, value]) => (
          <p key={name} className="mb-2">
            <span className="block text-xs text-slate-400">{name}</span>
            <span className="break-all font-semibold">{value}</span>
          </p>
        ))}
        {content.type !== 'wifi' && <p className="break-all text-sm text-slate-400">{content.raw}</p>}
      </div>

      <Link to="/scan" onClick={reset} className="block rounded-full bg-emerald-500 px-5 py-3 text-center font-semibold text-slate-950">
        Scan another
      </Link>
    </main>
  )
}