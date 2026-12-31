import { config } from '../config'

export const API_URL = config.apiUrl
export const pakaiApi = API_URL !== ''

// Saat mode dev dibuka dari domain remote (mis. ngrok) tapi VITE_API_URL masih localhost,
// arahkan ke path relatif /api agar diteruskan lewat Vite proxy tanpa Mixed Content/CORS.
const pakaiProxyDev =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname) &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(API_URL)

let onAdminUnauthorized = null
let onCustomerUnauthorized = null
let onIpBlocked = null
let lastIpBlock = null

export function setOnUnauthorized(handler) {
  onAdminUnauthorized = handler
}

export function setOnCustomerUnauthorized(handler) {
  onCustomerUnauthorized = handler
}

export function setOnIpBlocked(handler) {
  onIpBlocked = handler
  if (handler && lastIpBlock) handler(lastIpBlock)
}

function laporIpTerblokir(res, json) {
  if (res.status === 403 && json?.code === 'IP_BLOCKED') {
    lastIpBlock = {
      message:
        json.message ||
        'Akses dari alamat IP Anda sedang diblokir karena aktivitas mencurigakan.',
      berakhirPada: json?.data?.berakhir_pada ?? null,
    }
    onIpBlocked?.(lastIpBlock)
  }
}

export async function panggilApiPenuh(
  path,
  { method = 'GET', body, token, authScope = 'admin', cartSession, orderContact, signal } = {},
) {
  if (!API_URL) throw new Error('VITE_API_URL belum diisi di .env')
  const headers = {
    Accept: 'application/json',
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(cartSession ? { 'X-Cart-Session': cartSession } : {}),
    ...(orderContact ? { 'X-Order-Contact': String(orderContact).trim() } : {}),
  }
  const baseUrl = pakaiProxyDev ? '' : API_URL
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    signal,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    laporIpTerblokir(res, json)
    if (res.status === 401 && token) {
      if (authScope === 'customer' && onCustomerUnauthorized) onCustomerUnauthorized()
      else if (authScope === 'admin' && onAdminUnauthorized) onAdminUnauthorized()
    }
    const err = new Error(json?.message ?? `Permintaan ke server gagal (${res.status})`)
    err.status = res.status
    err.code = json?.code ?? null
    err.data = json?.data ?? null
    err.errors = json?.errors ?? null
    throw err
  }
  return json
}

export async function panggilApi(path, options = {}) {
  const json = await panggilApiPenuh(path, options)
  return json?.data ?? json
}

// ---------------------------------------------------------------- Produk publik

export function resolveFotoUrl(url) {
  if (!url) return ''
  if (/^(https?:|data:|blob:)/i.test(url)) return url
  if (url.startsWith('/api/')) {
    return pakaiProxyDev ? url : `${API_URL}${url}`
  }
  return url
}

function produkDariApi(p) {
  const habis = p.availability === 'habis' || p.status === 'HABIS'
  return {
    id: p.id_produk ?? p.id,
    id_produk: p.id_produk ?? p.id,
    slug: p.slug ?? String(p.id_produk ?? p.id),
    nama: p.nama_produk ?? p.nama,
    kategori: p.kategori,
    varian: p.varian,
    status: habis ? 'restock' : 'tersedia',
    label: p.label ?? undefined,
    harga: p.harga_per_kg != null ? Number(p.harga_per_kg) : p.harga,
    stok_tersedia_kg:
      p.stok_tersedia_kg != null ? Number(p.stok_tersedia_kg) : undefined,
    paket_harga: Array.isArray(p.paket_harga)
      ? p.paket_harga.map((pk) => ({
          id_paket: Number(pk.id_paket),
          jenis: pk.jenis,
          kg: Number(pk.berat_kg),
          harga: Number(pk.harga_paket),
        }))
      : [],
    deskripsi: p.deskripsi || undefined,
    image: resolveFotoUrl(p.foto_url || p.gambar_url) || undefined,
    lama_po_hari: p.lama_po_hari,
    id_produk_sumber: p.id_produk_sumber,
  }
}

export async function ambilDaftarProduk(signal) {
  const data = await panggilApi('/api/products', { signal })
  return (Array.isArray(data) ? data : []).map(produkDariApi)
}

export async function ambilDetailProduk(idAtauSlug, signal) {
  const data = await panggilApi(`/api/products/${encodeURIComponent(idAtauSlug)}`, { signal })
  return produkDariApi(data)
}

// ---------------------------------------------------------------- Keranjang

export function ambilKeranjangApi(cartSession, signal) {
  return panggilApiPenuh('/api/cart', { cartSession, signal })
}

