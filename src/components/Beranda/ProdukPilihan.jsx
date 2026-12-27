import { Link } from 'react-router-dom'
import { ArrowRight, Fish, RefreshCw, ShoppingBag } from 'lucide-react'
import { useProduk } from '../../context/ProdukContext'
import { rupiah } from '../../utils/format'

function KartuPilihan({ produk }) {
  const tersedia = produk.status === 'tersedia'
  const preorder = tersedia && produk.varian === 'MARINASI'
  const MetaIkon = produk.meta?.ikon

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zodiac/5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zumthor">
        {produk.image ? (
          <img
            src={produk.image}
            alt={produk.nama}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${tersedia ? '' : 'grayscale'}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zodiac/25">
            <Fish size={44} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/45 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-3 py-1 font-jakarta text-[11px] font-extrabold text-white shadow-md ring-2 ring-white ${
              !tersedia ? 'bg-thunderbird' : preorder ? 'bg-pelorous' : 'bg-chateau'
            }`}
          >
            {!tersedia ? 'Stok Habis' : preorder ? 'Pre-Order' : 'Tersedia'}
          </span>
          {produk.label && (
            <span className="rounded-full bg-zodiac px-3 py-1 font-jakarta text-[11px] font-extrabold text-white shadow-md ring-2 ring-white">
              {produk.label}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-jakarta text-base font-extrabold leading-snug text-zodiac">{produk.nama}</h3>
        {MetaIkon && produk.meta?.teks && (
          <p className="mt-1.5 flex items-center gap-1.5 font-inter text-xs font-medium text-zodiac/90">
            <MetaIkon size={13} className="shrink-0 text-pelorous" />
            <span>{produk.meta.teks}</span>
          </p>
        )}
        {produk.deskripsi && (
          <p className="mt-2 line-clamp-3 font-inter text-xs leading-relaxed text-mako">
            {produk.deskripsi}
          </p>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-zumthor pt-4">
            <div>
              <p className="font-jakarta text-[10px] font-bold uppercase tracking-wide text-mako">
                Harga
              </p>
              <p className="leading-tight">
                <span className="font-jakarta text-lg font-extrabold text-zodiac">
                  {rupiah(produk.harga)}
                </span>
                <span className="ml-1 font-inter text-[11px] text-mako">
                  {produk.satuan || '/ kg'}
                </span>
              </p>
            </div>

            {tersedia ? (
              <Link
                to={`/produk/${produk.slug}`}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-zodiac px-5 py-2.5 font-jakarta text-xs font-bold text-white shadow-sm transition hover:brightness-125 active:scale-[0.98]"
              >
                <ShoppingBag size={14} />
                Pilih Berat
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-xl bg-zumthor px-4 py-2.5 font-jakarta text-xs font-bold text-mako"
              >
                Habis
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export default function ProdukPilihan() {
  const { produk, memuat, galat, muatUlang } = useProduk()
  const tampil = [...produk]
    .sort((a, b) => Number(b.status === 'tersedia') - Number(a.status === 'tersedia'))
    .slice(0, 3)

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

        {memuat && tampil.length === 0 ? (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse overflow-hidden rounded-2xl bg-white p-5 shadow-sm">
                <div className="aspect-[16/10] w-full rounded-xl bg-zumthor" />
                <div className="mt-4 h-4 w-3/4 rounded bg-zumthor" />
                <div className="mt-2 h-3 w-full rounded bg-zumthor/80" />
                <div className="mt-6 h-9 w-full rounded-xl bg-zumthor" />
              </div>
            ))}
          </div>
        ) : galat && tampil.length === 0 ? (
          <div className="mt-7 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="font-inter text-sm text-thunderbird">{galat}</p>
            <button
              type="button"
              onClick={() => muatUlang()}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zodiac px-4 py-2 font-jakarta text-xs font-bold text-white hover:brightness-125"
            >
              <RefreshCw size={13} /> Muat Ulang
            </button>
          </div>
        ) : tampil.length === 0 ? (
          <p className="mt-7 rounded-2xl bg-white p-8 text-center font-inter text-sm text-mako shadow-sm">
            Belum ada produk yang tersedia di katalog saat ini.
          </p>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tampil.map((p) => (
              <KartuPilihan key={p.slug} produk={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
