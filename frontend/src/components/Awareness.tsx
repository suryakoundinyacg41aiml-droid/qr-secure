const POINTS = [
  {
    title: 'What is quishing?',
    text: 'Quishing is phishing delivered through QR codes. The link is hidden inside the image, so it cannot be judged by looking at the code.',
  },
  {
    title: 'HTTPS is not a guarantee',
    text: 'A padlock means the connection is encrypted. It does not prove the website is honest. Phishing sites can use HTTPS too.',
  },
  {
    title: 'Check before you enter anything',
    text: 'Be careful with QR codes on stickers, unexpected messages or payment requests, and never enter passwords or UPI PINs on a page you did not verify.',
  },
]

export default function Awareness() {
  return (
    <section id="awareness" className="mx-auto max-w-6xl px-4 py-14">
      <h2 className="text-2xl font-bold">Security awareness</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {POINTS.map((p) => (
          <article key={p.title} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h3 className="font-semibold text-amber-300">{p.title}</h3>
            <p className="mt-2 text-sm text-slate-300">{p.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}