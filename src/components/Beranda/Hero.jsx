import { Link } from 'react-router-dom'
import { ArrowRight, CircleCheck, Droplet, ShoppingBag } from 'lucide-react'
import heroKolam from '../../assets/beranda/hero-kolam.jpg'

export default function Hero() {
  return (
    <section
      id="beranda"
      className="relative bg-cover bg-center"
      style={{ backgroundImage: `url(${heroKolam})` }}
    >
      <div className="absolute inset-0 bg-zodiac/45" />
      <div className="absolute inset-0 bg-linear-to-r from-zodiac/90 via-zodiac/70 to-zodiac/20" />

      <div className="relative mx-auto flex min-h-[460px] max-w-7xl flex-col justify-between px-4 py-10 sm:py-12 md:min-h-[580px] md:px-8 md:py-16">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-jakarta text-[11px] font-bold text-[#9be7f5] backdrop-blur-xs">
            <Droplet size={12} />
            10 Kolam Bioflok Terpadu · Jabodetabek
          </span>

          <h1 className="mt-4 font-jakarta text-3xl font-extrabold leading-tight text-white sm:text-4xl md:text-6xl">
            Nila Merah Bioflok Premium.
            <span className="block font-semibold text-[#7fd6e6]">Lebih Segar, Gurih</span>
            <span className="block">&amp; Tidak Berbau Tanah</span>
          </h1>

          <p className="mt-4 max-w-xl font-inter text-sm leading-relaxed text-white/90 sm:text-base">
            Diberdayakan oleh ekosistem 10 kolam bioflok dengan aerasi mikro 24 jam dan probiotik
            alami. Daging padat, manis alami, siap kirim langsung dari kolam ke rumah atau dapur usaha Anda.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/produk"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-pelorous px-6 py-3.5 font-jakarta text-sm font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
            >
              <ShoppingBag size={16} />
              Pesan Ikan Segar
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/kemitraan"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-6 py-3.5 font-jakarta text-sm font-semibold text-white ring-1 ring-white/30 backdrop-blur-xs transition hover:bg-white/25"
            >
              Peluang Kemitraan &amp; Grosir
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-5 font-inter text-xs font-medium text-white/95">
          <span className="flex items-center gap-1.5">
            <CircleCheck size={14} className="text-[#7fd6e6]" />
            100% Pakan Nutrisi Terpantau
          </span>
          <span className="flex items-center gap-1.5">
            <Droplet size={14} className="text-[#7fd6e6]" />
            Zero Lumpur Sedimen
          </span>
        </div>
      </div>
    </section>
  )
}
