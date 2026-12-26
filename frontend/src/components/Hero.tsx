import { Link } from 'react-router-dom'
import { QrCode, ScanLine, Upload } from 'lucide-react'
import StatusBadge from './StatusBadge'

const CORNERS = [
  'left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl',
  'right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl',
  'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl',
  'bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl',
]

export default function Hero() {
  return (
    <section id="top" className="mx-auto max-w-xl px-4 py-10 text-center">
      <StatusBadge />
      <h1 className="mt-3 text-balance text-2xl font-bold sm:text-3xl">Scan QR codes. Check links. Decide safely.</h1>

      <Link to="/scan" aria-label="Open scanner" className="relative mx-auto mt-8 flex h-56 w-56 items-center justify-center">
        {CORNERS.map((c) => (
          <span key={c} className={`absolute h-10 w-10 border-emerald-500 ${c}`} aria-hidden="true" />
        ))}
        <QrCode className="h-28 w-28 text-slate-200" aria-hidden="true" />
      </Link>

      <div className="mt-8 flex flex-col gap-3">
        <Link to="/scan" className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950">
          <ScanLine className="h-5 w-5" aria-hidden="true" /> Scan QR code
        </Link>
        <Link to="/scan?mode=upload" className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-5 py-3 font-semibold">
          <Upload className="h-5 w-5" aria-hidden="true" /> Upload QR image
        </Link>
      </div>
      <p className="mt-4 text-sm text-slate-400">QR images are decoded on your device. Only the decoded link is sent for checking.</p>
    </section>
  )
}