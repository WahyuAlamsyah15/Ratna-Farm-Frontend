import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, SearchX } from 'lucide-react'
import { ambilPesananApi, pakaiApi } from '../utils/api'
import FormCari from '../components/Lacak/FormCari'
import HasilPelacakan from '../components/Lacak/HasilPelacakan'
import BantuanKendala from '../components/Lacak/BantuanKendala'

const KUNCI_TERAKHIR = 'ratna-farm-lacak-terakhir'

function bacaTerakhir() {
  try {
    const arr = JSON.parse(localStorage.getItem(KUNCI_TERAKHIR))
    return Array.isArray(arr) ? arr.slice(0, 3) : []
  } catch {
    return []
  }
}

export default function LacakPesanan() {
  const [params, setParams] = useSearchParams()

  const kode = params.get('kode') ?? ''
  const [nilai, setNilai] = useState(kode ? `#${kode}` : '')

  useEffect(() => {
    setNilai(kode ? `#${kode}` : '')
  }, [kode])
  const [pesananApi, setPesananApi] = useState(null)
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState('')
  const [riwayatKode, setRiwayatKode] = useState(bacaTerakhir)

  const simpanRiwayat = useCallback((k) => {
    setRiwayatKode((lama) => {
      const baru = [k, ...lama.filter((x) => x !== k)].slice(0, 3)
      localStorage.setItem(KUNCI_TERAKHIR, JSON.stringify(baru))
      return baru
    })
  }, [])

  const muatPesanan = useCallback(
    (signal) => {
      if (!kode) {
        setPesananApi(null)
        setGalat('')
        return
      }
      if (!pakaiApi) {
        setPesananApi(null)
        setGalat('Server backend (VITE_API_URL) belum terkonfigurasi.')
        return
      }
      setMemuat(true)
      setGalat('')
      ambilPesananApi(kode, signal)
        .then((d) => {
          setPesananApi(d)
          if (d?.kode) simpanRiwayat(d.kode)
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            setPesananApi(null)
            setGalat(err.message || 'Tidak dapat terhubung ke server backend.')
          }
        })
        .finally(() => setMemuat(false))
    },
    [kode, simpanRiwayat],
  )

  useEffect(() => {
    const ctrl = new AbortController()
    muatPesanan(ctrl.signal)
    return () => ctrl.abort()
  }, [muatPesanan])

  const pesanan = kode ? pesananApi : null

  function cari(e) {
    e.preventDefault()
    const bersih = nilai.trim().replace('#', '').toUpperCase()
    if (bersih) setParams({ kode: bersih })
  }

  function pakaiContoh(k) {
    setNilai(`#${k}`)
    setParams({ kode: k })
  }

  return (
    <div className="min-h-[70vh] bg-zumthor">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <Link to="/produk" aria-label="Kembali ke katalog" className="inline-flex text-zodiac">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="mt-3 font-jakarta text-4xl font-extrabold text-zodiac md:text-5xl">
          Lacak Pesanan
        </h1>
        <p className="mt-2 max-w-md font-inter text-sm leading-relaxed text-mako">
          Transparansi penuh dari kolam biofloc hingga pintu Anda. Pantau pengiriman, dan status
          panen secara akurat.
        </p>

        <div className="mt-6">
          <FormCari
            nilai={nilai}
            onNilai={setNilai}
            onCari={cari}
            contoh={riwayatKode}
            onContoh={pakaiContoh}
            labelContoh="Terakhir Dilacak:"
          />
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          {memuat && (
            <div className="animate-pulse space-y-4 rounded-2xl bg-white p-6 shadow-sm">
              <div className="h-4 w-24 rounded bg-zumthor" />
              <div className="h-8 w-56 rounded bg-zumthor" />
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="h-14 rounded-xl bg-zumthor" />
                <div className="h-14 rounded-xl bg-zumthor" />
              </div>
              <div className="h-24 rounded-xl bg-zumthor" />
            </div>
          )}
          {!memuat && galat && (
            <div
              role="alert"
              className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-white p-6 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="mt-0.5 shrink-0 text-thunderbird" />
                <div>
                  <p className="font-jakarta text-sm font-extrabold text-zodiac">
                    Tidak dapat terhubung ke server
                  </p>
                  <p className="mt-1 font-inter text-xs text-mako">{galat}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => muatPesanan()}
                className="rounded-lg bg-zodiac px-3 py-1.5 font-jakarta text-xs font-bold text-white"
              >
                Coba Lagi
              </button>
            </div>
          )}
          {!memuat && !galat && pesanan && (
            <HasilPelacakan pesanan={pesanan} onMuatUlang={() => muatPesanan()} />
          )}
          {!memuat && !galat && kode && !pesanan && (
            <div className="flex items-start gap-3 rounded-2xl bg-white p-6 shadow-sm">
              <SearchX size={20} className="mt-0.5 shrink-0 text-thunderbird" />
              <div>
                <p className="font-jakarta text-sm font-extrabold text-zodiac">
                  Pesanan #{kode} tidak ditemukan
                </p>
                <p className="mt-1 font-inter text-xs text-mako">
                  Periksa kembali kode pesanan Anda (pastikan tidak ada salah ketik) atau hubungi
                  pusat bantuan di samping.
                </p>
              </div>
            </div>
          )}
          <div className="lg:col-start-2 lg:row-start-1">
            <BantuanKendala />
          </div>
        </div>
      </div>
    </div>
  )
}
