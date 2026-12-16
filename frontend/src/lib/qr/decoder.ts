import { BarcodeDetector as PonyfillDetector } from 'barcode-detector/ponyfill'

interface Detector {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue: string }>>
}
type NativeCtor = new (options: { formats: string[] }) => Detector

const ALLOWED_TYPES = ['image/png', 'image/jpeg']
const MAX_BYTES = 5 * 1024 * 1024

export class DecodeError extends Error {}

function createDetector(): Detector {
  const Native = (window as unknown as { BarcodeDetector?: NativeCtor }).BarcodeDetector
  if (Native) {
    try {
      return new Native({ formats: ['qr_code'] })
    } catch {
      /* fall back to the WASM implementation */
    }
  }
  return new PonyfillDetector({ formats: ['qr_code'] })
}

let detector: Detector | null = null

/** Returns every QR value found in the image source (video frame, bitmap, ...). */
export async function decodeSource(source: ImageBitmapSource): Promise<string[]> {
  detector ??= createDetector()
  const found = await detector.detect(source)
  return found.map((f) => f.rawValue).filter((v) => v.length > 0)
}

export async function decodeImageFile(file: File): Promise<string[]> {
  if (!ALLOWED_TYPES.includes(file.type)) throw new DecodeError('Please choose a PNG or JPG image.')
  if (file.size > MAX_BYTES) throw new DecodeError('The image is larger than 5 MB.')

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new DecodeError('This image could not be read. It may be damaged.')
  }
  try {
    return await decodeSource(bitmap)
  } finally {
    bitmap.close()
  }
}