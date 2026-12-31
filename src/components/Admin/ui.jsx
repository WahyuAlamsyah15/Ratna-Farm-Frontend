import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { X, Inbox, AlertTriangle, CircleCheck, Info, ChevronRight } from 'lucide-react'

// Komponen kecil yang dipakai berulang di semua halaman admin.

export const inputAdmin =
  'w-full rounded-lg bg-white px-3 py-2 font-inter text-base text-zodiac outline-none ring-1 ring-zumthor placeholder:text-mako/60 focus:ring-2 focus:ring-pelorous disabled:bg-zumthor/60 disabled:text-mako sm:text-sm'

export function JudulHalaman({ judul, deskripsi, aksi }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="break-words font-jakarta text-2xl font-extrabold text-zodiac md:text-3xl">{judul}</h1>
        {deskripsi && <p className="mt-1 max-w-2xl font-inter text-sm text-mako">{deskripsi}</p>}
      </div>
      {aksi}
    </div>
  )
}

export function Kartu({ judul, aksi, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {(judul || aksi) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {judul && <h2 className="font-jakarta text-base font-extrabold text-zodiac">{judul}</h2>}
          {aksi}
        </div>
      )}
      {children}
    </section>
  )
}

const nada = {
  biru: 'bg-pelorous/15 text-pelorous',
  toska: 'bg-cyan-100 text-cyan-700',
  hijau: 'bg-chateau/15 text-chateau',
  merah: 'bg-thunderbird/10 text-thunderbird',
  kuning: 'bg-amber-100 text-amber-700',
  abu: 'bg-zumthor text-mako',
}

export function Lencana({ tone = 'abu', children }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 font-jakarta text-[10px] font-bold ${nada[tone]}`}>
      {children}
    </span>
  )
}

const gayaTombol = {
  utama: 'bg-zodiac text-white hover:brightness-125',
  sukses: 'bg-emerald-600 text-white hover:bg-emerald-700',
  garis: 'bg-white text-zodiac ring-1 ring-zodiac/20 hover:bg-zumthor',
  bahaya: 'bg-thunderbird text-white hover:brightness-110',
  pelan: 'bg-zumthor text-zodiac hover:brightness-95',
}

export function Tombol({ varian = 'utama', className = '', ...sisa }) {
  return (
    <button
      type="button"
      {...sisa}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-jakarta text-xs font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${gayaTombol[varian]} ${className}`}
    />
  )
}

export function Isian({ label, bantuan, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="font-jakarta text-[11px] font-bold text-zodiac">{label}</span>
      <div className="mt-1">{children}</div>
      {bantuan && <p className="mt-1 font-inter text-[11px] text-mako">{bantuan}</p>}
    </label>
  )
}

export function Modal({ judul, onTutup, children, lebar = 'max-w-xl' }) {
  useEffect(() => {
    const tekan = (e) => e.key === 'Escape' && onTutup()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', tekan)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', tekan)
    }
  }, [onTutup])

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-zodiac/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={onTutup}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        onMouseDown={(e) => e.stopPropagation()}
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-zumthor bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7 ${lebar}`}
      >
        <div className="mb-5 flex items-center justify-between gap-2">
          <h2 className="font-jakarta text-lg font-extrabold text-zodiac">{judul}</h2>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onTutup}
            className="-mr-2 cursor-pointer rounded-lg p-2 text-mako hover:bg-zumthor hover:text-zodiac"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const GAYA_KONFIRMASI = {
  bahaya: {
    ikon: AlertTriangle,
    kotak: 'bg-thunderbird/10 text-thunderbird',
    tombol: 'bahaya',
  },
  sukses: {
    ikon: CircleCheck,
    kotak: 'bg-chateau/15 text-chateau',
    tombol: 'sukses',
  },
  utama: {
    ikon: Info,
    kotak: 'bg-pelorous/15 text-pelorous',
    tombol: 'utama',
  },
}

export function DialogKonfirmasi({
  judul,
  deskripsi,
  detail = [],
  nada = 'utama',
  labelKonfirmasi = 'Ya, Lanjutkan',
  labelBatal = 'Batal',
  memproses = false,
  onKonfirmasi,
  onTutup,
}) {
  const gaya = GAYA_KONFIRMASI[nada] || GAYA_KONFIRMASI.utama
  const Ikon = gaya.ikon
  const tutupAman = memproses ? () => {} : onTutup

  return (
    <Modal judul={judul} onTutup={tutupAman} lebar="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${gaya.kotak}`}>
            <Ikon size={21} />
          </span>
          <p className="pt-0.5 font-inter text-sm leading-relaxed text-mako">{deskripsi}</p>
        </div>

        {detail.length > 0 && (
          <dl className="space-y-2 rounded-2xl border border-zumthor bg-zumthor/60 p-3.5 text-xs">
            {detail.map(([kunci, nilai]) => (
              <div key={kunci} className="flex items-start justify-between gap-3">
                <dt className="shrink-0 font-inter text-mako">{kunci}</dt>
                <dd className="break-words text-right font-jakarta font-bold tabular-nums text-zodiac">
                  {nilai}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Tombol varian="garis" disabled={memproses} onClick={onTutup} className="w-full py-2.5 sm:w-auto sm:py-2">
            {labelBatal}
          </Tombol>
          <Tombol
            varian={gaya.tombol}
            disabled={memproses}
            onClick={onKonfirmasi}
            className="w-full py-2.5 sm:w-auto sm:py-2"
          >
            {memproses ? 'Memproses...' : labelKonfirmasi}
          </Tombol>
        </div>
      </div>
    </Modal>
  )
}

export function Kosong({ teks = 'Belum ada data.' }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <Inbox size={30} className="text-pelorous" />
      <p className="mt-2 font-inter text-sm text-mako">{teks}</p>
    </div>
  )
}

export function KartuAngka({ ikon: Ikon, label, nilai, catatan, warna = 'bg-zodiac', to }) {
  const isi = (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white sm:h-12 sm:w-12 ${warna}`}>
        <Ikon size={21} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-inter text-[11px] font-medium text-mako">{label}</p>
        <p className="truncate font-jakarta text-xl font-extrabold text-zodiac">{nilai}</p>
        {catatan && <p className="line-clamp-2 font-inter text-[11px] text-mako">{catatan}</p>}
      </div>
      {to && (
        <ChevronRight
          size={16}
          className="shrink-0 text-mako/60 transition-transform group-hover:translate-x-0.5 group-hover:text-pelorous"
        />
      )}
    </>
  )

  const kelas = 'flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm sm:gap-4 sm:p-5'
  if (to) {
    return (
      <Link
        to={to}
        className={`group ${kelas} transition hover:ring-2 hover:ring-pelorous/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pelorous`}
      >
        {isi}
      </Link>
    )
  }
  return <div className={kelas}>{isi}</div>
}

// Pembungkus tabel supaya bisa digeser di layar kecil
export function WadahTabel({ children, minLebar = 'min-w-[600px]' }) {
  return <div className="overflow-x-auto"><table className={`w-full ${minLebar} text-left`}>{children}</table></div>
}
export const th = 'px-3 py-2.5 font-jakarta text-[10px] font-bold uppercase tracking-wide text-mako'
export const td = 'px-3 py-3 font-inter text-xs text-zodiac'
