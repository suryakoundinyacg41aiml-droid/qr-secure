import { ScanLine, ShieldAlert, MousePointerClick } from 'lucide-react'

const STEPS = [
  { icon: ScanLine, title: 'Scan', text: 'Use your camera or upload an image. Nothing opens automatically.' },
  { icon: ShieldAlert, title: 'Verify', text: 'The link, domain, certificate and threat feeds are checked.' },
  { icon: MousePointerClick, title: 'Decide', text: 'You see the risk and choose. Confirmed threats stay blocked.' },
]

export default function HowItWorks() {
  return (
    <section id="how" className="border-t border-slate-800 bg-slate-900/40">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-sm font-semibold text-emerald-400">
                  {i + 1}
                </span>
                <Icon className="h-5 w-5 text-slate-300" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-300">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}