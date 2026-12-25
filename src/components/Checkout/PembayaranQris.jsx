import { useEffect, useState } from 'react'
import { X, QrCode, Check, Copy, Info, RefreshCw, ArrowRight } from 'lucide-react'
import Modal from './Modal'
import { SIMULASI_PEMBAYARAN } from '../../data/pembayaran'
import { buatQrisApi, cekStatusBayarPenuhApi, pakaiApi } from '../../utils/api'
import { dataSetelahLunas } from '../../utils/preorder'
import { rupiah } from '../../utils/format'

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
      <p className="mt-1 select-all font-jakarta text-3xl font-extrabold tracking-wider text-zodiac">
        {kode}
      </p>
      <button
        type="button"
        onClick={salin}
        className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-jakarta text-[11px] font-bold text-zodiac hover:bg-pelorous/20"
      >
        {tersalin ? <Check size={12} /> : <Copy size={12} />}
        {tersalin ? 'ID Tersalin' : 'Salin ID'}
      </button>
      <p className="mt-1.5 font-inter text-[11px] text-mako">
        Simpan ID ini untuk memantau pesanan Anda.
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
  kedaluwarsaPada: initialExpiry = null,
  onLunas,
  onPantau,
  onTutup,
  onBatal,
}) {
  const [status, setStatus] = useState('menunggu') // 'menunggu' | 'berhasil' | 'gagal'
  const [qrisUrl, setQrisUrl] = useState(initialQrisUrl)
  const [expiry, setExpiry] = useState(initialExpiry)
  const [estimasi, setEstimasi] = useState('')
  const [galatQris, setGalatQris] = useState('')
  const [memuatUlang, setMemuatUlang] = useState(false)

  // Ambil QRIS otomatis bila pop-up dibuka dari halaman Lacak Pesanan tanpa qrisUrl
  useEffect(() => {
    if (!pakaiApi || qrisUrl || !kode) return
    let aktif = true
    buatQrisApi(kode)
      .then((res) => {
        if (!aktif) return
        setQrisUrl(res.qris_url ?? null)
        setExpiry(res.kedaluwarsa_pada ?? null)
      })
      .catch((err) => {
        if (!aktif) return
        if (!(err.code === 'MIDTRANS_NOT_CONFIGURED' && SIMULASI_PEMBAYARAN)) {
          setGalatQris(err.message || 'Gagal memuat kode QRIS dari server.')
        }
      })
    return () => {
      aktif = false
    }
  }, [kode, qrisUrl])

  // Polling status pembayaran ke BE_V2 setiap 3 detik selama menunggu
  useEffect(() => {
    if (!pakaiApi || status !== 'menunggu' || !kode) return
    const ctrl = new AbortController()
    const timer = setInterval(async () => {
      try {
        const info = await cekStatusBayarPenuhApi(kode, ctrl.signal)
        if (info.qrisUrl && !qrisUrl) setQrisUrl(info.qrisUrl)
        if (info.status === 'terbayar') {
          const data = dataSetelahLunas({ isPreorder, metodeTerima })
          if (info.estimasiSiap) {
            data.estimasi = `Estimasi siap ${new Date(info.estimasiSiap).toLocaleDateString('id-ID')}`
          }
          onLunas?.(data)
          setEstimasi(data.estimasi)
          setStatus('berhasil')
        } else if (info.status === 'gagal') {
          setStatus('gagal')
        }
      } catch {
        // Coba lagi pada interval berikutnya
      }
    }, 3000)

    return () => {
      clearInterval(timer)
      ctrl.abort()
    }
  }, [kode, status, isPreorder, metodeTerima, onLunas, qrisUrl])

  function terimaSimulasi() {
    const data = dataSetelahLunas({ isPreorder, metodeTerima })
    onLunas?.(data)
    setEstimasi(data.estimasi)
    setStatus('berhasil')
  }

  function tolakSimulasi() {
    setStatus('gagal')
  }

  async function bayarUlang() {
    setGalatQris('')
    if (pakaiApi && kode) {
      setMemuatUlang(true)
      try {
        const res = await buatQrisApi(kode, { forceNew: true })
        setQrisUrl(res.qris_url ?? null)
        setExpiry(res.kedaluwarsa_pada ?? null)
      } catch (err) {
        if (!(err.code === 'MIDTRANS_NOT_CONFIGURED' && SIMULASI_PEMBAYARAN)) {
          setGalatQris(err.message || 'Gagal membuat transaksi QRIS baru.')
          setMemuatUlang(false)
          return
        }
      }
      setMemuatUlang(false)
    }
    setStatus('menunggu')
  }

  const isUrlGambar = typeof qrisUrl === 'string' && /^https?:\/\//i.test(qrisUrl)

  return (
    <>
      <Modal onTutup={() => {}} lebar={360}>
        {status === 'menunggu' && (
          <div className="p-5">
            <div className="flex items-center justify-between">
              <p className="font-jakarta text-sm font-extrabold text-zodiac">Bayar dengan QRIS</p>
              <button aria-label="Tutup" onClick={onTutup} className="text-mako hover:text-zodiac">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 text-center">
              <p className="font-jakarta text-[11px] font-bold uppercase tracking-wide text-mako">
                Total Tagihan
              </p>
              <p className="font-jakarta text-3xl font-extrabold text-zodiac">{rupiah(total)}</p>
              {expiry && (
                <p className="mt-1 font-inter text-[10px] text-mako">
                  Berlaku hingga{' '}
                  {new Date(expiry).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Jakarta',
                  })}{' '}
                  WIB
                </p>
              )}
            </div>

            <div className="mx-auto mt-4 flex h-52 w-52 items-center justify-center overflow-hidden rounded-2xl bg-zumthor text-zodiac">
              {isUrlGambar ? (
                <img src={qrisUrl} alt="Kode QRIS Midtrans" className="h-full w-full object-contain p-2" />
              ) : (
                <QrCode size={150} strokeWidth={1.2} />
              )}
            </div>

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

            <button
              type="button"
              onClick={onPantau}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white hover:brightness-125"
            >
              Pantau Status Pesanan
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
              Pembayaran ditolak atau kedaluwarsa. Anda dapat mencoba bayar ulang dengan QRIS baru
              atau membatalkan pesanan.
            </p>

            {galatQris && (
              <p role="alert" className="mt-3 rounded-lg bg-thunderbird/10 px-3 py-2 font-inter text-[11px] font-semibold text-thunderbird">
                {galatQris}
              </p>
            )}

            <button
              type="button"
              disabled={memuatUlang}
              onClick={bayarUlang}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white hover:brightness-125 disabled:opacity-60"
            >
              <RefreshCw size={14} className={memuatUlang ? 'animate-spin' : ''} />
              {memuatUlang ? 'Membuat QRIS baru...' : 'Bayar Ulang'}
            </button>
            <button
              type="button"
              onClick={onBatal || onTutup}
              className="mt-2 w-full rounded-lg bg-zumthor px-4 py-2.5 font-jakarta text-xs font-bold text-zodiac hover:bg-pelorous/20"
            >
              Batalkan Pesanan
            </button>
          </div>
        )}
      </Modal>

      {status === 'menunggu' && SIMULASI_PEMBAYARAN && !isUrlGambar && (
        <div
          style={{ position: 'fixed', left: '50%', bottom: 16, transform: 'translateX(-50%)', zIndex: 70 }}
          className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-dashed border-pelorous bg-white px-3 py-2 shadow-xl"
        >
          <span className="font-jakarta text-[10px] font-bold uppercase text-pelorous">
            Simulasi Midtrans
          </span>
          <button
            type="button"
            onClick={terimaSimulasi}
            className="rounded-md bg-chateau px-3 py-1.5 font-jakarta text-[11px] font-bold text-white hover:brightness-110"
          >
            Pembayaran Diterima
          </button>
          <button
            type="button"
            onClick={tolakSimulasi}
            className="rounded-md bg-thunderbird px-3 py-1.5 font-jakarta text-[11px] font-bold text-white hover:brightness-110"
          >
            Pembayaran Gagal
          </button>
        </div>
      )}
    </>
  )
}
