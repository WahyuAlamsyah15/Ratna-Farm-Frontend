import { Scale } from 'lucide-react'
import { fmtKg, rupiah } from '../../utils/format'

function TombolPaket({ paket, aktif, populer, onPilih }) {
  return (
    <button
      type="button"
      onClick={() => onPilih(paket.kg)}
      className={`relative rounded-xl px-3 py-2.5 text-left transition ${
        aktif
          ? 'bg-zodiac text-white shadow-sm ring-2 ring-zodiac ring-offset-1'
          : 'bg-zumthor/70 text-zodiac hover:bg-zumthor'
      }`}
    >
      {populer && (
        <span className="absolute -top-2 right-2 rounded bg-pelorous px-1.5 py-0.5 font-jakarta text-[8px] font-bold text-white shadow-xs">
          Paling Populer
        </span>
      )}
      <p className="font-jakarta text-xs font-extrabold">{paket.kg} KG</p>
      <p className={`font-inter text-[10px] ${aktif ? 'text-white/85' : 'text-mako'}`}>
        {rupiah(paket.harga)}
      </p>
    </button>
  )
}

function Kelompok({ judul, daftar, dipilih, populer, onPilih }) {
  if (!daftar || daftar.length === 0) return null
  return (
    <div className="mt-4">
      <p className="font-jakarta text-[9px] font-bold uppercase tracking-wide text-mako">{judul}</p>
      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {daftar.map((p) => (
          <TombolPaket
            key={p.kg}
            paket={p}
            aktif={p.kg === dipilih}
            populer={p.kg === populer}
            onPilih={onPilih}
          />
        ))}
      </div>
    </div>
  )
}

export default function PilihBerat({ eceran, grosir, populer, dipilih, onPilih, stokKg }) {
  const adaStokAngka = stokKg != null && Number.isFinite(Number(stokKg))
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-jakarta text-sm font-extrabold text-zodiac">
          <Scale size={16} className="text-pelorous" />
          Pilih Paket Berat
        </h2>
        <div className="flex items-center gap-2">
          {adaStokAngka && (
            <span
              className={`rounded-full px-2.5 py-0.5 font-jakarta text-[10px] font-bold ${
                Number(stokKg) > 0
                  ? 'bg-chateau/15 text-chateau'
                  : 'bg-thunderbird/10 text-thunderbird'
              }`}
            >
              {Number(stokKg) > 0 ? `Stok tersedia: ${fmtKg(stokKg)} kg` : 'Stok habis'}
            </span>
          )}
          <span className="hidden font-inter text-[10px] font-semibold text-pelorous sm:inline">
            Timbangan Akurat
          </span>
        </div>
      </div>

      <Kelompok judul="Eceran" daftar={eceran} dipilih={dipilih} populer={populer} onPilih={onPilih} />
      <Kelompok judul="Grosir & Resto" daftar={grosir} dipilih={dipilih} populer={populer} onPilih={onPilih} />
    </div>
  )
}
