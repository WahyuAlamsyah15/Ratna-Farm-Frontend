import { useState } from 'react'
import { LayoutGrid, Fish, ChefHat, RefreshCw } from 'lucide-react'
import { useProduk } from '../../context/ProdukContext'
import FilterBar from './FilterBar'
import KartuProduk from './KartuProduk'

const kategoriDasar = [
  { id: 'semua', label: 'Semua Produk', icon: LayoutGrid },
  { id: 'fresh', label: 'Nila Fresh Segar', icon: Fish },
  { id: 'marinasi', label: 'Nila Marinasi', icon: ChefHat },
]

export default function KatalogProduk() {
  const { produk: daftarProduk, memuat, galat, muatUlang } = useProduk()
  const [search, setSearch] = useState('')
  const [kategori, setKategori] = useState('semua')
  const [urutan, setUrutan] = useState('rekomendasi')

  const kategoriList = kategoriDasar.map((k) => ({
    ...k,
    jumlah:
      k.id === 'semua'
        ? daftarProduk.length
        : daftarProduk.filter((p) => p.kategori === k.id).length,
  }))

  const tampil = daftarProduk
    .filter((p) => kategori === 'semua' || p.kategori === kategori)
    .filter((p) => `${p.nama} ${p.deskripsi}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (urutan === 'termurah') return a.harga - b.harga
      if (urutan === 'termahal') return b.harga - a.harga
      return 0
    })

  return (
    <section className="px-4 pb-10 md:px-8">
      <div className="mx-auto max-w-7xl">
        <FilterBar
          search={search}
          onSearch={setSearch}
          kategoriList={kategoriList}
          kategori={kategori}
          onKategori={setKategori}
          urutan={urutan}
          onUrutan={setUrutan}
          jumlah={tampil.length}
        />

        {memuat && daftarProduk.length === 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse overflow-hidden rounded-2xl bg-white p-5 shadow-sm">
                <div className="aspect-[16/10] w-full rounded-xl bg-zumthor" />
                <div className="mt-4 h-4 w-3/4 rounded bg-zumthor" />
                <div className="mt-2 h-3 w-full rounded bg-zumthor/80" />
                <div className="mt-6 h-10 w-full rounded-xl bg-zumthor" />
              </div>
            ))}
          </div>
        ) : galat && daftarProduk.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="font-inter text-sm text-thunderbird">{galat}</p>
            <button
              type="button"
              onClick={() => muatUlang()}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zodiac px-4 py-2 font-jakarta text-xs font-bold text-white hover:brightness-125"
            >
              <RefreshCw size={13} /> Muat Ulang Katalog
            </button>
          </div>
        ) : tampil.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tampil.map((p) => (
              <KartuProduk key={p.slug} produk={p} />
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-2xl bg-white p-8 text-center font-inter text-sm text-mako shadow-sm">
            {daftarProduk.length === 0
              ? 'Belum ada produk di katalog saat ini.'
              : 'Produk yang dicari tidak ditemukan.'}
          </p>
        )}
      </div>
    </section>
  )
}