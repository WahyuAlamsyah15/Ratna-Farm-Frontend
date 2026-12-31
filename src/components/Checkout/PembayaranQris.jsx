import { useEffect, useRef, useState } from 'react'
import { X, QrCode, Check, Copy, Info, RefreshCw, ArrowRight, Upload, Image as ImageIcon, MessageCircle } from 'lucide-react'
import Modal from './Modal'
import { config } from '../../config'
import { WA_LINK } from '../../data/kontak'
import {
  buatQrisApi,
  cekStatusBayarPenuhApi,
  pakaiApi,
  resolveFotoUrl,
  uploadBuktiBayarApi,
} from '../../utils/api'
import { formatUkuran, kompresGambarJikaPerlu } from '../../utils/kompresGambar'
import { dataSetelahLunas } from '../../utils/preorder'
import { rupiah } from '../../utils/format'

function buatLinkWaCekStatus(kode, total) {
  if (!WA_LINK || !kode) return ''
  const pesan = [
    'Halo Admin Ratna Farm,',
    `Saya sudah menyelesaikan pembayaran untuk pesanan #${kode} (Total: ${rupiah(total)}).`,
    'Mohon info cek status pembayaran pesanan saya. Terima kasih.',
  ].join('\n')
  return `${WA_LINK}?text=${encodeURIComponent(pesan)}`
}

function IdPesanan({ kode }) {
  const [tersalin, setTersalin] = useState(false)

  function salin() {
    navigator.clipboard?.writeText(kode)
    setTersalin(true)
    setTimeout(() => setTersalin(false), 1500)
  }

  return (
    <div className="rounded-xl bg-zumthor px-4 py-3 text-center">
      <p className="font-jakarta text-[11px] font-bold uppercase tracking-wide text-mako">
        ID Pesanan
      </p>
      <p className="mt-1 select-all font-jakarta text-2xl font-extrabold tracking-wider text-zodiac sm:text-3xl">
        {kode}
      </p>
      <button
        type="button"
        onClick={salin}
        className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-jakarta text-[11px] font-bold text-zodiac hover:bg-pelorous/20"
      >
        {tersalin ? <Check size={12} /> : <Copy size={12} />}
        {tersalin ? 'ID Tersalin' : 'Salin ID'}
      </button>
      <p className="mt-1.5 font-inter text-[11px] text-mako">
        Simpan ID ini untuk memantau pesanan Anda di web maupun bot WhatsApp.
      </p>
    </div>
  )
}

