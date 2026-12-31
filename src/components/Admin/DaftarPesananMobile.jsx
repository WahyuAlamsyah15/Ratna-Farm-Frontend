import { Link } from 'react-router-dom'
import { ChevronRight, Clock } from 'lucide-react'
import { rupiah } from '../../utils/format'
import { STATUS_PESANAN_LABEL, NADA_STATUS_PESANAN } from '../../data/adminData'
import { Lencana } from './ui'

const BAYAR_RINGKAS = {
  TERBAYAR: { label: 'Terbayar', teks: 'text-chateau', titik: 'bg-chateau' },
  BELUM_DIBAYAR: { label: 'Belum Bayar', teks: 'text-amber-700', titik: 'bg-amber-500' },
  GAGAL: { label: 'Gagal', teks: 'text-thunderbird', titik: 'bg-thunderbird' },
  DIKEMBALIKAN: { label: 'Dikembalikan', teks: 'text-mako', titik: 'bg-mako' },
}

function labelStatusPendek(p) {
  if (p.status_pesanan === 'DIKIRIM_SIAP_DIAMBIL') {
    return p.metode_terima === 'AMBIL_SENDIRI' ? 'Siap Diambil' : 'Dikirim'
  }
  return STATUS_PESANAN_LABEL[p.status_pesanan] ?? p.status_pesanan
}

export default function DaftarPesananMobile({ items }) {
  return (
    <ul className="space-y-2.5 md:hidden">
      {items.map((p) => {
        const bayar = BAYAR_RINGKAS[p.status_bayar] ?? BAYAR_RINGKAS.BELUM_DIBAYAR
        return (
          <li key={p.id_pesanan}>
            <Link
              to={`/admin/pesanan/${p.id_pesanan}`}
              className="block rounded-xl border border-zumthor bg-zumthor/25 p-3.5 transition hover:border-pelorous/40 active:bg-zumthor/60"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 truncate font-jakarta text-sm font-bold text-zodiac">
                  {p.nama_penerima}
                </p>
                <div className="flex shrink-0 items-center gap-1">
                  <p className="font-jakarta text-sm font-extrabold tabular-nums text-zodiac">
                    {rupiah(p.total)}
                  </p>
                  <ChevronRight size={16} className="text-mako/50" />
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-inter text-xs text-mako">#{p.id_pesanan}</p>
                  <p className={`mt-0.5 flex items-center gap-1.5 font-inter text-[11px] font-semibold ${bayar.teks}`}>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${bayar.titik}`} />
                    {bayar.label}
                    {p.is_preorder && (
                      <span className="ml-1 inline-flex items-center gap-0.5 text-pelorous">
                        · <Clock size={10} /> PO
                      </span>
                    )}
                  </p>
                </div>
                <Lencana tone={NADA_STATUS_PESANAN[p.status_pesanan]}>
                  {labelStatusPendek(p)}
                </Lencana>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