export function tambahKeranjangApi(cartSession, payload, customerToken) {
  return panggilApiPenuh('/api/cart', {
    method: 'POST',
    cartSession,
    token: customerToken || undefined,
    authScope: 'customer',
    body: payload,
  })
}

export function ubahKeranjangApi(cartSession, idItem, jumlahKg, idPaket) {
  const body =
    idPaket !== undefined
      ? { jumlah_kg: jumlahKg, id_paket: idPaket }
      : { jumlah_kg: jumlahKg }
  return panggilApiPenuh(`/api/cart/${encodeURIComponent(idItem)}`, {
    method: 'PUT',
    cartSession,
    body,
  })
}

export function hapusKeranjangApi(cartSession, idItem) {
  return panggilApiPenuh(`/api/cart/${encodeURIComponent(idItem)}`, {
    method: 'DELETE',
    cartSession,
  })
}

// ---------------------------------------------------------------- Auth Pelanggan

export function kirimOtpDaftarApi(payload) {
  return panggilApi('/api/customer/register/otp', { method: 'POST', body: payload })
}

export function daftarPelangganApi(payload) {
  return panggilApi('/api/customer/register', { method: 'POST', body: payload })
}

export function kirimOtpLupaPasswordApi(email) {
  return panggilApi('/api/customer/forgot-password/otp', {
    method: 'POST',
    body: { email },
  })
}

export function resetPasswordApi(payload) {
  return panggilApi('/api/customer/forgot-password/reset', {
    method: 'POST',
    body: payload,
  })
}

export function loginPelangganApi(email, password) {
  return panggilApi('/api/customer/login', { method: 'POST', body: { email, password } })
}

export function logoutPelangganApi(token) {
  return panggilApiPenuh('/api/customer/logout', {
    method: 'POST',
    token,
    authScope: 'customer',
  })
}

export function ambilPelangganApi(token, signal) {
  return panggilApi('/api/customer/me', { token, authScope: 'customer', signal })
}

// ---------------------------------------------------------------- Auth & Admin

export function loginAdminApi(username, password) {
  return panggilApi('/api/login', {
    method: 'POST',
    body: { username, password },
  })
}

export function logoutAdminApi(token) {
  return panggilApiPenuh('/api/logout', { method: 'POST', token })
}

export function ambilAdminApi(token, signal) {
  return panggilApiPenuh('/api/user', { token, signal })
}

export function ambilProdukAdminApi(token, signal) {
  return panggilApi('/api/admin/products', { token, signal })
}

export function tambahProdukAdminApi(token, payload) {
  return panggilApi('/api/admin/products', { method: 'POST', token, body: payload })
}

export async function uploadFotoProdukAdminApi(token, blob) {
  if (!API_URL) throw new Error('VITE_API_URL belum diisi di .env')
  const baseUrl = pakaiProxyDev ? '' : API_URL
  const res = await fetch(`${baseUrl}/api/admin/products/upload`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': blob.type || 'application/octet-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: blob,
  })
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token && onAdminUnauthorized) onAdminUnauthorized()
    const err = new Error(json?.message ?? `Gagal mengunggah foto (${res.status})`)
    err.status = res.status
    throw err
  }
  return json?.data ?? json
}

