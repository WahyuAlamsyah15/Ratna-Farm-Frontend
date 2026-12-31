import { useEffect, useRef, useState } from 'react'
import { LocateFixed, MapPin, Info, RefreshCw, Search, X, CheckCircle2 } from 'lucide-react'
import KartuLangkah from './KartuLangkah'
import Field, { inputClass } from './Field'
import Modal from './Modal'
import PetaLokasi from './PetaLokasi'
import { fmtKm } from '../../utils/ongkir'
import { alamatDariTitik, saranAlamat } from '../../utils/geocode'

export default function FormAlamat({
  alamat,
  onChange,
  onIsi,
  titik,
  onTitik,
  jarakKm,
  sumberJarak = null,
  rute = null,
  estimasiMenit = null,
  titikWajib,
  diluarWilayah,
  onTutupDiluar,
}) {
  // Kotak pencarian lokasi terpisah dari detail alamat rumah agar ketikan
  // nomor rumah/patokan tidak ketimpa dan autocomplete selalu responsif.
  const [kataCari, setKataCari] = useState('')
  const [saran, setSaran] = useState([])
  const [bukaSaran, setBukaSaran] = useState(false)
  const [indeksAktif, setIndeksAktif] = useState(-1)
  const [statusCari, setStatusCari] = useState('diam') // diam | mencari | kosong | gagal
  const [memuatTitik, setMemuatTitik] = useState(false)
  const [sedangGps, setSedangGps] = useState(false)
  const [labelTitik, setLabelTitik] = useState('')
  const [lokasiGagal, setLokasiGagal] = useState(false)

  const bacaBalik = useRef(null)
  const lewatiCariUntuk = useRef(null)

  useEffect(() => {
    const q = kataCari.trim()
    if (lewatiCariUntuk.current === q) {
      lewatiCariUntuk.current = null
      return
    }
    if (q.length < 3) {
      setSaran([])
      setBukaSaran(false)
      setStatusCari('diam')
      return
    }

    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      setStatusCari('mencari')
      setBukaSaran(true)
      try {
        const daftar = await saranAlamat(q, ctrl.signal)
        setSaran(daftar)
        setIndeksAktif(daftar.length > 0 ? 0 : -1)
        setStatusCari(daftar.length > 0 ? 'diam' : 'kosong')
      } catch (err) {
        if (err.name === 'AbortError') return
        setSaran([])
        setStatusCari('gagal')
      }
    }, 300)

    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [kataCari])

  function terapkanHasil(item, { perbaruiCari = false } = {}) {
    setLokasiGagal(false)
    onTitik({ lat: item.lat, lng: item.lng })
    setLabelTitik(item.nama || item.alamat)
    if (perbaruiCari) {
      const label = item.judul || item.alamat
      lewatiCariUntuk.current = label.trim()
      setKataCari(label)
    }
    const data = {}
    if (item.alamat) data.alamat = item.alamat
    if (item.kota) data.kota = item.kota
    if (item.kodePos) data.kodePos = item.kodePos
    if (Object.keys(data).length > 0) onIsi(data)
  }

  function pilihSaran(item) {
    setBukaSaran(false)
    setSaran([])
    setStatusCari('diam')
    terapkanHasil(item, { perbaruiCari: true })
  }

  // Dipanggil saat peta diklik, pin biru digeser, atau tombol GPS ditekan
  async function pilihManual(t) {
    setLokasiGagal(false)
    setBukaSaran(false)
    onTitik(t)
    bacaBalik.current?.abort()
    const ctrl = new AbortController()
    bacaBalik.current = ctrl
    setMemuatTitik(true)
    try {
      const hasil = await alamatDariTitik(t, ctrl.signal)
      if (hasil) {
        setLabelTitik(hasil.nama || hasil.alamat)
        const data = {}
        if (hasil.alamat) data.alamat = hasil.alamat
        if (hasil.kota) data.kota = hasil.kota
        if (hasil.kodePos) data.kodePos = hasil.kodePos
        if (Object.keys(data).length > 0) onIsi(data)
      } else {
        setLabelTitik(`${t.lat.toFixed(5)}, ${t.lng.toFixed(5)}`)
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setLabelTitik(`${t.lat.toFixed(5)}, ${t.lng.toFixed(5)}`)
      }
    } finally {
      setMemuatTitik(false)
    }
  }

  function lokasiSaya() {
    if (sedangGps) return
    if (!navigator.geolocation) {
      setLokasiGagal(true)
      return
    }
    setLokasiGagal(false)
    setSedangGps(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSedangGps(false)
        pilihManual({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => {
        setSedangGps(false)
        setLokasiGagal(true)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  function tombolKeyboard(e) {
    if (!bukaSaran || saran.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndeksAktif((i) => (i + 1) % saran.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndeksAktif((i) => (i <= 0 ? saran.length - 1 : i - 1))
    } else if (e.key === 'Enter' && indeksAktif >= 0) {
      e.preventDefault()
      pilihSaran(saran[indeksAktif])
    } else if (e.key === 'Escape') {
      setBukaSaran(false)
    }
  }

  return (
    <KartuLangkah no={3} judul="Alamat & Titik Pengantaran">
      <div className="space-y-5">
        {/* 1. Pencarian Lokasi (Search-first + GPS) */}
        <div className="space-y-2">
          <span className="block font-jakarta text-[10px] font-bold text-zodiac">
            Cari Lokasi / Area Pengantaran
          </span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mako"
              />
              <input
                type="text"
                value={kataCari}
                onChange={(e) => setKataCari(e.target.value)}
                onFocus={() => (saran.length > 0 || statusCari === 'kosong') && setBukaSaran(true)}
                onBlur={() => setTimeout(() => setBukaSaran(false), 160)}
                onKeyDown={tombolKeyboard}
                placeholder="Ketik nama jalan, perumahan, atau gedung..."
                autoComplete="off"
                className={`${inputClass} pl-10 pr-9`}
              />
              {statusCari === 'mencari' ? (
                <RefreshCw
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-pelorous"
                />
              ) : (
                kataCari && (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      setKataCari('')
                      setSaran([])
                      setBukaSaran(false)
                      setStatusCari('diam')
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-mako hover:bg-zumthor hover:text-zodiac"
                  >
                    <X size={14} />
                  </button>
                )
              )}

              {bukaSaran && (saran.length > 0 || statusCari === 'kosong' || statusCari === 'gagal') && (
                <div
                  role="listbox"
                  aria-label="Saran lokasi"
                  className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-zodiac/10 bg-white py-1.5 shadow-xl"
                >
                  {saran.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={idx === indeksAktif}
                      onMouseEnter={() => setIndeksAktif(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        pilihSaran(item)
                      }}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition ${
                        idx === indeksAktif ? 'bg-zumthor' : 'hover:bg-zumthor/60'
                      }`}
                    >
                      <MapPin size={15} className="mt-0.5 shrink-0 text-pelorous" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-jakarta text-xs font-bold text-zodiac">
                          {item.judul}
                        </span>
                        <span className="block truncate font-inter text-[11px] text-mako">
                          {item.sub}
                        </span>
                      </span>
                    </button>
                  ))}

                  {statusCari === 'kosong' && (
                    <p className="px-3.5 py-3 font-inter text-xs text-mako">
                      Lokasi tidak ditemukan. Coba nama jalan/kelurahan lain, atau tandai langsung di peta.
                    </p>
                  )}
                  {statusCari === 'gagal' && (
                    <p className="px-3.5 py-3 font-inter text-xs text-thunderbird">
                      Gagal mengambil saran alamat. Periksa koneksi internet atau tandai langsung di peta.
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={sedangGps}
              onClick={lokasiSaya}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-zodiac px-4 py-2.5 font-jakarta text-xs font-bold text-white transition hover:brightness-125 disabled:cursor-wait disabled:opacity-70"
            >
              {sedangGps ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <LocateFixed size={14} />
              )}
              {sedangGps ? 'Mencari GPS...' : 'Lokasi Saya'}
            </button>
          </div>
          {lokasiGagal && (
            <p className="font-inter text-[11px] text-thunderbird">
              Akses lokasi ditolak browser. Silakan cari alamat di atas atau klik langsung pada peta.
            </p>
          )}
        </div>

        {/* 2. Peta Mapbox Interaktif + Ringkasan Titik Terpilih */}
        <div className="space-y-2.5">
          <PetaLokasi titik={titik} rute={rute} onPilih={pilihManual} />

          {titik ? (
            <div className="flex items-start gap-3 rounded-xl border border-pelorous/30 bg-pelorous/5 px-3.5 py-3">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-chateau" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-jakarta text-xs font-bold text-zodiac">
                    {memuatTitik ? 'Membaca titik peta...' : 'Titik pengantaran terpilih'}
                  </p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-jakarta text-[10px] font-bold text-zodiac shadow-xs">
                    {jarakKm != null
                      ? `${sumberJarak === 'mapbox' ? 'Rute jalan' : 'Perkiraan'} · ${fmtKm(jarakKm)} km${
                          estimasiMenit ? ` (~${estimasiMenit} mnt)` : ''
                        }`
                      : 'Menghitung jarak...'}
                  </span>
                </div>
                {labelTitik && (
                  <p className="mt-1 line-clamp-2 font-inter text-[11px] leading-relaxed text-mako">
                    {labelTitik}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div
              className={`flex items-center gap-2.5 rounded-xl border border-dashed px-3.5 py-3 font-inter text-xs ${
                titikWajib
                  ? 'border-thunderbird bg-thunderbird/5 font-semibold text-thunderbird'
                  : 'border-zodiac/20 bg-zumthor/40 text-mako'
              }`}
            >
              <MapPin size={15} className="shrink-0" />
              <span>
                {titikWajib
                  ? 'Titik lokasi wajib dipilih. Cari alamat di atas atau klik peta.'
                  : 'Belum ada titik dipilih. Cari lokasi di atas, klik Lokasi Saya, atau klik peta.'}
              </span>
            </div>
          )}
        </div>

        {/* 3. Detail Alamat Pengiriman (terpisah & bebas diedit) */}
        <div className="space-y-4 border-t border-zumthor pt-4">
          <Field
            label="Detail Alamat, Nomor Rumah & Patokan *"
            hint="Tambahkan no. rumah / blok / patokan"
          >
            <textarea
              name="alamat"
              value={alamat.alamat}
              onChange={onChange}
              required
              rows={2}
              placeholder="Contoh: Jl. Melawai Raya No. 5, Blok B2, Pagar Hitam"
              className={`${inputClass} resize-none`}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <Field label="Kota / Kabupaten *">
              <input
                name="kota"
                value={alamat.kota}
                onChange={onChange}
                required
                placeholder="Terisi otomatis dari peta"
                className={inputClass}
              />
            </Field>
            <Field label="Kode Pos *">
              <input
                name="kodePos"
                value={alamat.kodePos}
                onChange={onChange}
                required
                inputMode="numeric"
                maxLength={5}
                pattern="[0-9]{5}"
                title="Kode pos terdiri dari 5 angka"
                placeholder="12345"
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </div>

      {diluarWilayah && (
        <Modal onTutup={onTutupDiluar} lebar={360}>
          <div className="p-6 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-thunderbird/10 text-thunderbird">
              <Info size={22} />
            </span>
            <h3 className="mt-4 font-jakarta text-base font-extrabold text-zodiac">
              Pengiriman hanya tersedia di Jabodetabek saja
            </h3>
            <p className="mt-2 font-inter text-xs leading-relaxed text-mako">
              Titik yang Anda pilih berada di luar wilayah pengantaran. Silakan pilih alamat lain,
              atau gunakan metode Ambil Sendiri di Tambak.
            </p>
            <button
              type="button"
              onClick={onTutupDiluar}
              className="mt-5 rounded-lg bg-zodiac px-5 py-2.5 font-jakarta text-xs font-bold text-white hover:brightness-125"
            >
              Pilih Alamat Lain
            </button>
          </div>
        </Modal>
      )}
    </KartuLangkah>
  )
}
