import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Image as ImageIcon, X } from 'lucide-react'
import CameraScanner from '../components/CameraScanner'
import UploadPanel from '../components/UploadPanel'
import { classifyContent } from '../lib/qr/classify'
import { useScan, type ScanSource } from '../state/ScanContext'

export default function ScanPage() {
  const [params] = useSearchParams()
  const { startScan } = useScan()
  const navigate = useNavigate()
  const upload = params.get('mode') === 'upload'
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    setSlow(false)
    if (upload) return
    const timer = window.setTimeout(() => setSlow(true), 12000)
    return () => window.clearTimeout(timer)
  }, [upload])

  const handleResult = useCallback(
    (raw: string, source: ScanSource) => {
      const next = classifyContent(raw)
      startScan(next, source)
      navigate(next.type === 'url' ? '/result' : '/preview')
    },
    [startScan, navigate],
  )

  if (upload) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="mb-4 text-xl font-bold">Upload a QR image</h1>
        <UploadPanel onDecoded={(raw) => handleResult(raw, 'upload')} />
        <Link to="/scan" className="mt-4 block text-center text-sm font-semibold text-emerald-500">Use camera instead</Link>
      </main>
    )
  }

  return (
    <main className="fixed inset-0 z-30 bg-black">
      <CameraScanner onDetected={(raw) => handleResult(raw, 'camera')} />
      <Link to="/" aria-label="Close scanner" className="absolute left-3 top-3 rounded-full bg-black/60 p-3 text-white">
        <X className="h-5 w-5" aria-hidden="true" />
      </Link>
      {slow && (
        <p role="status" className="absolute inset-x-4 bottom-44 rounded-2xl bg-black/80 p-3 text-center text-sm text-white">
          Not reading yet? Keep one QR code in the frame, add light and hold steady, or choose an image.
        </p>
      )}
      <Link to="/scan?mode=upload" className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 py-3 text-sm font-semibold text-black">
        <ImageIcon className="h-5 w-5" aria-hidden="true" /> Choose image
      </Link>
    </main>
  )
}