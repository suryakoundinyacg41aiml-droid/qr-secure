import { Lock, EyeOff, Smartphone, Server, ShieldCheck, History } from 'lucide-react'

const FEATURES = [
  { icon: ShieldCheck, title: 'Pre-access verification', text: 'Every link is analysed before you can open it.' },
  { icon: Lock, title: 'Explainable results', text: 'Each verdict lists what passed, failed or could not be checked.' },
  { icon: EyeOff, title: 'Privacy-aware', text: 'QR images are decoded locally. No accounts or passwords.' },
  { icon: Smartphone, title: 'Works on any device', text: 'Responsive web app for phones, tablets and computers.' },
  { icon: Server, title: 'Reusable API', text: 'The same backend can power a future Android app.' },
  { icon: History, title: 'Scan history', text: 'Optional history with a one-tap clear option.' },
]

export default function Features() {
  return (
    <section id="features" className="border-t border-slate-800 bg-slate-900/40">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold">Features</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
              <Icon className="h-6 w-6 shrink-0 text-emerald-400" aria-hidden="true" />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-slate-300">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}