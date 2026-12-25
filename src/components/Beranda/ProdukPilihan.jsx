import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, ShoppingBag, Ruler, CircleCheck, Package, Flame, Snowflake,
} from 'lucide-react'
import { useKeranjang } from '../../context/KeranjangContext'
import { useProduk } from '../../context/ProdukContext'
import { cekStok } from '../../data/stok'
import { rupiah } from '../../utils/format'
import PopupStok from '../Produk/PopupStok'
import nilaSegar from '../../assets/produk/produk-nila-segar.jpg'
import marinasiOriginal from '../../assets/produk/produk-marinasi-original.jpg'
import marinasiPedas from '../../assets/produk/produk-marinasi-pedas.jpg'

const produkPilihan = [
  {
    slug: 'nila-merah-fresh',
    image: nilaSegar,
    bestSeller: true,
    title: 'Ikan Nila Merah Fresh (Hidup / Bersih)',
    desc: 'Dipanen segar seketika. Sisik berkilau, insang merah cerah alami, daging kenyal padat tanpa aroma lumpur.',
    fitur: [
      { icon: Ruler, text: 'Ukuran 3-4 ekor/kg atau 4-5 ekor/kg' },
      { icon: CircleCheck, text: 'Pilihan: Ikan hidup atau dibersihkan isi perut' },
    ],
  },
  {
    slug: 'nila-marinasi-original',
    image: marinasiOriginal,
    preorder: true,
    title: 'Nila Marinasi Bumbu Original',
    desc: 'Olahan praktis siap saji dengan rendaman bumbu kuning rempah Nusantara alami tanpa pengawet sintetik.',
    fitur: [
      { icon: CircleCheck, text: 'Rempah lengkuas, ketumbar & kunyit murni' },
      { icon: Package, text: 'Kemasan higienis vacuum sealed kedap udara' },
    ],
  },
  {
    slug: 'nila-marinasi-pedas-gurih',
    image: marinasiPedas,
    preorder: true,
    title: 'Nila Marinasi Pedas Gurih',
    desc: 'Racikan cabai segar terpilih dan rempah harum yang meresap sempurna hingga ke serat daging ikan.',
    fitur: [
      { icon: Flame, text: 'Sensasi pedas gurih sedap beraroma daun jeruk' },
      { icon: Snowflake, text: 'Tahan disimpan di freezer beku hingga 2 bulan' },
    ],
  },
]

function KartuPilihan({ slug, image, bestSeller, preorder, title, desc, fitur }) {
  const navigate = useNavigate()
  const { produk: semuaProduk, cariProduk } = useProduk()
  const { items, tambah } = useKeranjang()
  const [masalahStok, setMasalahStok] = useState(null)
  const [memproses, setMemproses] = useState(false)

  const data = cariProduk(slug)
  const harga = data?.harga
  const tersedia = !data || data.status === 'tersedia'

  async function beli() {
    if (memproses || !tersedia) return
    if (data?.detail) {
      navigate(`/produk/${slug}`)
      return
    }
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
      idProduk: data?.id_produk,
      idPaket: null,
      slug,
      varian: data?.varianKeranjang || 'Ready to Cook (Marinasi)',
      hargaPerKg: data?.harga ?? 45000,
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
        <img
          src={data?.image || image}
          alt={title}
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${tersedia ? '' : 'grayscale'}`}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/45 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-3 py-1 font-jakarta text-[11px] font-extrabold text-white shadow-md ring-2 ring-white ${
              !tersedia ? 'bg-thunderbird' : preorder ? 'bg-pelorous' : 'bg-chateau'
            }`}
          >
            {!tersedia ? 'Stok Habis' : preorder ? 'Pre-Order' : 'Tersedia'}
          </span>
          {bestSeller && (
            <span className="rounded-full bg-zodiac px-3 py-1 font-jakarta text-[11px] font-extrabold text-white shadow-md ring-2 ring-white">
              Best Seller
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-jakarta text-base font-extrabold leading-snug text-zodiac">{title}</h3>
        <p className="mt-2 font-inter text-xs leading-relaxed text-mako">{desc}</p>

        <ul className="mt-3.5 space-y-2">
          {fitur.map((f) => (
            <li key={f.text} className="flex items-start gap-2 font-inter text-xs text-zodiac">
              <f.icon size={14} className="mt-0.5 shrink-0 text-pelorous" />
              <span>{f.text}</span>
            </li>
          ))}
        </ul>

        {/* Footer kartu rapi: harga di kiri, tombol Pesan sejajar di kanan */}
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-zumthor pt-4">
            <div>
              <p className="font-jakarta text-[10px] font-bold uppercase tracking-wide text-mako">
                Harga
              </p>
              <p className="leading-tight">
                <span className="font-jakarta text-lg font-extrabold text-zodiac">
                  {harga != null ? rupiah(harga) : 'Lihat detail'}
                </span>
                {harga != null && (
                  <span className="ml-1 font-inter text-[11px] text-mako">/ kg</span>
                )}
              </p>
            </div>

            <button
              type="button"
              disabled={!tersedia || memproses}
              onClick={beli}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-zodiac px-5 py-2.5 font-jakarta text-xs font-bold text-white shadow-sm transition hover:brightness-125 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zumthor disabled:text-mako disabled:shadow-none"
            >
              <ShoppingBag size={14} />
              {!tersedia ? 'Habis' : memproses ? 'Memuat...' : data?.detail ? 'Pilih Berat' : 'Pesan'}
            </button>
          </div>
        </div>
      </div>

      {masalahStok && <PopupStok masalah={masalahStok} onTutup={() => setMasalahStok(null)} />}
    </article>
  )
}

export default function ProdukPilihan() {
  return (
    <section id="produk" className="bg-zumthor py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="font-jakarta text-xs font-bold uppercase tracking-wide text-pelorous">
              Produk Pilihan
            </p>
            <h2 className="mt-1 font-jakarta text-2xl font-extrabold text-zodiac md:text-3xl">
              Pilihan Ikan Nila Segar Berkualitas
            </h2>
            <p className="mt-2 font-inter text-sm text-mako">
              Dipanen langsung dari kolam saat Anda pesan — higienis, segar murni, dan siap olah.
            </p>
          </div>

          <Link
            to="/produk"
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 font-jakarta text-xs font-bold text-zodiac shadow-xs transition hover:bg-zodiac hover:text-white"
          >
            Lihat Semua Produk
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {produkPilihan.map((p) => (
            <KartuPilihan key={p.slug} {...p} />
          ))}
        </div>
      </div>
    </section>
  )
}
