import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Package } from 'lucide-react'
import { daftarProduk as katalogDasar } from '../data/produk'
import { ambilDaftarProduk, pakaiApi } from '../utils/api'

const ProdukContext = createContext(null)

// Menggabungkan data server (termasuk stok_tersedia_kg & paket_harga) dengan metadata tampilan lokal
function gabungProduk(apiList) {
  const hasil = katalogDasar.map((p) => ({
    ...p,
    detail: p.detail
      ? {
          ...p.detail,
          eceran: p.detail.eceran.map((e) => ({ ...e })),
          grosir: p.detail.grosir.map((g) => ({ ...g })),
        }
      : undefined,
  }))

  for (const api of apiList) {
    const isi = Object.fromEntries(
      Object.entries(api).filter(([, v]) => v !== undefined && v !== null),
    )
    const idx = hasil.findIndex((p) => p.slug === api.slug)
    const eceranApi = (api.paket_harga || []).filter((pk) => pk.jenis === 'ECERAN')
    const grosirApi = (api.paket_harga || []).filter((pk) => pk.jenis === 'GROSIR')

    if (idx !== -1) {
      const lokal = { ...hasil[idx], ...isi }
      if (lokal.detail) {
        const eceran =
          eceranApi.length > 0
            ? eceranApi
            : api.harga != null
              ? lokal.detail.eceran.map(({ kg }) => ({ kg, harga: kg * api.harga }))
              : lokal.detail.eceran
        const grosir = grosirApi.length > 0 ? grosirApi : lokal.detail.grosir
        lokal.detail = {
          ...lokal.detail,
          eceran,
          grosir,
          populer: eceran.some((e) => e.kg === lokal.detail.populer)
            ? lokal.detail.populer
            : (eceran[0]?.kg ?? grosir[0]?.kg ?? 1),
        }
      }
      hasil[idx] = lokal
    } else {
      const punyaPaket = eceranApi.length > 0 || grosirApi.length > 0
      hasil.push({
        kategori: 'lainnya',
        status: 'tersedia',
        meta: { ikon: Package, teks: 'Dijual per kg' },
        deskripsi: '',
        highlight: [],
        hargaLabel: 'Harga',
        satuan: '/ kg',
        ...(punyaPaket
          ? {
              detail: {
                pembuka: api.deskripsi || '',
                sorot: '',
                penutup: '',
                galeri: api.image ? [api.image] : [],
                keunggulan: [],
                eceran: eceranApi,
                grosir: grosirApi,
                populer: eceranApi[0]?.kg ?? grosirApi[0]?.kg ?? 1,
                varian: api.varian === 'MARINASI' ? 'Marinasi (Pre-Order)' : 'Ikan Segar',
              },
            }
          : {}),
        ...isi,
      })
    }
  }
  return hasil
}

export function ProdukProvider({ children }) {
  const [produk, setProduk] = useState(katalogDasar)
  const [memuat, setMemuat] = useState(pakaiApi)

  const muatUlang = useCallback(async (signal) => {
    if (!pakaiApi) return
    setMemuat(true)
    try {
      const apiList = await ambilDaftarProduk(signal)
      setProduk(gabungProduk(apiList))
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.warn('Gagal memuat produk dari BE_V2, memakai data lokal.', err)
      }
    } finally {
      setMemuat(false)
    }
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    muatUlang(ctrl.signal)
    return () => ctrl.abort()
  }, [muatUlang])

  const cariProduk = useCallback(
    (slug) => produk.find((p) => p.slug === slug),
    [produk],
  )

  return (
    <ProdukContext.Provider value={{ produk, memuat, muatUlang, cariProduk }}>
      {children}
    </ProdukContext.Provider>
  )
}

export function useProduk() {
  return useContext(ProdukContext)
}