export function ubahProdukAdminApi(token, idProduk, payload) {
  return panggilApi(`/api/admin/products/${encodeURIComponent(idProduk)}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function hapusProdukAdminApi(token, idProduk) {
  return panggilApiPenuh(`/api/admin/products/${encodeURIComponent(idProduk)}`, {
    method: 'DELETE',
    token,
  })
}

export function ambilPesananAdminApi(token, signal) {
  return panggilApi('/api/admin/orders', { token, signal })
}

export function ubahStatusPesananAdminApi(token, idPesanan, { statusBaru, catatan }) {
  return panggilApi(`/api/admin/orders/${encodeURIComponent(idPesanan)}/status`, {
    method: 'PUT',
    token,
    body: { status_baru: statusBaru, catatan: catatan || null },
  })
}

export function verifikasiBayarAdminApi(token, idPesanan, { statusBayar, catatan }) {
  return panggilApi(`/api/admin/orders/${encodeURIComponent(idPesanan)}/payment`, {
    method: 'PUT',
    token,
    body: { status_bayar: statusBayar, catatan: catatan || null },
  })
}

export async function ambilGambarPrivatAdminApi(token, pathUrl, signal) {
  if (!API_URL) throw new Error('VITE_API_URL belum diisi di .env')
  const url = resolveFotoUrl(pathUrl)
  const res = await fetch(url, {
    signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  if (!res.ok) {
    if (res.status === 401 && token && onAdminUnauthorized) onAdminUnauthorized()
    const err = new Error(`Gagal memuat foto bukti (${res.status})`)
    err.status = res.status
    throw err
  }
  return res.blob()
}

export function ambilLaporanAdminApi(token, periode, signal) {
  return panggilApi(`/api/admin/reports?periode=${encodeURIComponent(periode)}`, {
    token,
    signal,
  })
}

export function ambilFaqAdminApi(token, signal) {
  return panggilApi('/api/admin/faq', { token, signal })
}

export function tambahFaqAdminApi(token, payload) {
  return panggilApi('/api/admin/faq', { method: 'POST', token, body: payload })
}

export function ubahFaqAdminApi(token, idFaq, payload) {
  return panggilApi(`/api/admin/faq/${encodeURIComponent(idFaq)}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function hapusFaqAdminApi(token, idFaq) {
  return panggilApiPenuh(`/api/admin/faq/${encodeURIComponent(idFaq)}`, {
    method: 'DELETE',
    token,
  })
}

export function ambilAlertAdminApi(token, signal) {
  return panggilApi('/api/admin/alerts', { token, signal })
}

export function tindakLanjutAlertAdminApi(token, idAlert) {
  return panggilApi(`/api/admin/alerts/${encodeURIComponent(idAlert)}/follow-up`, {
    method: 'PUT',
    token,
  })
}

export function ambilBlokirIpAdminApi(token, signal) {
  return panggilApi('/api/admin/ip-blocks', { token, signal })
}

export function blokirIpAdminApi(token, { ip, alasan, durasiMenit }) {
  return panggilApi('/api/admin/ip-blocks', {
    method: 'POST',
    token,
    body: {
      ip,
      alasan: alasan || null,
      durasi_menit: durasiMenit ?? null,
    },
  })
}

export function bukaBlokirIpAdminApi(token, ip) {
  return panggilApi(`/api/admin/ip-blocks/${encodeURIComponent(ip)}`, {
    method: 'DELETE',
    token,
  })
}

// ---------------------------------------------------------------- Chatbot publik

export function ambilFaqPublikApi(signal) {
  return panggilApi('/api/faq', { signal })
}

export function kirimPesanBotApi(payload, customerToken) {
  return panggilApi('/api/chatbot/message', {
    method: 'POST',
    token: customerToken || undefined,
    authScope: 'customer',
    body: payload,
  })
}

export function kirimEskalasiBotApi(payload, customerToken) {
  return panggilApi('/api/chatbot/escalate', {
    method: 'POST',
    token: customerToken || undefined,
    authScope: 'customer',
    body: payload,
  })
}

// ---------------------------------------------------------------- Ongkir, Checkout, Lacak & Pembayaran

export async function hitungOngkirApi({ titik, beratKg, metode }, signal) {
  const data = await panggilApi('/api/ongkir/hitung', {
    method: 'POST',
    signal,
    body: {
      lat: titik?.lat,
      lng: titik?.lng,
      berat_kg: beratKg,
      metode_terima: metode === 'diantar' ? 'DIANTAR' : 'AMBIL_SENDIRI',
    },
  })
  return {
    dalamJabodetabek: data.dalam_jabodetabek !== false,
    ongkir: Number(data.ongkir ?? 0),
    jarakKm: data.jarak_km ?? null,
    sumberJarak: data.sumber_jarak ?? null,
    rute: Array.isArray(data.rute) ? data.rute : null,
    estimasiMenit: data.estimasi_menit ?? null,
    keterangan: data.keterangan ?? 'Dihitung server',
  }
}

export function kirimOtpCheckoutApi({ nama, noKontak }) {
  return panggilApi('/api/checkout/otp', {
    method: 'POST',
    body: {
      nama_penerima: nama,
      no_kontak: noKontak,
    },
  })
}

export function checkoutApi(payload, { customerToken, cartSession } = {}) {
  return panggilApi('/api/checkout', {
    method: 'POST',
    token: customerToken || undefined,
    authScope: 'customer',
    cartSession: cartSession || undefined,
    body: payload,
  })
}

export function batalkanPesananApi(kode, catatan, { noKontak, customerToken } = {}) {
  return panggilApi(`/api/orders/${encodeURIComponent(kode)}/cancel`, {
    method: 'POST',
    orderContact: noKontak || undefined,
    token: customerToken || undefined,
    authScope: 'customer',
    body: catatan ? { catatan } : {},
  })
}

export function buatQrisApi(kode, { forceNew = false } = {}) {
  return panggilApi(`/api/payments/${encodeURIComponent(kode)}/qris`, {
    method: 'POST',
    body: { force_new: forceNew },
  })
}

export async function uploadBuktiBayarApi(kode, blob, noKontak) {
  if (!API_URL) throw new Error('VITE_API_URL belum diisi di .env')
  const baseUrl = pakaiProxyDev ? '' : API_URL
  const res = await fetch(`${baseUrl}/api/payments/${encodeURIComponent(kode)}/proof`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': blob.type || 'application/octet-stream',
      'X-Order-Contact': String(noKontak || '').trim(),
    },
    body: blob,
  })
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    laporIpTerblokir(res, json)
    const err = new Error(json?.message ?? `Gagal mengunggah bukti pembayaran (${res.status})`)
    err.status = res.status
    throw err
  }
  return json?.data ?? json
}

