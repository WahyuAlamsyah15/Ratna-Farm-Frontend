import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CircleCheck, Info, KeyRound, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { kirimOtpLupaPasswordApi, pakaiApi, resetPasswordApi } from '../utils/api'
import Field, { inputClass } from '../components/Checkout/Field'

const KUNCI_DRAF_RESET = 'ratna-farm-reset-draf'
const TTL_DRAF_MS = 15 * 60 * 1000

function formatDetik(detik) {
  const m = String(Math.floor(detik / 60)).padStart(2, '0')
  const s = String(detik % 60).padStart(2, '0')
  return `${m}:${s}`
}

function sisaDetik(until, now) {
  if (!until) return 0
  return Math.max(0, Math.ceil((until - now) / 1000))
}

function bacaDrafReset() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI_DRAF_RESET))
    if (!d || typeof d !== 'object') return null
    if (!d.disimpanPada || Date.now() - Number(d.disimpanPada) > TTL_DRAF_MS) {
      localStorage.removeItem(KUNCI_DRAF_RESET)
      return null
    }
    return d
  } catch {
    return null
  }
}

function hapusDrafReset() {
  try {
    localStorage.removeItem(KUNCI_DRAF_RESET)
  } catch {
    // Abaikan jika penyimpanan browser dinonaktifkan
  }
}