export default function PembayaranQris({
  kode,
  total,
  isPreorder,
  metodeTerima,
  qrisUrl: initialQrisUrl = null,
  modeBayar: initialMode = null,
  noKontak: initialKontak = '',
  buktiTerunggah: initialBuktiTerunggah = false,
  kedaluwarsaPada: initialExpiry = null,
  onLunas,
  onBuktiTerkirim,
  onPantau,
  onTutup,
  onBatal,
}) {
  const [status, setStatus] = useState(initialBuktiTerunggah ? 'menunggu_verifikasi' : 'menunggu')
  const [mode, setMode] = useState(initialMode || 'STATIC')
  const [qrisUrl, setQrisUrl] = useState(initialQrisUrl)
  const [expiry, setExpiry] = useState(initialExpiry)
  const [estimasi, setEstimasi] = useState('')
  const [galatQris, setGalatQris] = useState('')
  const [memuatUlang, setMemuatUlang] = useState(false)
  const [gambarGagal, setGambarGagal] = useState(false)
  const [nominalTersalin, setNominalTersalin] = useState(false)

  // State upload bukti transfer (mode QRIS Statis) & verifikasi batal guest
  const [kontakInput, setKontakInput] = useState(initialKontak || '')
  const [fileBukti, setFileBukti] = useState(null)
  const [previewBukti, setPreviewBukti] = useState('')
  const [infoKompres, setInfoKompres] = useState('')
  const [mengirimBukti, setMengirimBukti] = useState(false)
  const [membatalkan, setMembatalkan] = useState(false)
  const [mengalihkanWa, setMengalihkanWa] = useState(false)
  const fileRef = useRef(null)
  const sudahRedirectWaRef = useRef(false)
  const redirectTimerRef = useRef(null)

  const waCekUrl = buatLinkWaCekStatus(kode, total)

  function arahkanKeWaAdmin() {
    if (!waCekUrl || sudahRedirectWaRef.current) return
    sudahRedirectWaRef.current = true
    setMengalihkanWa(true)
    redirectTimerRef.current = setTimeout(() => {
      window.location.href = waCekUrl
    }, 900)
  }

  function bukaCekPesanan() {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current)
      redirectTimerRef.current = null
    }
    setMengalihkanWa(false)
    onPantau?.()
  }

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (previewBukti) URL.revokeObjectURL(previewBukti)
    }
  }, [previewBukti])

  // Ambil info QRIS saat popup dibuka dari halaman Lacak Pesanan
  useEffect(() => {
    if (!pakaiApi || !kode || initialMode) return
    let aktif = true
    buatQrisApi(kode)
      .then((res) => {
        if (!aktif) return
        setMode(res.mode ?? 'STATIC')
        setQrisUrl(res.qris_url ?? null)
        setExpiry(res.kedaluwarsa_pada ?? null)
        if (res.bukti_terunggah) setStatus('menunggu_verifikasi')
      })
      .catch((err) => {
        if (!aktif) return
        setGalatQris(err.message || 'Gagal memuat informasi QRIS dari server.')
      })
    return () => {
      aktif = false
    }
  }, [kode, initialMode])

  // Polling status pembayaran ke BE_V2 selama menunggu pembayaran / menunggu verifikasi admin
  useEffect(() => {
    if (!pakaiApi || !kode) return
    if (status !== 'menunggu' && status !== 'menunggu_verifikasi') return
    const intervalMs = mode === 'STATIC' ? 5000 : 3000
    const ctrl = new AbortController()
    const timer = setInterval(async () => {
      try {
        const info = await cekStatusBayarPenuhApi(kode, ctrl.signal)
        if (info.qrisUrl && !qrisUrl) setQrisUrl(info.qrisUrl)
        if (info.mode) setMode(info.mode)
        if (info.status === 'terbayar') {
          const data = dataSetelahLunas({ isPreorder, metodeTerima })
          if (info.estimasiSiap) {
            data.estimasi = `Estimasi siap ${new Date(info.estimasiSiap).toLocaleDateString('id-ID')}`
          }
          onLunas?.(data)
          setEstimasi(data.estimasi)
          setStatus('berhasil')
          if (status === 'menunggu') arahkanKeWaAdmin()
        } else if (info.status === 'gagal') {
          setStatus('gagal')
        }
      } catch {
        // Coba lagi pada interval berikutnya
      }
    }, intervalMs)

    return () => {
      clearInterval(timer)
      ctrl.abort()
    }
  }, [kode, status, mode, isPreorder, metodeTerima, onLunas, qrisUrl])

  function salinNominal() {
    navigator.clipboard?.writeText(String(Math.round(Number(total || 0))))
    setNominalTersalin(true)
    setTimeout(() => setNominalTersalin(false), 1500)
  }

  async function pilihFileBukti(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setGalatQris('')
    setInfoKompres('')
    try {
      const hasil = await kompresGambarJikaPerlu(file)
      if (previewBukti) URL.revokeObjectURL(previewBukti)
      setFileBukti(hasil.blob)
      setPreviewBukti(URL.createObjectURL(hasil.blob))
      setInfoKompres(
        hasil.dikompres
          ? `Dikompres otomatis (${formatUkuran(hasil.ukuranAwal)} → ${formatUkuran(hasil.ukuranAkhir)})`
          : `Siap dikirim (${formatUkuran(hasil.ukuranAkhir)})`,
      )
    } catch (err) {
      setGalatQris(err.message || 'File bukti bukan gambar yang valid.')
    }
  }

  async function kirimBuktiDanSelesaikan() {
    if (mengirimBukti) return
    setGalatQris('')
    const kontakPakai = (initialKontak || kontakInput).trim()
    if (!kontakPakai) {
      setGalatQris('Masukkan nomor WhatsApp yang digunakan saat pemesanan.')
      return
    }
    if (!fileBukti) {
      setGalatQris('Pilih foto/screenshot bukti transfer QRIS terlebih dahulu.')
      return
    }

    setMengirimBukti(true)
    try {
      await uploadBuktiBayarApi(kode, fileBukti, kontakPakai)
      await onBuktiTerkirim?.()
      setStatus('menunggu_verifikasi')
      arahkanKeWaAdmin()
    } catch (err) {
      setGalatQris(err.message || 'Gagal mengirim bukti pembayaran. Coba lagi.')
    } finally {
      setMengirimBukti(false)
    }
  }

  async function bayarUlang() {
    setGalatQris('')
    if (pakaiApi && kode) {
      setMemuatUlang(true)
      try {
        const res = await buatQrisApi(kode, { forceNew: true })
        setMode(res.mode ?? mode)
        setQrisUrl(res.qris_url ?? null)
        setExpiry(res.kedaluwarsa_pada ?? null)
        setFileBukti(null)
        if (previewBukti) URL.revokeObjectURL(previewBukti)
        setPreviewBukti('')
        setInfoKompres('')
      } catch (err) {
        setGalatQris(err.message || 'Gagal menyiapkan pembayaran ulang.')
        setMemuatUlang(false)
        return
      }
      setMemuatUlang(false)
    }
    setStatus('menunggu')
  }

  const isStatic = mode === 'STATIC'
  const srcQris = qrisUrl
    ? resolveFotoUrl(qrisUrl)
    : isStatic
      ? config.qrisImageUrl
      : ''

  useEffect(() => {
    setGambarGagal(false)
  }, [srcQris])

  return (
    <Modal onTutup={() => {}} lebar={isStatic ? 420 : 360}>
      {status === 'menunggu' && (
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-jakarta text-sm font-extrabold text-zodiac">
              {isStatic ? 'Bayar QRIS & Kirim Bukti' : 'Bayar dengan QRIS'}
            </p>
            <button
              type="button"
              aria-label="Tutup"
              onClick={onTutup}
              className="-mr-1 rounded-lg p-1.5 text-mako hover:bg-zumthor hover:text-zodiac"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-3 text-center">
            <p className="font-jakarta text-[11px] font-bold uppercase tracking-wide text-mako">
              Total Tagihan {kode ? `· #${kode}` : ''}
            </p>
            <p className="mt-0.5 font-jakarta text-3xl font-extrabold tabular-nums text-zodiac">
              {rupiah(total)}
            </p>
            {isStatic && (
              <button
                type="button"
                onClick={salinNominal}
                className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-zumthor px-2.5 py-1 font-jakarta text-[11px] font-bold text-zodiac hover:bg-pelorous/20"
              >
                {nominalTersalin ? <Check size={12} /> : <Copy size={12} />}
                {nominalTersalin ? 'Nominal Tersalin' : 'Salin Nominal'}
              </button>
            )}
            {expiry && (
              <p className="mt-1 font-inter text-[10px] text-mako">
                Batas upload/bayar hingga{' '}
                {new Date(expiry).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Asia/Jakarta',
                })}{' '}
                WIB
              </p>
            )}
          </div>

          <div className="mx-auto mt-3 flex h-52 w-52 items-center justify-center overflow-hidden rounded-2xl bg-[#ffffff] text-[#102d5a] ring-1 ring-zumthor">
            {srcQris && !gambarGagal ? (
              <img
                src={srcQris}
                alt="Kode QRIS Ratna Farm"
                onError={() => setGambarGagal(true)}
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <div className="flex flex-col items-center px-3 text-center">
                <QrCode size={110} strokeWidth={1.2} />
                {isStatic && (
                  <p className="mt-1 font-inter text-[10px] text-[#44474f]">
                    Gambar QRIS belum dipasang (<code>public/qris-statis.png</code>)
                  </p>
                )}
              </div>
            )}
          </div>

          {isStatic ? (
            <div className="mt-4 space-y-3 border-t border-zumthor pt-4">
              {!initialKontak && (
                <label className="block">
                  <span className="font-jakarta text-[11px] font-bold text-zodiac">
                    Nomor WhatsApp Pemesan
                  </span>
                  <input
                    type="tel"
                    value={kontakInput}
                    onChange={(e) => setKontakInput(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="mt-1 w-full rounded-lg bg-white px-3 py-2 font-inter text-sm text-zodiac outline-none ring-1 ring-zumthor placeholder:text-mako/60 focus:ring-2 focus:ring-pelorous"
                  />
                </label>
              )}

              <div>
                <p className="font-jakarta text-[11px] font-bold text-zodiac">
                  Upload Bukti Transfer QRIS
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={pilihFileBukti}
                  className="hidden"
                />
                <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-dashed border-pelorous/60 bg-zumthor/40 p-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-zumthor">
                    {previewBukti ? (
                      <img src={previewBukti} alt="Preview bukti" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon size={20} className="text-mako/50" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-jakarta text-xs font-bold text-zodiac shadow-xs ring-1 ring-zumthor hover:bg-zumthor"
                    >
                      <Upload size={13} />
                      {fileBukti ? 'Ganti Foto Bukti' : 'Pilih Foto Bukti'}
                    </button>
                    <p className="mt-1 font-inter text-[10px] text-mako">
                      {infoKompres || 'Screenshot transfer JPG/PNG/WebP (otomatis dikompres jika >3 MB).'}
                    </p>
                  </div>
                </div>
              </div>

              {galatQris && (
                <p role="alert" className="rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-[11px] font-semibold text-thunderbird">
                  {galatQris}
                </p>
              )}

              <button
                type="button"
                disabled={mengirimBukti || !fileBukti}
                onClick={kirimBuktiDanSelesaikan}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white shadow-md transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mengirimBukti
                  ? 'Mengirim bukti ke admin...'
                  : 'Selesaikan Pemesanan & Kirim Bukti'}
                <ArrowRight size={14} />
              </button>

              <p className="flex items-start gap-1.5 rounded-lg bg-zumthor px-3 py-2 font-inter text-[10px] leading-relaxed text-mako">
                <Info size={13} className="mt-0.5 shrink-0 text-pelorous" />
                Setelah tombol ditekan, foto bukti transfer langsung dikirim ke admin via WhatsApp
                untuk verifikasi dan ID pesanan Anda langsung aktif.
              </p>
            </div>
          ) : (
            <>
              {galatQris && (
                <p role="alert" className="mt-3 rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-[11px] font-semibold text-thunderbird">
                  {galatQris}
                </p>
              )}
              <p className="mt-4 flex items-start gap-1.5 rounded-lg bg-zumthor px-3 py-2 font-inter text-[11px] leading-relaxed text-mako">
                <Info size={13} className="mt-0.5 shrink-0 text-pelorous" />
                Scan kode QRIS di atas. Status diperiksa otomatis dari Midtrans dan ID pesanan muncul
                setelah pembayaran lunas.
              </p>
            </>
          )}
        </div>
      )}

      {status === 'menunggu_verifikasi' && (
        <div className="p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-chateau text-white">
            <Check size={30} strokeWidth={3} />
          </span>
          <h3 className="mt-4 font-jakarta text-xl font-extrabold text-zodiac">
            Bukti Terkirim ke Admin!
          </h3>
          <p className="mt-1.5 font-inter text-xs leading-relaxed text-mako">
            Pesanan Anda sudah tercatat dan foto bukti transfer langsung diteruskan ke WhatsApp
            admin Ratna Farm. Anda akan mendapat notifikasi WA begitu pembayaran terverifikasi.
          </p>

          <div className="mt-4">
            <IdPesanan kode={kode} />
          </div>

          {mengalihkanWa && waCekUrl && (
            <p className="mt-3 font-inter text-[11px] font-semibold text-pelorous">
              Mengarahkan otomatis ke WhatsApp admin untuk cek status pembayaran...
            </p>
          )}

          {waCekUrl && (
            <a
              href={waCekUrl}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 font-jakarta text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle size={15} />
              Chat Admin via WhatsApp
            </a>
          )}

          <button
            type="button"
            onClick={bukaCekPesanan}
            className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white hover:brightness-125"
          >
            Cek Kode Pesanan
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {status === 'berhasil' && (
        <div className="p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-chateau text-white">
            <Check size={30} strokeWidth={3} />
          </span>
          <h3 className="mt-4 font-jakarta text-xl font-extrabold text-zodiac">Pembayaran Berhasil!</h3>

          <div className="mt-4">
            <IdPesanan kode={kode} />
          </div>

          <div className="mt-3 rounded-xl border border-pelorous/40 bg-pelorous/10 p-3">
            <p className="font-jakarta text-[11px] font-bold uppercase tracking-wide text-mako">
              Estimasi Siap
            </p>
            <p className="mt-0.5 font-jakarta text-sm font-bold text-zodiac">{estimasi}</p>
            {isPreorder && (
              <p className="mt-1 font-inter text-[11px] leading-relaxed text-mako">
                Pesanan Pre-Order: seluruh item dikirim bersamaan.
              </p>
            )}
          </div>

          {mengalihkanWa && waCekUrl && (
            <p className="mt-3 font-inter text-[11px] font-semibold text-pelorous">
              Mengarahkan otomatis ke WhatsApp admin...
            </p>
          )}

          {waCekUrl && (
            <a
              href={waCekUrl}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 font-jakarta text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle size={15} />
              Chat Admin via WhatsApp
            </a>
          )}

          <button
            type="button"
            onClick={bukaCekPesanan}
            className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white hover:brightness-125"
          >
            Cek Kode Pesanan
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {status === 'gagal' && (
        <div className="p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-thunderbird text-white">
            <Info size={28} />
          </span>
          <h3 className="mt-4 font-jakarta text-xl font-extrabold text-zodiac">Pembayaran Gagal</h3>
          <p className="mt-1.5 font-inter text-[13px] leading-relaxed text-mako">
            Pembayaran ditolak atau kedaluwarsa. Anda dapat mengunggah ulang bukti pembayaran atau
            membatalkan pesanan.
          </p>

          {!initialKontak && (
            <label className="mt-4 block text-left">
              <span className="font-jakarta text-[11px] font-bold text-zodiac">
                Nomor WhatsApp Pemesan (untuk verifikasi batal)
              </span>
              <input
                type="tel"
                value={kontakInput}
                onChange={(e) => setKontakInput(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="mt-1 w-full rounded-lg bg-white px-3 py-2 font-inter text-sm text-zodiac outline-none ring-1 ring-zumthor placeholder:text-mako/60 focus:ring-2 focus:ring-pelorous"
              />
            </label>
          )}

          {galatQris && (
            <p role="alert" className="mt-3 rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-[11px] font-semibold text-thunderbird">
              {galatQris}
            </p>
          )}

          <button
            type="button"
            disabled={memuatUlang || membatalkan}
            onClick={bayarUlang}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white hover:brightness-125 disabled:opacity-60"
          >
            <RefreshCw size={14} className={memuatUlang ? 'animate-spin' : ''} />
            {memuatUlang ? 'Menyiapkan pembayaran...' : 'Bayar / Upload Ulang'}
          </button>
          <button
            type="button"
            disabled={membatalkan}
            onClick={async () => {
              if (!onBatal) return onTutup?.()
              setGalatQris('')
              setMembatalkan(true)
              try {
                await onBatal((initialKontak || kontakInput).trim())
              } catch (err) {
                setGalatQris(err?.message || 'Gagal membatalkan pesanan.')
              } finally {
                setMembatalkan(false)
              }
            }}
            className="mt-2 w-full cursor-pointer rounded-lg bg-zumthor px-4 py-2.5 font-jakarta text-xs font-bold text-zodiac hover:bg-pelorous/20 disabled:opacity-60"
          >
            {membatalkan ? 'Membatalkan...' : 'Batalkan Pesanan'}
          </button>
        </div>
      )}
    </Modal>
  )
}
