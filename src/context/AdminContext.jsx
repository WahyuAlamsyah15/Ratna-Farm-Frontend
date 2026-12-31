import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useAdminAuth } from './AdminAuthContext'
import { useProduk } from './ProdukContext'
import {
  pakaiApi,
  ambilProdukAdminApi,
  tambahProdukAdminApi,
  ubahProdukAdminApi,
  hapusProdukAdminApi,
  ambilPesananAdminApi,
  ubahStatusPesananAdminApi,
  verifikasiBayarAdminApi,
  ambilFaqAdminApi,
  tambahFaqAdminApi,
  ubahFaqAdminApi,
  hapusFaqAdminApi,
  ambilAlertAdminApi,
  tindakLanjutAlertAdminApi,
} from '../utils/api'

function normalisasiProdukApi(p) {
  return {
    ...p,
    id_produk: Number(p.id_produk),
    harga_per_kg: Number(p.harga_per_kg),
    stok_kg: p.stok_kg == null ? null : Number(p.stok_kg),
    lama_po_hari: Number(p.lama_po_hari ?? 0),
    id_produk_sumber: p.id_produk_sumber == null ? null : Number(p.id_produk_sumber),
    paket_harga: Array.isArray(p.paket_harga)
      ? p.paket_harga.map((pk) => ({
          id_paket: pk.id_paket ? Number(pk.id_paket) : undefined,
          jenis: pk.jenis,
          berat_kg: Number(pk.berat_kg),
          harga_paket: Number(pk.harga_paket),
        }))
      : [],
  }
}

const AdminContext = createContext(null)
const ERR_NO_API = { ok: false, pesan: 'Server backend tidak terhubung.' }

