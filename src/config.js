const env = import.meta.env

function str(key) {
  return String(env[key] ?? '').trim()
}

function num(key) {
  const raw = str(key)
  return raw === '' ? Number.NaN : Number(raw)
}

export const config = {
  apiUrl: str('VITE_API_URL').replace(/\/$/, ''),
  mapboxToken: str('VITE_MAPBOX_TOKEN'),
  mapboxStyle: str('VITE_MAPBOX_STYLE'),
  nominatimUrl: str('VITE_NOMINATIM_URL').replace(/\/$/, ''),
  waNomor: str('VITE_WA_NOMOR'),
  waTampil: str('VITE_WA_TAMPIL'),
  farmLat: num('VITE_FARM_LAT'),
  farmLng: num('VITE_FARM_LNG'),
  qrisMerchant: str('VITE_QRIS_MERCHANT'),
  qrisNmid: str('VITE_QRIS_NMID'),
  qrisImageUrl: str('VITE_QRIS_IMAGE_URL') || '/qris-statis.png',
  simulasiPembayaran: str('VITE_SIMULASI_PEMBAYARAN') === 'true',
}
