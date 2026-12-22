import { Link } from 'react-router-dom'
import { ScanLine, ShieldCheck } from 'lucide-react'

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-900">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-5 w-5 text-emerald-500" aria-hidden="true" />
          QR Secure
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-4 text-sm text-slate-300">
          <a href="/#how" className="hidden sm:inline">How it works</a>
          <Link to="/history">History</Link>
          <Link to="/scan" className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-4 py-1.5 font-semibold text-slate-950">
            <ScanLine className="h-4 w-4" aria-hidden="true" /> Scan
          </Link>
        </nav>
      </div>
    </header>
  )
}