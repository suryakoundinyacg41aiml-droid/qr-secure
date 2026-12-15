import { ShieldCheck } from 'lucide-react'

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#awareness', label: 'Awareness' },
  { href: '#features', label: 'Features' },
]

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <a href="#top" className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-6 w-6 text-emerald-400" aria-hidden="true" />
          <span>QR Secure</span>
        </a>
        <nav aria-label="Primary" className="hidden gap-6 text-sm text-slate-300 sm:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-white">
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}