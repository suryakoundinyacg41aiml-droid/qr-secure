import { ScanLine, Link2, ShieldAlert, MousePointerClick } from 'lucide-react'

const STEPS = [
  { icon: ScanLine, title: 'Scan', text: 'Use the camera or upload an image. Decoding happens on your device.' },
  { icon: Link2, title: 'Preview', text: 'The full destination is shown. Nothing is opened automatically.' },
  { icon: ShieldAlert, title: 'Verify', text: 'URL, domain, HTTPS and threat-intelligence checks run on the server.' },
  { icon: MousePointerClick, title: 'Decide', text: 'You see a verdict and choose. Confirmed threats stay blocked.' },
]

export default function HowItWorks() {
  return (
    <section id="how" className="border-t border-slate-800 bg-slate-900/40">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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