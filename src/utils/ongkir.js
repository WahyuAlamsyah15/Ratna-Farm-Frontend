// 12.3 -> "12,3" (perhitungan jarak & tarif ongkir dipindah ke BE_V2 POST /api/ongkir/hitung)
export const fmtKm = (km) =>
  km == null ? '' : Number(km).toLocaleString('id-ID', { maximumFractionDigits: 1 })
