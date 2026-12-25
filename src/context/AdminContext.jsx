import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import useLocalStorage from '../hooks/useLocalStorage'
import { useAdminAuth } from './AdminAuthContext'
import { usePesanan } from './PesananContext'
import { useProduk } from './ProdukContext'
import { adaptasiPesanan, ALUR_STATUS, tambahWaktu } from '../utils/adapterPesanan'
import { produkAwal, pesananContohAdmin, alertAwal, faqAwal } from '../data/adminData'
import {
  pakaiApi,
  ambilProdukAdminApi,
  tambahProdukAdminApi,
  ubahProdukAdminApi,
  hapusProdukAdminApi,
  ambilPesananAdminApi,
  ubahStatusPesananAdminApi,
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
const K = 'ratna-farm-admin-'

const STATUS_PELANGGAN = {
  BARU: 'baru',
  DIPROSES: 'proses',
  DIKIRIM_SIAP_DIAMBIL: 'pengiriman',
  SELESAI: 'selesai',
  DIBATALKAN: 'dibatalkan',
}
const BAYAR_PELANGGAN = {
  BELUM_DIBAYAR: 'belum_dibayar',
  TERBAYAR: 'terbayar',
  GAGAL: 'gagal',
  DIKEMBALIKAN: 'dikembalikan',
}

export function AdminProvider({ children }) {
  const { admin, token } = useAdminAuth()
  const { semua: pesananCheckout, perbaruiPesanan } = usePesanan()
  const { muatUlang: muatUlangProdukPublik } = useProduk()

  const [produkLokal, setProdukLokal] = useLocalStorage(K + 'produk', produkAwal)
  const [perubahan, setPerubahan] = useLocalStorage(K + 'perubahan-pesanan', {})
  const [alertLokal, setAlertLokal] = useLocalStorage(K + 'alert', alertAwal)
  const [faqLokal, setFaqLokal] = useLocalStorage(K + 'faq', faqAwal)

  const [produkApi, setProdukApi] = useState([])
  const [pesananApi, setPesananApi] = useState([])
  const [alertApi, setAlertApi] = useState([])
  const [faqApi, setFaqApi] = useState([])

  const muatSemuaAdmin = useCallback(
    async (signal) => {
      if (!pakaiApi || !token) return
      const [prodRes, ordRes, alertRes, faqRes] = await Promise.allSettled([
        ambilProdukAdminApi(token, signal),
        ambilPesananAdminApi(token, signal),
        ambilAlertAdminApi(token, signal),
        ambilFaqAdminApi(token, signal),
      ])
      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value)) {
        setProdukApi(prodRes.value.map(normalisasiProdukApi))
      }
      if (ordRes.status === 'fulfilled' && Array.isArray(ordRes.value)) {
        setPesananApi(ordRes.value)
      }
      if (alertRes.status === 'fulfilled' && Array.isArray(alertRes.value)) {
        setAlertApi(alertRes.value)
      }
      if (faqRes.status === 'fulfilled' && Array.isArray(faqRes.value)) {
        setFaqApi(faqRes.value)
      }
    },
    [token],
  )

  useEffect(() => {
    const ctrl = new AbortController()
    muatSemuaAdmin(ctrl.signal)
    return () => ctrl.abort()
  }, [muatSemuaAdmin])

  const produk = pakaiApi ? produkApi : produkLokal
  const daftarAlert = pakaiApi ? alertApi : alertLokal
  const faq = pakaiApi ? faqApi : faqLokal

  const pesanan = useMemo(() => {
    if (pakaiApi) return pesananApi
    const dasar = [...pesananCheckout.map(adaptasiPesanan), ...pesananContohAdmin()]
    return dasar
      .map((p) => {
        const o = perubahan[p.id_pesanan]
        if (!o) return p
        const gabung = { ...p, ...o.ubah, riwayat: [...p.riwayat, ...(o.riwayatBaru ?? [])] }
        if (gabung.is_preorder && gabung.waktu_bayar && o.ubah?.waktu_bayar) {
          gabung.estimasi_siap = tambahWaktu(gabung.waktu_bayar, { hari: 1 })
        }
        return gabung
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [pesananApi, pesananCheckout, perubahan])

  function cariPesananAdmin(kode) {
    return pesanan.find((p) => p.id_pesanan === kode)
  }

  function teruskanKePelanggan(id, ubah) {
    if (pesananCheckout.some((p) => p.kode === id)) perbaruiPesanan(id, ubah)
  }

  function tumpuk(id, ubah, riwayat) {
    setPerubahan((lama) => {
      const sebelumnya = lama[id] ?? {}
      return {
        ...lama,
        [id]: {
          ubah: { ...sebelumnya.ubah, ...ubah },
          riwayatBaru: riwayat ? [...(sebelumnya.riwayatBaru ?? []), riwayat] : (sebelumnya.riwayatBaru ?? []),
        },
      }
    })
  }

  async function ubahStatusPesanan(id, statusBaru, catatan = '') {
    if (pakaiApi && token) {
      try {
        const updated = await ubahStatusPesananAdminApi(token, id, { statusBaru, catatan })
        setPesananApi((lama) => lama.map((p) => (p.id_pesanan === updated.id_pesanan ? updated : p)))
        if (statusBaru === 'DIBATALKAN') {
          ambilProdukAdminApi(token)
            .then((rows) => Array.isArray(rows) && setProdukApi(rows.map(normalisasiProdukApi)))
            .catch(() => {})
          muatUlangProdukPublik()
        }
        return { ok: true }
      } catch (err) {
        return { ok: false, pesan: err.message || 'Gagal memperbarui status pesanan.' }
      }
    }

    const p = cariPesananAdmin(id)
    if (!p) return { ok: false, pesan: 'Pesanan tidak ditemukan.' }
    if (statusBaru === 'DIBATALKAN') {
      if (!['BARU', 'DIPROSES'].includes(p.status_pesanan)) {
        return { ok: false, pesan: 'Pesanan yang sudah dikirim atau selesai tidak bisa dibatalkan.' }
      }
    } else {
      if (p.status_bayar !== 'TERBAYAR') {
        return { ok: false, pesan: 'Pesanan hanya dapat diproses setelah pembayaran TERBAYAR.' }
      }
      if (ALUR_STATUS.indexOf(statusBaru) !== ALUR_STATUS.indexOf(p.status_pesanan) + 1) {
        return { ok: false, pesan: 'Urutan status tidak valid.' }
      }
    }

    tumpuk(id, { status_pesanan: statusBaru }, {
      status_lama: p.status_pesanan,
      status_baru: statusBaru,
      waktu_ubah: new Date().toISOString(),
      id_admin_pengubah: admin?.id_admin ?? null,
      catatan,
    })
    teruskanKePelanggan(id, { status: STATUS_PELANGGAN[statusBaru] })
    return { ok: true }
  }

  function simulasiNotifikasiMidtrans(id, statusBayar) {
    if (pakaiApi) return
    tumpuk(id, {
      status_bayar: statusBayar,
      waktu_bayar: statusBayar === 'TERBAYAR' ? new Date().toISOString() : null,
    })
    teruskanKePelanggan(id, { statusBayar: BAYAR_PELANGGAN[statusBayar] })
  }

  function stokTersedia(p) {
    if (p.varian === 'MARINASI') {
      return produk.find((x) => x.id_produk === p.id_produk_sumber)?.stok_kg ?? 0
    }
    return p.stok_kg ?? 0
  }

  async function simpanProduk(data) {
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

    if (pakaiApi && token) {
      try {
        const saved = bersih.id_produk
          ? await ubahProdukAdminApi(token, bersih.id_produk, bersih)
          : await tambahProdukAdminApi(token, bersih)
        const norm = normalisasiProdukApi(saved)
        setProdukApi((lama) =>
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

    if (bersih.id_produk) {
      setProdukLokal((lama) => lama.map((p) => (p.id_produk === bersih.id_produk ? { ...p, ...bersih } : p)))
    } else {
      setProdukLokal((lama) => [...lama, { ...bersih, slug: '', id_produk: Math.max(0, ...lama.map((p) => p.id_produk)) + 1 }])
    }
    return { ok: true }
  }

  async function hapusProduk(id) {
    if (produk.some((p) => p.id_produk_sumber === id)) {
      return { ok: false, pesan: 'Produk ini menjadi sumber stok varian marinasi. Hapus/ubah varian marinasinya dulu.' }
    }
    if (pakaiApi && token) {
      try {
        const res = await hapusProdukAdminApi(token, id)
        if (res?.deleted === false && res?.data) {
          const norm = normalisasiProdukApi(res.data)
          setProdukApi((lama) => lama.map((p) => (p.id_produk === norm.id_produk ? norm : p)))
          muatUlangProdukPublik()
          return { ok: true, pesan: res.message }
        }
        setProdukApi((lama) => lama.filter((p) => p.id_produk !== id))
        muatUlangProdukPublik()
        return { ok: true }
      } catch (err) {
        return { ok: false, pesan: err.message || 'Gagal menghapus produk.' }
      }
    }
    setProdukLokal((lama) => lama.filter((p) => p.id_produk !== id))
    return { ok: true }
  }

  async function ubahStatusProduk(id, status) {
    if (pakaiApi && token) {
      const updated = await ubahProdukAdminApi(token, id, { status })
      const norm = normalisasiProdukApi(updated)
      setProdukApi((lama) => lama.map((p) => (p.id_produk === norm.id_produk ? norm : p)))
      muatUlangProdukPublik()
      return
    }
    setProdukLokal((lama) => lama.map((p) => (p.id_produk === id ? { ...p, status } : p)))
  }

  async function ubahStok(id, kg) {
    const nilai = Math.max(0, Number(kg) || 0)
    if (pakaiApi && token) {
      const updated = await ubahProdukAdminApi(token, id, { stok_kg: nilai })
      const norm = normalisasiProdukApi(updated)
      setProdukApi((lama) => lama.map((p) => (p.id_produk === norm.id_produk ? norm : p)))
      muatUlangProdukPublik()
      return
    }
    setProdukLokal((lama) => lama.map((p) => (p.id_produk === id ? { ...p, stok_kg: nilai } : p)))
  }

  async function tandaiAlertDitindaklanjuti(id) {
    if (pakaiApi && token) {
      try {
        const upd = await tindakLanjutAlertAdminApi(token, id)
        setAlertApi((lama) =>
          lama.map((a) =>
            a.id_alert === id
              ? { ...a, status: upd.status, id_admin_penindak: upd.id_admin_penindak }
              : a,
          ),
        )
      } catch (err) {
        console.warn('Gagal memperbarui status alert.', err)
      }
      return
    }
    setAlertLokal((lama) =>
      lama.map((a) =>
        a.id_alert === id ? { ...a, status: 'DITINDAKLANJUTI', id_admin_penindak: admin?.id_admin ?? null } : a,
      ),
    )
  }

  async function simpanFaq(data) {
    if (pakaiApi && token) {
      const saved = data.id_faq
        ? await ubahFaqAdminApi(token, data.id_faq, data)
        : await tambahFaqAdminApi(token, data)
      setFaqApi((lama) =>
        data.id_faq ? lama.map((f) => (f.id_faq === saved.id_faq ? saved : f)) : [...lama, saved],
      )
      return
    }
    if (data.id_faq) {
      setFaqLokal((lama) => lama.map((f) => (f.id_faq === data.id_faq ? { ...f, ...data } : f)))
    } else {
      setFaqLokal((lama) => [...lama, { ...data, id_faq: Math.max(0, ...lama.map((f) => f.id_faq)) + 1 }])
    }
  }

  async function hapusFaq(id) {
    if (pakaiApi && token) {
      await hapusFaqAdminApi(token, id)
      setFaqApi((lama) => lama.filter((f) => f.id_faq !== id))
      return
    }
    setFaqLokal((lama) => lama.filter((f) => f.id_faq !== id))
  }

  async function ubahAktifFaq(id) {
    const target = faq.find((f) => f.id_faq === id)
    if (!target) return
    if (pakaiApi && token) {
      const saved = await ubahFaqAdminApi(token, id, { aktif: !target.aktif })
      setFaqApi((lama) => lama.map((f) => (f.id_faq === saved.id_faq ? saved : f)))
      return
    }
    setFaqLokal((lama) => lama.map((f) => (f.id_faq === id ? { ...f, aktif: !f.aktif } : f)))
  }

  return (
    <AdminContext.Provider
      value={{
        pesanan, cariPesananAdmin, ubahStatusPesanan, simulasiNotifikasiMidtrans,
        produk, stokTersedia, simpanProduk, hapusProduk, ubahStatusProduk, ubahStok,
        daftarAlert, tandaiAlertDitindaklanjuti,
        faq, simpanFaq, hapusFaq, ubahAktifFaq,
        muatSemuaAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  return useContext(AdminContext)
}