const STATUS_PESANAN_FE = {
  BARU: 'baru',
  DIPROSES: 'proses',
  DIKIRIM_SIAP_DIAMBIL: 'pengiriman',
  SELESAI: 'selesai',
  DIBATALKAN: 'dibatalkan',
}

const STATUS_BAYAR_FE = {
  BELUM_DIBAYAR: 'belum_dibayar',
  TERBAYAR: 'terbayar',
  GAGAL: 'gagal',
  DIKEMBALIKAN: 'dikembalikan',
}

export function adaptasiPesananDariApi(d) {
  const diantar = d.metode_terima === 'DIANTAR'
  const alamatTeks = d.alamat
    ? `${d.alamat.alamat_lengkap}, ${d.alamat.kota_kabupaten} ${d.alamat.kode_pos}`
    : 'Ambil sendiri di Kolam Ratna Farm'
  return {
    kode: d.id_pesanan,
    dibuat: d.tanggal,
    status: STATUS_PESANAN_FE[d.status_pesanan] ?? 'baru',
    statusBayar: STATUS_BAYAR_FE[d.status_bayar] ?? 'belum_dibayar',
    metodeTerima: diantar ? 'diantar' : 'ambil',
    metodeBayar: 'qris',
    modeBayar: d.mode_bayar ?? null,
    buktiTerunggah: Boolean(d.bukti_terunggah),
    isPreorder: Boolean(d.is_preorder),
    qrisUrl: d.qris_url ?? null,
    kedaluwarsaPada: d.kedaluwarsa_pada ?? null,
    estimasi: d.estimasi_siap
      ? `Estimasi siap ${new Date(d.estimasi_siap).toLocaleDateString('id-ID')}`
      : d.is_preorder
        ? 'Pre-Order: estimasi siap setelah pembayaran lunas'
        : 'Menunggu proses',
    ongkir: Number(d.biaya_ongkir ?? 0),
    total: Number(d.total ?? 0),
    jam: (d.riwayat ?? []).map(
      (r) =>
        new Date(r.waktu_ubah).toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Jakarta',
        }) + ' WIB',
    ),
    penerima: {
      nama: d.nama_penerima,
      whatsapp: d.no_kontak,
      alamat: alamatTeks,
      catatan: d.catatan ?? '',
    },
    items: (d.items ?? []).map((i) => ({
      slug: i.slug ?? String(i.id_produk),
      idProduk: i.id_produk,
      idPaket: i.id_paket ?? null,
      nama: i.nama,
      varian: i.varian,
      hargaPerKg: Number(i.harga_satuan ?? 0),
      kg: Number(i.jumlah_kg ?? 0),
    })),
  }
}

export async function ambilPesananApi(kode, signal) {
  try {
    const d = await panggilApi(`/api/orders/${encodeURIComponent(kode)}`, { signal })
    return adaptasiPesananDariApi(d)
  } catch (err) {
    if (err.status === 404) return null
    throw err
  }
}

export async function ambilRiwayatPelangganApi(token, signal) {
  const rows = await panggilApi('/api/customer/orders', {
    token,
    authScope: 'customer',
    signal,
  })
  return (Array.isArray(rows) ? rows : []).map(adaptasiPesananDariApi)
}

export async function cekStatusBayarPenuhApi(kode, signal) {
  const data = await panggilApi(`/api/payments/${encodeURIComponent(kode)}/status`, { signal })
  const s = String(data.status_bayar ?? '').toUpperCase()
  const status =
    s === 'TERBAYAR'
      ? 'terbayar'
      : s === 'GAGAL' || s === 'DIKEMBALIKAN'
        ? 'gagal'
        : 'menunggu'
  return {
    status,
    mode: data.mode ?? null,
    buktiTerunggah: Boolean(data.bukti_terunggah),
    qrisUrl: data.qris_url ?? null,
    kedaluwarsaPada: data.kedaluwarsa_pada ?? null,
    estimasiSiap: data.estimasi_siap ?? null,
    statusPesanan: data.status_pesanan ?? null,
  }
}

export async function cekStatusBayarApi(kode, signal) {
  const info = await cekStatusBayarPenuhApi(kode, signal)
  return info.status
}
