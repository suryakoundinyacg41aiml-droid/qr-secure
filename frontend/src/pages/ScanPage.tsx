import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Camera, Upload } from 'lucide-react'
import CameraScanner from '../components/CameraScanner'
import UploadPanel from '../components/UploadPanel'
import { classifyContent } from '../lib/qr/classify'
import { useScan, type ScanSource } from '../state/ScanContext'

export default function ScanPage() {
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'upload' ? 'upload' : 'camera'
  const [cameraOn, setCameraOn] = useState(false)
  const { startScan } = useScan()
  const navigate = useNavigate()

  const handleResult = useCallback(
    (raw: string, source: ScanSource) => {
      startScan(classifyContent(raw), source)
      navigate('/preview')
    },
    [startScan, navigate],
  )

  const tab = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
      active ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
    }`

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-bold">Scan a QR code</h1>
      <p className="mt-1 text-sm text-slate-300">Nothing is opened automatically. You will review the link first.</p>

      <div role="tablist" className="mt-6 flex gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1">
        <button role="tab" aria-selected={mode === 'camera'} className={tab(mode === 'camera')}
          onClick={() => { setCameraOn(false); setParams({ mode: 'camera' }) }}>
          <Camera className="h-4 w-4" aria-hidden="true" /> Camera
        </button>
        <button role="tab" aria-selected={mode === 'upload'} className={tab(mode === 'upload')}
          onClick={() => { setCameraOn(false); setParams({ mode: 'upload' }) }}>
          <Upload className="h-4 w-4" aria-hidden="true" /> Upload image
        </button>
      </div>

      <div className="mt-6">
        {mode === 'upload' ? (
          <UploadPanel onDecoded={(raw) => handleResult(raw, 'upload')} />
        ) : cameraOn ? (
          <>
            <CameraScanner onDetected={(raw) => handleResult(raw, 'camera')} />
            <button type="button" onClick={() => setCameraOn(false)}
              className="mt-4 w-full rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">
              Stop camera
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setCameraOn(true)}
            className="w-full rounded-2xl border border-slate-700 bg-slate-900 p-10 text-center hover:border-emerald-500/60">
            <Camera className="mx-auto h-10 w-10 text-emerald-400" aria-hidden="true" />
            <span className="mt-3 block font-semibold">Start camera</span>
            <span className="mt-1 block text-xs text-slate-400">Your browser will ask for camera permission.</span>
          </button>
        )}
      </div>
    </main>
  )
}