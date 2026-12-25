import { Search, Radar, X } from 'lucide-react'

export default function FormCari({ nilai, onNilai, onCari, contoh = [], onContoh, labelContoh = 'Terakhir Dilacak:' }) {
  return (
    <form onSubmit={onCari} className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-pelorous" />
          <input
            value={nilai}
            onChange={(e) => onNilai(e.target.value)}
            placeholder="Masukkan ID pesanan, contoh RF-20261225-DEMO01"
            className="w-full rounded-xl bg-zumthor/60 py-3 pl-10 pr-9 font-inter text-sm text-zodiac outline-none placeholder:text-mako/60 focus:bg-white focus:ring-2 focus:ring-pelorous"
          />
          {nilai && (
            <button
              type="button"
              aria-label="Hapus kode pesanan"
              onClick={() => onNilai('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-mako hover:bg-zumthor hover:text-zodiac"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-xl bg-zodiac px-6 py-3 font-jakarta text-xs font-bold text-white shadow-md transition hover:brightness-125"
        >
          <Radar size={15} />
          Lacak Pesanan
        </button>
      </div>

      {contoh.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-jakarta text-[10px] font-bold text-zodiac">{labelContoh}</span>
          {contoh.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onContoh(k)}
              className="rounded-md bg-zumthor px-2.5 py-1 font-inter text-[11px] font-semibold text-zodiac transition hover:bg-pelorous/20"
            >
              #{k}
            </button>
          ))}
        </div>
      )}
    </form>
  )
}
