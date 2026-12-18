import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { analyzeUrl } from '../api/client'
import type { AnalysisReport } from '../api/types'
import CheckList from '../components/CheckList'
import VerdictCard from '../components/VerdictCard'
import { useScan } from '../state/ScanContext'
import IntelPanel from '../components/IntelPanel'

function ProceedPanel({ report }: { report: AnalysisReport }) {
  const [ack, setAck] = useState(false)

  if (!report.allow_proceed) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4">
        <p className="text-sm text-red-100"><strong>Navigation blocked.</strong> {report.recommendation}</p>
        <p className="mt-2 text-xs text-slate-400">If the server has been idle, the first check can take up to a minute while it wakes up.</p>
        <Link to="/" className="mt-4 block rounded-lg bg-slate-100 px-5 py-3 text-center font-semibold text-slate-950">
          Close and stay protected
        </Link>
      </div>
    )
  }

  const needsAck = report.classification !== 'low_risk'
  const open = () => window.open(report.url.normalised, '_blank', 'noopener,noreferrer')

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-sm text-slate-200">{report.recommendation}</p>
      {needsAck && (
        <label className="mt-3 flex items-start gap-2 text-sm text-slate-200">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1 h-4 w-4" />
          I understand this link is unverified and may be unsafe.
        </label>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Link to="/scan" className="flex-1 rounded-lg bg-emerald-500 px-5 py-3 text-center font-semibold text-slate-950">
          Go back
        </Link>
        <button type="button" onClick={open} disabled={needsAck && !ack}
          className="flex-1 rounded-lg border border-slate-600 px-5 py-3 font-semibold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50">
          {needsAck ? 'Proceed anyway' : 'Open website'}
        </button>
      </div>
    </div>
  )
}

export default function ResultPage() {
  const { content, source, report, setReport } = useScan()
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>(report ? 'done' : 'loading')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!content || content.type !== 'url' || report) return
    let active = true
    const controller = new AbortController()
    analyzeUrl(content.raw, source, controller.signal)
      .then((r) => {
        if (active) {
          setReport(r)
          setStatus('done')
        }
      })
      .catch((e: unknown) => {
        if (!active || (e instanceof DOMException && e.name === 'AbortError')) return
        setError(e instanceof Error ? e.message : 'Something went wrong.')
        setStatus('error')
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [content, source, report, setReport, attempt])

  if (!content || content.type !== 'url') return <Navigate to="/scan" replace />

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      {status === 'loading' && (
        <div role="status" className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-400" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold">Analysing link…</h1>
          <p className="mt-2 break-all font-mono text-xs text-slate-400">{content.raw}</p>
          <p className="mt-3 text-sm text-slate-300">Checking URL structure, domain, HTTPS and threat intelligence.</p>
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6">
          <h1 className="text-xl font-semibold">Analysis failed</h1>
          <p className="mt-2 text-sm text-slate-200">{error}</p>
          <p className="mt-2 text-sm text-slate-300">The link has not been opened and remains unverified.</p>
          <div className="mt-4 flex gap-3">
            <button type="button" onClick={() => { setError(''); setStatus('loading'); setAttempt((a) => a + 1) }}
              className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950">Retry</button>
            <Link to="/scan" className="rounded-lg border border-slate-600 px-4 py-2">Scan another</Link>
          </div>
        </div>
      )}

      {status === 'done' && report && (
        <div className="space-y-6">
          <VerdictCard report={report} />
          <IntelPanel report={report} />
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-sm text-slate-400">Destination</h2>
            <p className="mt-1 break-all font-mono text-sm">{report.url.normalised}</p>
            <p className="mt-2 text-sm text-slate-300">
              Domain: <span className="font-mono">{report.url.registered_domain}</span> · {report.url.is_https ? 'HTTPS' : 'HTTP'}
            </p>
          </section>
          <ProceedPanel report={report} />
          <CheckList checks={report.checks} />
          <p className="text-xs text-slate-400">{report.disclaimer} Analysed in {report.duration_ms} ms.</p>
        </div>
      )}
    </main>
  )
}