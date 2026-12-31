import { config } from '../config'

function formatWaTampil(nomor) {
  const digits = String(nomor || '').replace(/\D/g, '')
  if (!digits) return ''
  const lokal = digits.startsWith('62') ? digits.slice(2) : digits.replace(/^0/, '')
  const p1 = lokal.slice(0, 3)
  const p2 = lokal.slice(3, 7)
  const p3 = lokal.slice(7)
  return `+62 ${[p1, p2, p3].filter(Boolean).join('-')}`
}

function normalisasiWa(nomor) {
  const digits = String(nomor || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`
  return digits
}

const waDigits = normalisasiWa(config.waNomor)

export const WA_NOMOR = config.waNomor
export const WA_LINK = waDigits ? `https://wa.me/${waDigits}` : ''
export const WA_TAMPIL = config.waTampil || formatWaTampil(WA_NOMOR)
