import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Loader2, Trash2 } from 'lucide-react'
import { clearHistory, getHistoryDetail, listHistory } from '../api/client'
import type { Classification, HistoryDetail, HistoryItem } from '../api/types'
import CheckList from '../components/CheckList'
import { getSaveHistoryPref, setSaveHistoryPref } from '../lib/device'

const BADGE: Record<Classification, { label: string; cls: string }> = {
  low_risk: { label: 'Low risk', cls: 'bg-emerald-500/15 text-emerald-300' },
  suspicious: { label: 'Suspicious', cls: 'bg-amber-500/15 text-amber-300' },
  malicious: { label: 'Blocked', cls: 'bg-red-500/15 text-red-300' },
}

const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function HistoryRow({ item }: { item: HistoryItem }) {
  const [open, setOpen] = useState(false)
  const [detail, setDetail] = useState<HistoryDetail | null>(null)
  const [error, setError] = useState('')
  const badge = BADGE[item.classification]

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && !detail) {
      try {
        setDetail(await getHistoryDetail(item.scan_id))
      } catch (e) {
        setError(errText(e))
      }
    }
  }

  return (
    <li className="rounded-xl border border-slate-800 bg-slate-900">
      <button type="button" onClick={toggle} aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-sm">{item.domain}</p>
          <p className="text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
        <span className="w-10 text-right text-xs text-slate-400">{item.score}/100</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-800 p-4">
          <p className="break-all font-mono text-xs text-slate-300">{item.url}</p>
          <p className="text-sm text-slate-200">{item.reason}</p>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          {!detail && !error && <Loader2 className="h-5 w-5 animate-spin text-slate-400" aria-label="Loading" />}
          {detail && <CheckList checks={detail.checks} />}
        </div>
      )}
    </li>
  )
}

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[] | null>(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [save, setSave] = useState(getSaveHistoryPref)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    listHistory(controller.signal)
      .then((data) => active && setItems(data))
      .catch((e: unknown) => {
        if (!active || (e instanceof DOMException && e.name === 'AbortError')) return
        setError(errText(e))
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  async function handleClear() {
    try {
      await clearHistory()
      setItems([])
      setConfirming(false)
    } catch (e) {
      setError(errText(e))
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-bold">Scan history</h1>
      <p className="mt-1 text-sm text-slate-300">
        Stored for 30 days against an anonymous id in this browser. Query strings and credentials are never saved.
      </p>

      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4" checked={save}
          onChange={(e) => { setSave(e.target.checked); setSaveHistoryPref(e.target.checked) }} />
        Save my future scans to history
      </label>

      {error && <p role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}

      {items === null && !error && (
        <div role="status" className="mt-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-400" aria-label="Loading" /></div>
      )}

      {items && items.length === 0 && (
        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <p className="text-slate-300">No scans saved yet.</p>
          <Link to="/scan" className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950">Scan a QR code</Link>
        </div>
      )}

      {items && items.length > 0 && (
        <>
          <ul className="mt-6 space-y-3">
            {items.map((it) => <HistoryRow key={it.scan_id} item={it} />)}
          </ul>
          <div className="mt-6">
            {confirming ? (
              <div className="flex items-center gap-3 text-sm">
                <span>Delete all {items.length} scans?</span>
                <button type="button" onClick={handleClear} className="rounded-lg bg-red-500 px-3 py-1.5 font-semibold text-white">Delete</button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-slate-600 px-3 py-1.5">Cancel</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirming(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear history
              </button>
            )}
          </div>
        </>
      )}
    </main>
  )
}