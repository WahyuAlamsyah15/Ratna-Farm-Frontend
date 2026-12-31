// Helper ringkas transaksi terbayar untuk ringkasan Dashboard.
// Hanya menghitung pesanan TERBAYAR dan tidak dibatalkan.

export const hitungPenjualan = (pesanan) =>
  pesanan.filter((p) => p.status_bayar === 'TERBAYAR' && p.status_pesanan !== 'DIBATALKAN')

export const awalHari = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate())
