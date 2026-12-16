const DEVICE_KEY = 'qrsecure.deviceId'
const SAVE_KEY = 'qrsecure.saveHistory'

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

let memoryId: string | null = null

/** Random anonymous id: it identifies this browser only, never a person. */
export function getDeviceId(): string {
  try {
    const stored = localStorage.getItem(DEVICE_KEY)
    if (stored) return stored
    const id = uuid()
    localStorage.setItem(DEVICE_KEY, id)
    return id
  } catch {
    return (memoryId ??= uuid())
  }
}

export function getSaveHistoryPref(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== 'false'
  } catch {
    return true
  }
}

export function setSaveHistoryPref(value: boolean): void {
  try {
    localStorage.setItem(SAVE_KEY, String(value))
  } catch {
    /* ignore */
  }
}