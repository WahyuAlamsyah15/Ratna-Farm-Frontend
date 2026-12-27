import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, CircleCheck, Fish } from 'lucide-react'
import { useKeranjang } from '../../context/KeranjangContext'
import { useProduk } from '../../context/ProdukContext'
import { cekStok, isMarinasi } from '../../data/stok'
import PopupStok from './PopupStok'

const statusInfo = {
  tersedia: { label: 'Tersedia', warna: 'bg-chateau', tombol: null },
  musiman: { label: 'Musiman / Habis', warna: 'bg-thunderbird', tombol: 'Stok Habis' },
  restock: { label: 'Restocking', warna: 'bg-thunderbird', tombol: 'Stok Habis' },
}

const tombolPesan =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-zodiac px-5 py-2.5 font-jakarta text-xs font-bold text-white shadow-sm transition hover:brightness-125 active:scale-[0.98]'

export default function KartuProduk({ produk }) {
  const {
    slug, nama, image, status, label, meta, deskripsi,
    highlight = [], kuantitas, hargaLabel, harga, satuan,
  } = produk

  const tersedia = status === 'tersedia'
  const MetaIkon = meta.ikon
  const [dipilih, setDipilih] = useState(kuantitas?.[0])
  const [masalahStok, setMasalahStok] = useState(null)
  const [memproses, setMemproses] = useState(false)

  const navigate = useNavigate()
  const { produk: semuaProduk } = useProduk()
  const { items, tambah } = useKeranjang()

  const preorder = tersedia && isMarinasi(slug, semuaProduk)
  const info = preorder ? { label: 'Pre-Order', warna: 'bg-pelorous' } : statusInfo[status]

  function kgDariPilihan(labelPilihan) {
    if (!labelPilihan) return null
    if (/grosir/i.test(labelPilihan)) return 20
    const m = String(labelPilihan).match(/(\d+(?:\.\d+)?)/)
    return m ? Number(m[1]) : null
  }
  const kgAwal = kgDariPilihan(dipilih)
  const tautanDetail = kgAwal ? `/produk/${slug}?kg=${kgAwal}` : `/produk/${slug}`

  async function pesanLangsung() {
    if (memproses) return
    const hasil = cekStok(
      [...items.map(({ slug: s, kg }) => ({ slug: s, kg })), { slug, kg: 1 }],
      semuaProduk,
    )
    if (!hasil.valid) {
      setMasalahStok(hasil.masalah)
      return
    }
    setMemproses(true)
    const res = await tambah({
      id: slug,
      idProduk: produk.id_produk,
      idPaket: null,
      slug,
      varian: produk.varianKeranjang || (preorder ? 'Ready to Cook (Marinasi)' : 'Ikan Segar'),
      hargaPerKg: harga,
      kg: 1,
    })
    setMemproses(false)
    if (res && !res.ok && res.masalah) {
      setMasalahStok(res.masalah)
      return
    }
    navigate('/keranjang')
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zodiac/5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zumthor">
        {image ? (
          <img
            src={image}
            alt={nama}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${tersedia ? '' : 'grayscale'}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zodiac/25">
            <Fish size={44} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/45 to-transparent" />
        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 font-jakarta text-[11px] font-extrabold text-white shadow-md ring-2 ring-white ${info.warna}`}
        >
          {info.label}
        </span>
        {label && (
          <span className="absolute right-3 top-3 rounded-full bg-zodiac px-3 py-1 font-jakarta text-[11px] font-extrabold text-white shadow-md ring-2 ring-white">
            {label}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-jakarta text-base font-extrabold leading-snug text-zodiac">{nama}</h3>

        <p className="mt-1.5 flex items-center gap-1.5 font-inter text-xs font-medium text-zodiac/90">
          <MetaIkon size={13} className="shrink-0 text-pelorous" />
          {meta.teks}
        </p>

        <p className="mt-2 line-clamp-3 font-inter text-xs leading-relaxed text-mako">
          {deskripsi}
        </p>

        {highlight.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {highlight.map((teks) => (
              <p
                key={teks}
                className="flex items-start gap-2 rounded-xl bg-zumthor/70 px-3 py-2 font-jakarta text-[11px] font-semibold text-zodiac"
              >
                <CircleCheck size={14} className="mt-0.5 shrink-0 text-pelorous" />
                {teks}
              </p>
            ))}
          </div>
        )}

        {kuantitas && (
          <div className="mt-3.5">
            <p className="font-jakarta text-[10px] font-bold uppercase tracking-wide text-mako">
              Pilih Kuantitas Cepat:
            </p>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {kuantitas.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDipilih(k)}
                  className={`rounded-lg py-2 font-jakarta text-[11px] font-bold transition ${
                    k === dipilih
                      ? 'bg-zodiac text-white shadow-xs'
                      : 'bg-zumthor text-zodiac hover:bg-pelorous/15'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-zumthor pt-4">
            <div>
              <p className="font-jakarta text-[10px] font-bold uppercase tracking-wide text-mako">
                {hargaLabel}
              </p>
              <p className="leading-tight">
                <span className="font-jakarta text-lg font-extrabold text-zodiac">
                  Rp {harga.toLocaleString('id-ID')}
                </span>{' '}
                <span className="font-inter text-[11px] text-mako">{satuan}</span>
              </p>
            </div>

            {!tersedia ? (
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-xl bg-zumthor px-4 py-2.5 font-jakarta text-xs font-bold text-mako"
              >
                {statusInfo[status].tombol}
              </button>
            ) : produk.detail ? (
              <Link to={tautanDetail} className={tombolPesan}>
                <ShoppingBag size={14} />
                Pilih Berat
              </Link>
            ) : (
              <button
                type="button"
                onClick={pesanLangsung}
                disabled={memproses}
                className={`${tombolPesan} disabled:opacity-60`}
              >
                <ShoppingBag size={14} />
                {memproses ? 'Memuat...' : 'Pesan'}
              </button>
            )}
          </div>
        </div>
      </div>

      {masalahStok && <PopupStok masalah={masalahStok} onTutup={() => setMasalahStok(null)} />}
    </article>
  )
}