export default function LupaPassword() {
  const { pengguna } = useAuth()
  const lokasi = useLocation()
  const navigate = useNavigate()

  const [drafAwal] = useState(bacaDrafReset)
  const [email, setEmail] = useState(() => lokasi.state?.email || drafAwal?.email || '')
  const [tahap, setTahap] = useState(() =>
    drafAwal?.tahap === 'reset' && (drafAwal?.expiresUntil || 0) > Date.now() ? 'reset' : 'email',
  )
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [ulang, setUlang] = useState('')
  const [waSamaran, setWaSamaran] = useState(() => drafAwal?.waSamaran || '')
  const [resendUntil, setResendUntil] = useState(() =>
    (drafAwal?.resendUntil || 0) > Date.now() ? drafAwal.resendUntil : 0,
  )
  const [expiresUntil, setExpiresUntil] = useState(() =>
    (drafAwal?.expiresUntil || 0) > Date.now() ? drafAwal.expiresUntil : 0,
  )
  const [sekarang, setSekarang] = useState(() => Date.now())
  const [infoOtp, setInfoOtp] = useState('')
  const [galat, setGalat] = useState('')
  const [proses, setProses] = useState(false)
  const [berhasil, setBerhasil] = useState(false)

  const countdown = sisaDetik(resendUntil, sekarang)
  const otpMasihAktif = sisaDetik(expiresUntil, sekarang) > 0

  useEffect(() => {
    if (berhasil) return
    if (!email.trim() && !otpMasihAktif) return
    try {
      localStorage.setItem(
        KUNCI_DRAF_RESET,
        JSON.stringify({
          disimpanPada: Date.now(),
          email,
          tahap,
          waSamaran,
          resendUntil,
          expiresUntil,
        }),
      )
    } catch {
      // Abaikan jika penyimpanan browser dinonaktifkan
    }
  }, [berhasil, email, tahap, waSamaran, resendUntil, expiresUntil, otpMasihAktif])

  useEffect(() => {
    if (countdown <= 0 && !otpMasihAktif) return undefined
    const perbarui = () => setSekarang(Date.now())
    const timer = setInterval(perbarui, 1000)
    document.addEventListener('visibilitychange', perbarui)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', perbarui)
    }
  }, [countdown, otpMasihAktif])

  if (pengguna) return <Navigate to="/" replace />

  async function mintaOtp(e) {
    e?.preventDefault()
    if (proses || berhasil) return
    if (!pakaiApi) {
      setGalat('Server belum terkonfigurasi (VITE_API_URL kosong).')
      return
    }
    setProses(true)
    setGalat('')
    setInfoOtp('')
    try {
      const data = await kirimOtpLupaPasswordApi(email.trim().toLowerCase())
      const now = Date.now()
      setWaSamaran(data?.no_whatsapp_samaran || '')
      setResendUntil(now + Number(data?.resend_after_seconds ?? 300) * 1000)
      setExpiresUntil(now + Number(data?.expires_in_seconds ?? 300) * 1000)
      setSekarang(now)
      setOtp('')
      setTahap('reset')
    } catch (err) {
      if (err.data?.retry_after_seconds && err.data?.otp_active) {
        const now = Date.now()
        const until = now + Number(err.data.retry_after_seconds) * 1000
        setResendUntil(until)
        setExpiresUntil((prev) => Math.max(prev, until))
        setSekarang(now)
        setInfoOtp('Kode OTP sebelumnya masih berlaku — langsung tempel 6 digit kode dari WhatsApp Anda.')
        setTahap('reset')
        return
      }
      setGalat(err.message || 'Gagal mengirim kode OTP.')
    } finally {
      setProses(false)
    }
  }

  async function simpanPassword(e) {
    e.preventDefault()
    if (proses || berhasil) return
    if (otp.length !== 6) {
      setGalat('Masukkan 6 digit kode OTP dari WhatsApp Anda.')
      return
    }
    if (password !== ulang) {
      setGalat('Password baru dan konfirmasi password tidak sama.')
      return
    }
    setProses(true)
    setGalat('')
    try {
      await resetPasswordApi({
        email: email.trim().toLowerCase(),
        otp,
        password,
      })
      hapusDrafReset()
      setBerhasil(true)
      setTimeout(() => {
        navigate('/masuk', {
          replace: true,
          state: { ...lokasi.state, baruReset: true, email: email.trim().toLowerCase() },
        })
      }, 1200)
    } catch (err) {
      setGalat(err.message || 'Gagal memperbarui password.')
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="bg-zumthor px-4 py-14 md:px-8">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-xl md:p-8">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zodiac text-white shadow-lg">
            {tahap === 'reset' ? <ShieldCheck size={24} /> : <KeyRound size={24} />}
          </span>
          <h1 className="mt-4 font-jakarta text-2xl font-extrabold text-zodiac">
            {tahap === 'reset' ? 'Atur Ulang Password' : 'Lupa Password'}
          </h1>
          <p className="mt-1.5 font-inter text-xs leading-relaxed text-mako">
            {tahap === 'reset'
              ? 'Masukkan kode OTP dari bot WhatsApp Ratna Farm beserta password baru Anda.'
              : 'Masukkan email akun Anda. Kode OTP akan dikirim ke nomor WhatsApp yang terdaftar.'}
          </p>
        </div>

        {tahap === 'email' ? (
          <form onSubmit={mintaOtp} className="mt-6 space-y-4">
            <Field label="Email Akun *">
              <input
                name="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setGalat('')
                }}
                required
                autoComplete="email"
                placeholder="Nama@gmail.com"
                className={inputClass}
              />
            </Field>

            {galat && (
              <p className="flex items-center gap-1.5 font-inter text-[12px] font-semibold text-thunderbird">
                <Info size={13} className="shrink-0" />
                {galat}
              </p>
            )}

            <button
              type="submit"
              disabled={proses}
              className="w-full cursor-pointer rounded-xl bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white transition hover:brightness-125 disabled:cursor-wait disabled:opacity-60"
            >
              {proses ? 'Mengirim kode OTP...' : 'Kirim Kode OTP ke WhatsApp'}
            </button>

            {otpMasihAktif && (
              <button
                type="button"
                onClick={() => {
                  setGalat('')
                  setTahap('reset')
                }}
                className="w-full cursor-pointer text-center font-jakarta text-xs font-bold text-pelorous hover:underline"
              >
                Sudah punya kode OTP? Lanjut atur password baru
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={simpanPassword} className="mt-6 space-y-4">
            <div className="rounded-2xl bg-zumthor/70 px-4 py-3 text-center font-inter text-xs text-zodiac">
              Kode OTP dikirim ke WhatsApp <strong className="font-bold">{waSamaran || 'terdaftar'}</strong>
              <p className="mt-0.5 text-[11px] text-mako">
                {infoOtp || 'Berlaku selama 5 menit.'}
              </p>
            </div>

            <Field label="Kode OTP (6 digit) *">
              <input
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  setGalat('')
                }}
                required
                autoFocus
                placeholder="000000"
                className={`${inputClass} text-center font-jakarta text-lg font-extrabold tracking-[0.45em]`}
              />
            </Field>

            <Field label="Password Baru * (minimal 8 karakter)">
              <input
                name="password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setGalat('')
                }}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                className={inputClass}
              />
            </Field>

            <Field label="Ulangi Password Baru *">
              <input
                name="ulang"
                type="password"
                value={ulang}
                onChange={(e) => {
                  setUlang(e.target.value)
                  setGalat('')
                }}
                required
                maxLength={72}
                autoComplete="new-password"
                placeholder="Ketik ulang password baru"
                className={inputClass}
              />
            </Field>

            {galat && (
              <p className="flex items-center gap-1.5 font-inter text-[12px] font-semibold text-thunderbird">
                <Info size={13} className="shrink-0" />
                {galat}
              </p>
            )}

            {berhasil && (
              <p className="flex items-center gap-2 rounded-xl bg-chateau/10 px-3 py-2.5 font-inter text-xs font-semibold text-chateau">
                <CircleCheck size={15} className="shrink-0" />
                Password berhasil diperbarui! Mengarahkan ke halaman Masuk...
              </p>
            )}

            <button
              type="submit"
              disabled={proses || berhasil || otp.length !== 6}
              className="w-full cursor-pointer rounded-xl bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {proses || berhasil ? 'Menyimpan...' : 'Simpan Password Baru'}
            </button>

            <div className="flex items-center justify-between pt-1 font-inter text-xs">
              <button
                type="button"
                disabled={proses || berhasil}
                onClick={() => {
                  setTahap('email')
                  setGalat('')
                }}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-mako hover:text-zodiac disabled:opacity-50"
              >
                <ArrowLeft size={14} /> Ganti email
              </button>
              <button
                type="button"
                disabled={proses || berhasil || countdown > 0}
                onClick={mintaOtp}
                className="cursor-pointer font-bold text-pelorous hover:underline disabled:cursor-not-allowed disabled:text-mako/50 disabled:no-underline"
              >
                {countdown > 0 ? `Kirim ulang (${formatDetik(countdown)})` : 'Kirim ulang OTP'}
              </button>
            </div>
          </form>
        )}

        <p className="mt-5 text-center font-inter text-xs text-mako">
          Ingat password Anda?{' '}
          <Link to="/masuk" state={lokasi.state} className="font-bold text-pelorous hover:underline">
            Kembali ke Masuk
          </Link>
        </p>
      </div>
    </div>
  )
}
