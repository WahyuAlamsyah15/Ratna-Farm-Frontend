import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Package } from 'lucide-react'
import logo from '../assets/logo.png'
import { daftarProduk as katalogDasar } from '../data/produk'
import { ambilDaftarProduk, pakaiApi } from '../utils/api'

const ProdukContext = createContext(null)

// Hanya membangun produk yang benar-benar ada di database API.
// katalogDasar dipakai semata-mata sebagai pelengkap metadata tampilan (ikon/highlight/foto cadangan) bila slug cocok.
function bangunProdukDariApi(apiList) {
  return apiList.map((api) => {
    const template = katalogDasar.find((p) => p.slug === api.slug)
    const isi = Object.fromEntries(
      Object.entries(api).filter(([, v]) => v !== undefined && v !== null),
    )
    const hargaDasar = Number(api.harga ?? 0)
    const eceranApi = (api.paket_harga || []).filter((pk) => pk.jenis === 'ECERAN')
    const grosirApi = (api.paket_harga || []).filter((pk) => pk.jenis === 'GROSIR')
    const eceran =
      eceranApi.length > 0
        ? eceranApi
        : [1, 2, 5].map((kg) => ({ kg, harga: Math.round(kg * hargaDasar) }))
    const grosir = grosirApi
    const fotoUtama = api.image || template?.image || undefined
    const galeri = api.image
      ? [api.image]
      : template?.detail?.galeri?.length
        ? template.detail.galeri
        : fotoUtama
          ? [fotoUtama]
          : [logo]

    return {
      ...(template || {}),
      kategori: api.kategori || template?.kategori || 'lainnya',
      status: api.status || 'tersedia',
      meta: template?.meta ?? {
        ikon: Package,
        teks: api.varian === 'MARINASI' ? `Pre-Order ${api.lama_po_hari || 1} hari` : 'Dijual per kg',
      },
      deskripsi: api.deskripsi ?? template?.deskripsi ?? '',
      highlight: template?.highlight ?? [],
      hargaLabel: template?.hargaLabel ?? 'Harga',
      satuan: template?.satuan ?? '/ kg',
      ...isi,
      image: fotoUtama,
      detail: {
        pembuka: api.deskripsi || template?.detail?.pembuka || '',
        sorot: api.deskripsi ? '' : (template?.detail?.sorot ?? ''),
        penutup: api.deskripsi ? '' : (template?.detail?.penutup ?? ''),
        galeri,
        keunggulan: template?.detail?.keunggulan ?? [],
        eceran,
        grosir,
        populer: eceran[0]?.kg ?? grosir[0]?.kg ?? 1,
        varian:
          template?.detail?.varian ??
          (api.varian === 'MARINASI' ? 'Marinasi (Pre-Order)' : 'Ikan Segar'),
      },
    }
  })
}

export function ProdukProvider({ children }) {
  const [produk, setProduk] = useState([])
  const [memuat, setMemuat] = useState(pakaiApi)
  const [galat, setGalat] = useState(
    pakaiApi ? '' : 'Server backend (VITE_API_URL) belum terkonfigurasi.',
  )

  const muatUlang = useCallback(async (signal) => {
    if (!pakaiApi) {
      setProduk([])
      setMemuat(false)
      setGalat('Server backend (VITE_API_URL) belum terkonfigurasi.')
      return
    }
    setMemuat(true)
    setGalat('')
    try {
      const apiList = await ambilDaftarProduk(signal)
      setProduk(bangunProdukDariApi(apiList))
    } catch (err) {
      if (err.name !== 'AbortError') {
        setProduk([])
        setGalat(err.message || 'Gagal memuat katalog produk dari server.')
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
    <ProdukContext.Provider value={{ produk, memuat, galat, muatUlang, cariProduk }}>
      {children}
    </ProdukContext.Provider>
  )
}

export function useProduk() {
  return useContext(ProdukContext)
}