export function AdminProvider({ children }) {
  const { token } = useAdminAuth()
  const { muatUlang: muatUlangProdukPublik } = useProduk()

  const [produk, setProduk] = useState([])
  const [pesanan, setPesanan] = useState([])
  const [daftarAlert, setDaftarAlert] = useState([])
  const [alertMasuk, setAlertMasuk] = useState(null)
  const alertTerlihatRef = useRef(null)
  const [faq, setFaq] = useState([])
  const [memuatAdmin, setMemuatAdmin] = useState(Boolean(pakaiApi && token))
  const [galatMuat, setGalatMuat] = useState(
    pakaiApi ? '' : 'Server backend (VITE_API_URL) belum terkonfigurasi.',
  )

  const muatSemuaAdmin = useCallback(
    async (signal) => {
      if (!pakaiApi || !token) {
        setMemuatAdmin(false)
        if (!pakaiApi) setGalatMuat('Server backend (VITE_API_URL) belum terkonfigurasi.')
        return
      }
      setMemuatAdmin(true)
      setGalatMuat('')
      const [prodRes, ordRes, alertRes, faqRes] = await Promise.allSettled([
        ambilProdukAdminApi(token, signal),
        ambilPesananAdminApi(token, signal),
        ambilAlertAdminApi(token, signal),
        ambilFaqAdminApi(token, signal),
      ])
      if (signal?.aborted) return
      let adaGagal = false
      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value)) {
        setProduk(prodRes.value.map(normalisasiProdukApi))
      } else if (prodRes.status === 'rejected' && prodRes.reason?.name !== 'AbortError') {
        adaGagal = true
      }
      if (ordRes.status === 'fulfilled' && Array.isArray(ordRes.value)) {
        setPesanan(ordRes.value)
      } else if (ordRes.status === 'rejected' && ordRes.reason?.name !== 'AbortError') {
        adaGagal = true
      }
      if (alertRes.status === 'fulfilled' && Array.isArray(alertRes.value)) {
        setDaftarAlert(alertRes.value)
        if (alertTerlihatRef.current === null) {
          alertTerlihatRef.current = new Set(alertRes.value.map((a) => a.id_alert))
        } else {
          for (const a of alertRes.value) alertTerlihatRef.current.add(a.id_alert)
        }
      } else if (alertRes.status === 'rejected' && alertRes.reason?.name !== 'AbortError') {
        adaGagal = true
      }
      if (faqRes.status === 'fulfilled' && Array.isArray(faqRes.value)) {
        setFaq(faqRes.value)
      } else if (faqRes.status === 'rejected' && faqRes.reason?.name !== 'AbortError') {
        adaGagal = true
      }
      if (adaGagal) {
        setGalatMuat('Sebagian data admin gagal dimuat dari server. Pastikan BE_V2 aktif lalu klik Muat Ulang.')
      }
      setMemuatAdmin(false)
    },
    [token],
  )

  useEffect(() => {
    const ctrl = new AbortController()
    muatSemuaAdmin(ctrl.signal)
    return () => ctrl.abort()
  }, [muatSemuaAdmin])

  // Cek alert calon mitra baru tiap 20 detik selama tab admin aktif
  useEffect(() => {
    if (!pakaiApi || !token) return
    let aktif = true
    async function cekAlertBaru() {
      if (document.visibilityState !== 'visible') return
      try {
        const rows = await ambilAlertAdminApi(token)
        if (!aktif || !Array.isArray(rows)) return
        setDaftarAlert(rows)
        if (alertTerlihatRef.current === null) {
          alertTerlihatRef.current = new Set(rows.map((a) => a.id_alert))
          return
        }
        const terbaru = rows.find(
          (a) => a.status === 'TERKIRIM' && !alertTerlihatRef.current.has(a.id_alert),
        )
        for (const a of rows) alertTerlihatRef.current.add(a.id_alert)
        if (terbaru) setAlertMasuk(terbaru)
      } catch {
        // Polling latar belakang diam saat koneksi putus sementara
      }
    }
    const timer = setInterval(cekAlertBaru, 20_000)
    document.addEventListener('visibilitychange', cekAlertBaru)
    return () => {
      aktif = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', cekAlertBaru)
    }
  }, [token])

  const tutupAlertMasuk = useCallback(() => setAlertMasuk(null), [])

  function cariPesananAdmin(kode) {
    return pesanan.find((p) => p.id_pesanan === kode)
  }

  async function ubahStatusPesanan(id, statusBaru, catatan = '') {
    if (!pakaiApi || !token) return ERR_NO_API
    try {
      const updated = await ubahStatusPesananAdminApi(token, id, { statusBaru, catatan })
      setPesanan((lama) => lama.map((p) => (p.id_pesanan === updated.id_pesanan ? updated : p)))
      if (statusBaru === 'DIBATALKAN') {
        ambilProdukAdminApi(token)
          .then((rows) => Array.isArray(rows) && setProduk(rows.map(normalisasiProdukApi)))
          .catch(() => {})
        muatUlangProdukPublik()
      }
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal memperbarui status pesanan.' }
    }
  }

  async function verifikasiPembayaran(id, statusBayar, catatan = '') {
    if (!pakaiApi || !token) return ERR_NO_API
    try {
      await verifikasiBayarAdminApi(token, id, { statusBayar, catatan })
      const rows = await ambilPesananAdminApi(token)
      if (Array.isArray(rows)) setPesanan(rows)
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal memverifikasi pembayaran.' }
    }
  }

  function stokTersedia(p) {
    if (p.varian === 'MARINASI') {
      return produk.find((x) => x.id_produk === p.id_produk_sumber)?.stok_kg ?? 0
    }
    return p.stok_kg ?? 0
  }

  async function simpanProduk(data) {
    if (!pakaiApi || !token) return ERR_NO_API
    const marinasi = data.varian === 'MARINASI'
    const bersih = {
      ...data,
      harga_per_kg: Number(data.harga_per_kg),
      stok_kg: marinasi ? null : Number(data.stok_kg || 0),
      lama_po_hari: marinasi ? Math.max(1, Number(data.lama_po_hari || 1)) : 0,
      id_produk_sumber: marinasi ? Number(data.id_produk_sumber) || null : null,
      foto_url: data.foto_url ?? '',
      deskripsi: data.deskripsi ?? '',
      paket_harga: Array.isArray(data.paket_harga)
        ? data.paket_harga
            .filter((pk) => Number(pk.berat_kg) > 0 && Number(pk.harga_paket) > 0)
            .map((pk) => ({
              jenis: pk.jenis === 'GROSIR' ? 'GROSIR' : 'ECERAN',
              berat_kg: Number(pk.berat_kg),
              harga_paket: Number(pk.harga_paket),
            }))
        : undefined,
    }

    try {
      const saved = bersih.id_produk
        ? await ubahProdukAdminApi(token, bersih.id_produk, bersih)
        : await tambahProdukAdminApi(token, bersih)
      const norm = normalisasiProdukApi(saved)
      setProduk((lama) =>
        bersih.id_produk
          ? lama.map((p) => (p.id_produk === norm.id_produk ? norm : p))
          : [norm, ...lama],
      )
      muatUlangProdukPublik()
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal menyimpan produk.' }
    }
  }

  async function hapusProduk(id) {
    if (!pakaiApi || !token) return ERR_NO_API
    if (produk.some((p) => p.id_produk_sumber === id && p.status !== 'DIARSIPKAN')) {
      return {
        ok: false,
        pesan: 'Produk ini masih menjadi sumber stok varian marinasi aktif. Arsipkan atau hapus varian marinasinya dulu.',
      }
    }
    try {
      const res = await hapusProdukAdminApi(token, id)
      if (res?.deleted === false && res?.data) {
        const norm = normalisasiProdukApi(res.data)
        setProduk((lama) => lama.map((p) => (p.id_produk === norm.id_produk ? norm : p)))
        muatUlangProdukPublik()
        return { ok: true, pesan: res.message }
      }
      setProduk((lama) => lama.filter((p) => p.id_produk !== id))
      muatUlangProdukPublik()
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal menghapus produk.' }
    }
  }

  async function ubahStatusProduk(id, status) {
    if (!pakaiApi || !token) return ERR_NO_API
    try {
      const updated = await ubahProdukAdminApi(token, id, { status })
      const norm = normalisasiProdukApi(updated)
      setProduk((lama) => lama.map((p) => (p.id_produk === norm.id_produk ? norm : p)))
      muatUlangProdukPublik()
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal mengubah status produk.' }
    }
  }

  async function ubahStok(id, kg) {
    if (!pakaiApi || !token) return ERR_NO_API
    const nilai = Math.max(0, Number(kg) || 0)
    try {
      const updated = await ubahProdukAdminApi(token, id, { stok_kg: nilai })
      const norm = normalisasiProdukApi(updated)
      setProduk((lama) => lama.map((p) => (p.id_produk === norm.id_produk ? norm : p)))
      muatUlangProdukPublik()
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal memperbarui stok produk.' }
    }
  }

  async function tandaiAlertDitindaklanjuti(id) {
    if (!pakaiApi || !token) return ERR_NO_API
    try {
      const upd = await tindakLanjutAlertAdminApi(token, id)
      setDaftarAlert((lama) =>
        lama.map((a) =>
          a.id_alert === id
            ? { ...a, status: upd.status, id_admin_penindak: upd.id_admin_penindak }
            : a,
        ),
      )
      setAlertMasuk((cur) => (cur?.id_alert === id ? null : cur))
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal memperbarui status alert.' }
    }
  }

  async function simpanFaq(data) {
    if (!pakaiApi || !token) throw new Error(ERR_NO_API.pesan)
    const saved = data.id_faq
      ? await ubahFaqAdminApi(token, data.id_faq, data)
      : await tambahFaqAdminApi(token, data)
    setFaq((lama) =>
      data.id_faq ? lama.map((f) => (f.id_faq === saved.id_faq ? saved : f)) : [...lama, saved],
    )
  }

  async function hapusFaq(id) {
    if (!pakaiApi || !token) return ERR_NO_API
    try {
      await hapusFaqAdminApi(token, id)
      setFaq((lama) => lama.filter((f) => f.id_faq !== id))
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal menghapus FAQ.' }
    }
  }

  async function ubahAktifFaq(id) {
    if (!pakaiApi || !token) return ERR_NO_API
    const target = faq.find((f) => f.id_faq === id)
    if (!target) return { ok: false, pesan: 'FAQ tidak ditemukan.' }
    try {
      const saved = await ubahFaqAdminApi(token, id, { aktif: !target.aktif })
      setFaq((lama) => lama.map((f) => (f.id_faq === saved.id_faq ? saved : f)))
      return { ok: true }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Gagal mengubah status FAQ.' }
    }
  }

  return (
    <AdminContext.Provider
      value={{
        pesanan, cariPesananAdmin, ubahStatusPesanan, verifikasiPembayaran,
        produk, stokTersedia, simpanProduk, hapusProduk, ubahStatusProduk, ubahStok,
        daftarAlert, tandaiAlertDitindaklanjuti, alertMasuk, tutupAlertMasuk,
        faq, simpanFaq, hapusFaq, ubahAktifFaq,
        memuatAdmin, galatMuat, muatSemuaAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  return useContext(AdminContext)
}
