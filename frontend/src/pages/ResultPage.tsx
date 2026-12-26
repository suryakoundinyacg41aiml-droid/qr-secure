import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { analyzeUrl } from '../api/client'
import type { AnalysisReport } from '../api/types'
import CheckList from '../components/CheckList'
import IntelPanel from '../components/IntelPanel'
import VerdictCard from '../components/VerdictCard'
import { useScan } from '../state/ScanContext'

const PRIMARY = 'block w-full rounded-full bg-emerald-500 px-5 py-3 text-center font-semibold text-slate-950'
const SECONDARY = 'w-full rounded-full border border-slate-700 bg-slate-900 px-5 py-3 font-semibold disabled:opacity-40'

function Actions({ report, again }: { report: AnalysisReport; again: string }) {
  const [ack, setAck] = useState(false)

  if (!report.allow_proceed) {
    return <Link to="/" className={PRIMARY}>Close and stay protected</Link>
  }

  const needsAck = report.classification !== 'low_risk'
  const open = () => window.open(report.url.normalised, '_blank', 'noopener,noreferrer')

  return (
    <div className="space-y-3">
      {needsAck && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1 h-4 w-4" />
          I understand this link is unverified and may be unsafe.
        </label>
      )}
      <Link to={again} className={PRIMARY}>Scan another</Link>
      <button type="button" onClick={open} disabled={needsAck && !ack} className={SECONDARY}>
        {needsAck ? 'Proceed anyway' : 'Open website'}
      </button>
      <p className="text-center text-xs text-slate-400">Never enter passwords or UPI PINs unless you are sure the site is genuine.</p>
    </div>
  )
}

export default function ResultPage() {
  const { content, source, report, setReport } = useScan()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const again = source === 'upload' ? '/scan?mode=upload' : '/scan'

  useEffect(() => {
    if (!content || content.type !== 'url' || report) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      controller.abort()
      setError('The server took too long to respond.')
    }, 70000)
    analyzeUrl(content.raw, source, controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) setReport(r)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Something went wrong.')
      })
      .finally(() => window.clearTimeout(timer))
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [content, source, report, setReport, attempt])

  if (!content || content.type !== 'url') return <Navigate to="/scan" replace />

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      {!report && !error && (
        <div role="status" className="py-16 text-center">
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-emerald-500" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold">Checking this link…</h1>
          <p className="mt-2 break-all text-sm text-slate-400">{content.raw}</p>
          <p className="mt-4 text-xs text-slate-400">The first check can take up to a minute if the server was idle.</p>
        </div>
      )}

      {!report && error && (
        <div role="alert" className="space-y-3 text-center">
          <h1 className="text-xl font-semibold">Could not check this link</h1>
          <p className="text-sm">{error} The link has not been opened.</p>
          <button type="button" onClick={() => { setError(''); setAttempt((a) => a + 1) }} className={PRIMARY}>Try again</button>
          <Link to={again} className="block text-sm font-semibold">Scan another</Link>
        </div>
      )}

      {report && (
        <div className="space-y-4">
          <VerdictCard report={report} />
          <div className="rounded-2xl bg-slate-900 p-4 text-center">
            <p className="break-all text-lg font-bold">{report.url.registered_domain || report.url.host}</p>
            <p className="mt-1 break-all text-sm text-slate-400">{report.url.normalised}</p>
          </div>
          <Actions report={report} again={again} />
          <details className="rounded-2xl bg-slate-900 p-4">
            <summary className="cursor-pointer font-semibold">Security checks</summary>
            <div className="mt-4 space-y-4">
              <IntelPanel report={report} />
              <CheckList checks={report.checks} />
              <p className="text-xs text-slate-400">{report.disclaimer}</p>
            </div>
          </details>
        </div>
      )}
    </main>
  )
}