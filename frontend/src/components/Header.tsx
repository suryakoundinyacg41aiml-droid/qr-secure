import { Link } from 'react-router-dom'
import { ScanLine, ShieldCheck } from 'lucide-react'

const ANCHORS = [
  { href: '/#how', label: 'How it works' },
  { href: '/#awareness', label: 'Awareness' },
  { href: '/#features', label: 'Features' },
]

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-6 w-6 text-emerald-400" aria-hidden="true" />
          <span>QR Secure</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-5 text-sm text-slate-300">
          {ANCHORS.map((l) => (
            <a key={l.href} href={l.href} className="hidden hover:text-white md:inline">{l.label}</a>
          ))}
          <Link to="/history" className="hover:text-white">History</Link>
          <Link to="/scan" className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950">
            <ScanLine className="h-4 w-4" aria-hidden="true" /> Scan
          </Link>
        </nav>
      </div>
    </header>
  )
}