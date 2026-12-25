import { Search, ChevronDown } from 'lucide-react'

export default function FilterBar({
  search,
  onSearch,
  kategoriList,
  kategori,
  onKategori,
  urutan,
  onUrutan,
  jumlah,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-3.5 shadow-sm lg:flex-row lg:items-center">
      <div className="relative w-full lg:w-64">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pelorous" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Cari ikan atau olahan (mis. marinasi)"
          className="w-full rounded-xl bg-zumthor/60 py-2.5 pl-10 pr-3 font-inter text-xs text-zodiac outline-none placeholder:text-mako/70 focus:bg-white focus:ring-2 focus:ring-pelorous"
        />
      </div>

      {/* Swipe horizontal halus di HP agar tidak menumpuk banyak baris */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 lg:pb-0">
        {kategoriList.map((k) => {
          const aktif = kategori === k.id
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => onKategori(k.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 font-jakarta text-xs font-semibold transition ${
                aktif ? 'bg-zodiac text-white shadow-xs' : 'bg-zumthor text-zodiac hover:bg-pelorous/20'
              }`}
            >
              <k.icon size={13} />
              {k.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  aktif ? 'bg-white/20 text-white' : 'bg-white text-zodiac'
                }`}
              >
                {k.jumlah}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-zumthor pt-2.5 lg:ml-auto lg:border-0 lg:pt-0">
        <span className="font-inter text-xs text-mako">
          {jumlah} Produk
        </span>
        <div className="relative">
          <select
            value={urutan}
            onChange={(e) => onUrutan(e.target.value)}
            aria-label="Urutkan produk"
            className="appearance-none rounded-xl bg-zumthor py-2 pl-3.5 pr-8 font-jakarta text-xs font-semibold text-zodiac outline-none focus:ring-2 focus:ring-pelorous"
          >
            <option value="rekomendasi">Rekomendasi</option>
            <option value="termurah">Harga Terendah</option>
            <option value="termahal">Harga Tertinggi</option>
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-pelorous"
          />
        </div>
      </div>
    </div>
  )
}
