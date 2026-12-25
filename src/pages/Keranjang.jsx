import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useKeranjang } from '../context/KeranjangContext'
import { rupiah } from '../utils/format'
import TabelKeranjang from '../components/Produk/TabelKeranjang'
import FaqPesanan from '../components/Produk/FaqPesanan'
import RingkasanBelanja from '../components/Produk/RingkasanBelanja'

export default function Keranjang() {
  const { items, itemsTerpilih, subtotalTerpilih } = useKeranjang()

  return (
    <div className="bg-zumthor pb-24 lg:pb-10">
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
        <Link to="/produk" aria-label="Kembali ke katalog" className="inline-flex text-zodiac">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="mt-3 font-jakarta text-2xl font-extrabold text-zodiac sm:text-3xl md:text-4xl">
          Keranjang Ikan
        </h1>
        <p className="mt-1.5 max-w-xl font-inter text-xs leading-relaxed text-mako sm:text-sm">
          Centang item yang ingin di-checkout, ubah paket atau berat kapan saja, dan nikmati
          pasokan segar langsung dari kolam bioflok Ratna Farm.
        </p>

        <div className="mt-6 grid items-start gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <TabelKeranjang />
            <FaqPesanan />
          </div>
          <RingkasanBelanja />
        </div>
      </div>

      {/* Sticky mobile checkout bar agar mudah dijangkau satu tangan */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-zumthor bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(16,45,90,0.08)] backdrop-blur-xs lg:hidden">
          <div>
            <p className="font-inter text-[10px] text-mako">
              Total ({itemsTerpilih.length} dipilih)
            </p>
            <p className="font-jakarta text-lg font-extrabold text-zodiac">
              {rupiah(subtotalTerpilih)}
            </p>
          </div>
          {itemsTerpilih.length > 0 ? (
            <Link
              to="/checkout"
              className="inline-flex items-center gap-1.5 rounded-xl bg-zodiac px-5 py-3 font-jakarta text-xs font-bold text-white shadow-md active:scale-[0.98]"
            >
              Checkout ({itemsTerpilih.length})
              <ArrowRight size={14} />
            </Link>
          ) : (
            <span className="rounded-xl bg-zumthor px-4 py-3 font-jakarta text-xs font-bold text-mako">
              Pilih item dulu
            </span>
          )}
        </div>
      )}
    </div>
  )
}
