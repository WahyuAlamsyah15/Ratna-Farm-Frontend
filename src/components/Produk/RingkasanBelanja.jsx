import { Link } from 'react-router-dom'
import { ArrowRight, Info } from 'lucide-react'
import { useKeranjang } from '../../context/KeranjangContext'
import { useProduk } from '../../context/ProdukContext'
import { adaPreorder } from '../../data/stok'
import { fmtKg, rupiah } from '../../utils/format'
import CatatanPreorder from './CatatanPreorder'

export default function RingkasanBelanja() {
  const { items, itemsTerpilih, subtotalTerpilih } = useKeranjang()
  const { produk } = useProduk()
  const tidakAdaDipilih = itemsTerpilih.length === 0
  const kgTotal = itemsTerpilih.reduce((sum, i) => sum + Number(i.kg || 0), 0)

  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-jakarta text-lg font-extrabold text-zodiac">Ringkasan Belanja</h2>

        <dl className="mt-5 space-y-3 font-inter text-xs text-mako">
          <div className="flex justify-between">
            <dt>
              Subtotal ({itemsTerpilih.length} item{kgTotal > 0 ? ` · ${fmtKg(kgTotal)} KG` : ''})
            </dt>
            <dd className="font-jakarta font-bold text-zodiac">{rupiah(subtotalTerpilih)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="flex items-center gap-1">
              Ongkos Kirim
              <Info size={12} className="text-pelorous" />
            </dt>
            <dd className="text-right text-[11px] text-mako">Dihitung saat checkout (sesuai jarak)</dd>
          </div>
        </dl>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-zumthor pt-5">
          <span className="font-jakarta text-xs font-bold text-zodiac">Estimasi Total</span>
          <span className="font-jakarta text-3xl font-extrabold text-zodiac">
            {rupiah(subtotalTerpilih)}
          </span>
        </div>
        <p className="mt-1 text-right font-inter text-[10px] text-mako">Belum termasuk ongkos kirim</p>

        {adaPreorder(itemsTerpilih, produk) && <CatatanPreorder className="mt-4" />}

        {tidakAdaDipilih ? (
          <span className="mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-zumthor px-4 py-3 font-jakarta text-xs font-bold text-mako">
            {items.length === 0
              ? 'Keranjang Masih Kosong'
              : 'Pilih minimal 1 item untuk checkout'}
          </span>
        ) : (
          <Link
            to="/checkout"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white shadow-md transition hover:brightness-125"
          >
            Checkout ({itemsTerpilih.length} Item)
            <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </aside>
  )
}
