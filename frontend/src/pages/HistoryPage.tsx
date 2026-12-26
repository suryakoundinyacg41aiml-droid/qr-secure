import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Loader2, XOctagon } from 'lucide-react'
import { clearHistory, getHistoryDetail, listHistory } from '../api/client'
import type { Classification, HistoryDetail, HistoryItem } from '../api/types'
import CheckList from '../components/CheckList'
import { getSaveHistoryPref, setSaveHistoryPref } from '../lib/device'

const KIND: Record<Classification, { label: string; Icon: typeof CheckCircle2; color: string }> = {
  low_risk: { label: 'No threats found', Icon: CheckCircle2, color: 'text-emerald-500' },
  suspicious: { label: 'Be careful', Icon: AlertTriangle, color: 'text-amber-400' },
  malicious: { label: 'Unsafe – blocked', Icon: XOctagon, color: 'text-red-500' },
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function Row({ item }: { item: HistoryItem }) {
  const [detail, setDetail] = useState<HistoryDetail | null>(null)
  const [error, setError] = useState('')
  const k = KIND[item.classification]

  async function load() {
    if (detail) return
    setError('')
    try {
      setDetail(await getHistoryDetail(item.scan_id))
    } catch (e) {
      setError(message(e))
    }
  }

  return (
    <li>
      <details onToggle={(e) => { if (e.currentTarget.open) void load() }} className="rounded-2xl bg-slate-900 p-4">
        <summary className="flex cursor-pointer list-none items-center gap-3">
          <k.Icon className={`h-8 w-8 shrink-0 ${k.color}`} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{item.domain}</span>
            <span className="block text-xs text-slate-400">{k.label}, {new Date(item.created_at).toLocaleString()}</span>
          </span>
        </summary>
        <div className="mt-4 space-y-3 text-sm">
          <p className="break-all text-slate-400">{item.url}</p>
          <p>{item.reason}</p>
          <p className="text-slate-400">Risk score: {item.score} out of 100</p>
          {error && <p role="alert" className="text-red-400">{error}</p>}
          {detail && <CheckList checks={detail.checks} />}
        </div>
      </details>
    </li>
  )
}

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [save, setSave] = useState(getSaveHistoryPref)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    listHistory(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setItems(data) })
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(message(e)) })
    return () => controller.abort()
  }, [attempt])

  async function clear() {
    try {
      await clearHistory()
      setItems([])
      setConfirming(false)
    } catch (e) {
      setError(message(e))
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-2xl font-bold">History</h1>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4" checked={save}
          onChange={(e) => { setSave(e.target.checked); setSaveHistoryPref(e.target.checked) }} />
        Save new scans for 30 days
      </label>

      {error && (
        <div role="alert" className="mt-4 text-sm text-red-400">
          {error}{' '}
          <button type="button" className="font-semibold underline" onClick={() => { setError(''); setAttempt((a) => a + 1) }}>Try again</button>
        </div>
      )}
      {!items && !error && <Loader2 className="mx-auto mt-10 h-8 w-8 animate-spin text-emerald-500" aria-label="Loading" />}

      {items?.length === 0 && (
        <div className="mt-10 text-center">
          <p className="text-slate-400">No scans saved yet.</p>
          <Link to="/scan" className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950">Scan a QR code</Link>
        </div>
      )}

      {items && items.length > 0 && (
        <>
          <ul className="mt-5 space-y-3">{items.map((it) => <Row key={it.scan_id} item={it} />)}</ul>
          <div className="mt-6 flex justify-center gap-3 text-sm">
            {confirming ? (
              <>
                <button type="button" onClick={clear} className="rounded-full bg-red-500 px-4 py-2 font-semibold text-white">Delete all {items.length}</button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-slate-700 px-4 py-2">Cancel</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="rounded-full border border-slate-700 px-4 py-2">Clear history</button>
            )}
          </div>
        </>
      )}
    </main>
  )
}