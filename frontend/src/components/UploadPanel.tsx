import { useState, type ChangeEvent } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { decodeImageFile } from '../lib/qr/decoder'

export default function UploadPanel({ onDecoded }: { onDecoded: (raw: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const values = await decodeImageFile(file)
      if (values.length === 0) setError('No QR code was found in this image. Try a clearer, closer image.')
      else if (values.length > 1) setError('This image contains more than one QR code. Upload an image with a single code.')
      else onDecoded(values[0])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The image could not be processed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900 p-10 text-center focus-within:ring-2 focus-within:ring-emerald-400 hover:border-emerald-500/60">
        {busy ? (
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" aria-hidden="true" />
        ) : (
          <Upload className="h-8 w-8 text-emerald-400" aria-hidden="true" />
        )}
        <span className="font-medium">{busy ? 'Reading image…' : 'Choose a QR image (PNG or JPG)'}</span>
        <span className="text-xs text-slate-400">The image is read on your device and is not uploaded.</span>
        <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={handleChange} disabled={busy} />
      </label>
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
    </div>
  )
}