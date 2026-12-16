import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertTriangle, ShieldQuestion } from 'lucide-react'
import { previewUrlParts } from '../lib/qr/classify'
import { useScan } from '../state/ScanContext'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-t border-slate-800 py-2 sm:flex-row sm:gap-4">
      <dt className="w-32 shrink-0 text-sm text-slate-400">{label}</dt>
      <dd className="break-all font-mono text-sm text-slate-100">{value}</dd>
    </div>
  )
}

export default function PreviewPage() {
  const { content, reset } = useScan()
  const navigate = useNavigate()
  if (!content) return <Navigate to="/scan" replace />

  const parts = content.type === 'url' ? previewUrlParts(content.raw) : null
  const fields = Object.entries(content.fields)

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-bold">QR code detected</h1>

      <div role="status" className="mt-4 flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100">
        <ShieldQuestion className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p>
          <strong>Not verified yet.</strong> Nothing has been opened. Do not trust this destination until the security check is complete.
        </p>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <p className="text-sm text-slate-400">{content.label}</p>
        <p className="mt-2 break-all font-mono text-slate-100">{content.raw}</p>

        <dl className="mt-4">
          {parts && (
            <>
              <Row label="Protocol" value={parts.protocol} />
              <Row label="Domain" value={parts.host} />
              <Row label="Path" value={parts.path} />
            </>
          )}
          {fields.map(([k, v]) => (
            <Row key={k} label={k} value={v} />
          ))}
        </dl>
      </section>

      {content.type === 'dangerous_uri' && (
        <div role="alert" className="mt-4 flex gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-100">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <p>This QR code contains a link type that can run code or open other apps. QR Secure blocks it and will not open it.</p>
        </div>
      )}
      {content.type !== 'url' && content.type !== 'dangerous_uri' && (
        <p className="mt-4 text-sm text-slate-300">
          This QR code does not contain a website. QR Secure shows the content only and never performs actions such as calling, joining Wi-Fi or paying.
          {content.type === 'payment' && ' Check the payee carefully inside your payment app before approving anything.'}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {content.type === 'url' && (
          <button type="button" onClick={() => navigate('/result')}
            className="flex-1 rounded-lg bg-emerald-500 px-5 py-3 font-semibold text-slate-950 hover:bg-emerald-400">
            Verify link
          </button>
        )}
        <Link to="/scan" onClick={reset}
          className="flex-1 rounded-lg border border-slate-600 px-5 py-3 text-center font-semibold hover:bg-slate-800">
          Scan another
        </Link>
      </div>
    </main>
  )
}