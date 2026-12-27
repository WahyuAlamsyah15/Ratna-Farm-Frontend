import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ShoppingCart, CreditCard } from 'lucide-react'
import { useProduk } from '../context/ProdukContext'
import { useKeranjang } from '../context/KeranjangContext'
import { cekStok } from '../data/stok'
import { rupiah } from '../utils/format'
import GaleriProduk from '../components/Produk/GaleriProduk'
import PilihBerat from '../components/Produk/PilihBerat'
import EstimasiTotal from '../components/Produk/EstimasiTotal'
import PopupStok from '../components/Produk/PopupStok'

export default function DetailProduk() {
  const { slug } = useParams()
  const { cariProduk, memuat } = useProduk()
  const produk = cariProduk(slug)
  if (memuat && !produk) {
    return (
      <div className="bg-zumthor px-4 py-20 text-center font-inter text-sm text-mako">
        Memuat detail produk...
      </div>
    )
  }
  if (!produk?.detail) return <Navigate to="/produk" replace />
  return <DetailIsi produk={produk} />
}

function DetailIsi({ produk }) {
  const { slug, nama, detail } = produk
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { produk: semuaProduk } = useProduk()
  const { items, tambah } = useKeranjang()

  const semuaPaket = [...detail.eceran, ...detail.grosir]
  const kgDariUrl = Number(params.get('kg'))
  const kgAwal = semuaPaket.some((p) => p.kg === kgDariUrl)
    ? kgDariUrl
    : (detail.populer ?? semuaPaket[0]?.kg ?? 1)

  const [kg, setKg] = useState(kgAwal)
  const [jumlah, setJumlah] = useState(1)
  const [masalahStok, setMasalahStok] = useState(null)
  const [sedangProses, setSedangProses] = useState(false)
  const [galat, setGalat] = useState('')

  const paket = semuaPaket.find((p) => p.kg === kg) ?? semuaPaket[0]
  const total = paket.harga * jumlah
  const kgTotal = paket.kg * jumlah
  const perKg = Math.round(paket.harga / paket.kg)
  const ringkasan = `Paket ${paket.kg} KG (${jumlah}× ${paket.kg} KG) • ${detail.varian}`

  async function masukkan(tujuan) {
    if (sedangProses) return
    setGalat('')
    const hasilLokal = cekStok(
      [...items.map(({ slug: s, kg: k }) => ({ slug: s, kg: k })), { slug, kg: kgTotal }],
      semuaProduk,
    )
    if (!hasilLokal.valid) {
      setMasalahStok(hasilLokal.masalah)
      return
    }
    setSedangProses(true)
    const res = await tambah({
      id: paket.id_paket ? `${slug}#paket-${paket.id_paket}` : slug,
      idProduk: produk.id_produk,
      idPaket: paket.id_paket ?? null,
      slug,
      varian: detail.varian,
      hargaPerKg: perKg,
      kg: kgTotal,
    })
    setSedangProses(false)
    if (res && !res.ok) {
      if (res.masalah) setMasalahStok(res.masalah)
      else setGalat(res.pesan || 'Gagal menambahkan produk ke keranjang.')
      return
    }
    navigate(tujuan)
  }

  return (
    <div className="bg-zumthor pb-24 lg:pb-10">
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
        <Link to="/produk" aria-label="Kembali ke katalog" className="inline-flex text-zodiac">
          <ArrowLeft size={20} />
        </Link>

        {galat && (
          <p role="alert" className="mt-4 rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-semibold text-thunderbird">
            {galat}
          </p>
        )}

        <div className="mt-4 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <GaleriProduk nama={nama} galeri={detail.galeri} keunggulan={detail.keunggulan} />
          </div>

          <div className="space-y-4 lg:col-span-3">
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <h1 className="font-jakarta text-2xl font-extrabold text-zodiac">{nama}</h1>
              <p className="mt-2 font-inter text-xs leading-relaxed text-mako">
                {detail.pembuka}
                <strong className="font-bold text-zodiac">{detail.sorot}</strong>
                {detail.penutup}
              </p>
            </div>

            <PilihBerat
              eceran={detail.eceran}
              grosir={detail.grosir}
              populer={detail.populer}
              dipilih={paket.kg}
              onPilih={setKg}
              stokKg={produk.stok_tersedia_kg}
            />
            <EstimasiTotal
              total={total}
              perKg={perKg}
              ringkasan={ringkasan}
              jumlah={jumlah}
              onJumlah={setJumlah}
              sedangProses={sedangProses}
              onTambah={() => masukkan('/keranjang')}
              onBeli={() => masukkan('/checkout')}
            />
          </div>
        </div>
      </div>

      {/* Sticky bottom action bar khusus mobile */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2.5 border-t border-zumthor bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(16,45,90,0.08)] backdrop-blur-xs lg:hidden">
        <div className="min-w-0">
          <p className="font-inter text-[10px] text-mako">Total ({kgTotal} KG)</p>
          <p className="truncate font-jakarta text-base font-extrabold text-zodiac">{rupiah(total)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={sedangProses}
            onClick={() => masukkan('/keranjang')}
            aria-label="Tambah ke keranjang"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-zodiac bg-white text-zodiac active:scale-95 disabled:opacity-60"
          >
            <ShoppingCart size={17} />
          </button>
          <button
            type="button"
            disabled={sedangProses}
            onClick={() => masukkan('/checkout')}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-zodiac px-4 font-jakarta text-xs font-bold text-white shadow-md active:scale-[0.98] disabled:opacity-60"
          >
            <CreditCard size={14} />
            Beli Langsung
          </button>
        </div>
      </div>

      {masalahStok && <PopupStok masalah={masalahStok} onTutup={() => setMasalahStok(null)} />}
    </div>
  )
}
