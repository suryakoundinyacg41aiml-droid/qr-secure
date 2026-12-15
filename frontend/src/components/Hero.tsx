import { QrCode, ScanLine, Upload, CheckCircle2, AlertTriangle, XOctagon } from 'lucide-react'
import StatusBadge from './StatusBadge'

const VERDICTS = [
  { icon: CheckCircle2, label: 'Low risk', color: 'text-emerald-400 border-emerald-500/40' },
  { icon: AlertTriangle, label: 'Suspicious / unverified', color: 'text-amber-400 border-amber-500/40' },
  { icon: XOctagon, label: 'Malicious – blocked', color: 'text-red-400 border-red-500/40' },
]

export default function Hero() {
  return (
    <section id="top" className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:items-center md:py-20">
      <div>
        <StatusBadge />
        <h1 className="mt-5 text-3xl font-bold leading-tight sm:text-5xl">
          Never open a QR destination <span className="text-emerald-400">blindly</span>.
        </h1>
        <p className="mt-4 max-w-xl text-slate-300">
          QR Secure decodes a QR code on your device, checks the hidden link for phishing signals,
          and shows a clear security verdict before you decide whether to continue.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ScanLine className="h-5 w-5" aria-hidden="true" /> Scan QR Code
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-5 py-3 font-semibold text-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload className="h-5 w-5" aria-hidden="true" /> Upload QR Image
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-400">Scanner and upload are enabled in the next development phase.</p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-center gap-3">
          <QrCode className="h-10 w-10 text-slate-300" aria-hidden="true" />
          <div className="min-w-0 text-sm">
            <p className="text-slate-400">Decoded destination</p>
            <p className="truncate font-mono text-slate-200">https://example.com/login</p>
          </div>
        </div>
        <ul className="mt-5 space-y-3">
          {VERDICTS.map(({ icon: Icon, label, color }) => (
            <li key={label} className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${color}`}>
              <Icon className="h-5 w-5" aria-hidden="true" /> {label}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-400">Illustration of the three possible outcomes.</p>
      </div>
    </section>
  )
}