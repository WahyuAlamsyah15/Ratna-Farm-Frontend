import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CircleCheck, Info, ShieldCheck, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Field, { inputClass } from '../components/Checkout/Field'

function formatWaInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.startsWith('62')) return `+${digits}`
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`
  return `+62${digits}`
}

function formatDetik(detik) {
  const m = String(Math.floor(detik / 60)).padStart(2, '0')
  const s = String(detik % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function Daftar() {
  const { pengguna, kirimOtpDaftar, daftar } = useAuth()
  const lokasi = useLocation()
  const navigate = useNavigate()
  const tujuan = lokasi.state?.dari ?? '/'
  const [form, setForm] = useState({ nama: '', email: '', whatsapp: '', password: '', ulang: '' })
  const [tahap, setTahap] = useState('form')
  const [otp, setOtp] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [waTujuan, setWaTujuan] = useState('')
  const [galat, setGalat] = useState('')
  const [proses, setProses] = useState(false)
  const [berhasil, setBerhasil] = useState(false)

  useEffect(() => {
    if (countdown <= 0) return undefined
    const timer = setInterval(() => setCountdown((s) => (s > 1 ? s - 1 : 0)), 1000)
    return () => clearInterval(timer)
  }, [countdown])

  if (pengguna) return <Navigate to={tujuan} replace />

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setGalat('')
  }

  async function mintaOtp(e) {
    e?.preventDefault()
    if (proses || berhasil) return
    if (form.password !== form.ulang) {
      setGalat('Password dan konfirmasi password tidak sama.')
      return
    }
    const noWhatsapp = formatWaInput(form.whatsapp)
    setProses(true)
    setGalat('')
    const hasil = await kirimOtpDaftar({
      nama: form.nama,
      email: form.email,
      noWhatsapp,
      password: form.password,
    })
    setProses(false)
    if (!hasil.ok) {
      if (hasil.retryAfter) setCountdown(hasil.retryAfter)
      setGalat(hasil.galat)
      return
    }
    setWaTujuan(hasil.data?.no_whatsapp || noWhatsapp)
    setCountdown(hasil.data?.resend_after_seconds ?? 300)
    setOtp('')
    setTahap('otp')
  }

  async function verifikasiDaftar(e) {
    e.preventDefault()
    if (proses || berhasil) return
    if (otp.length !== 6) {
      setGalat('Masukkan 6 digit kode OTP dari WhatsApp Anda.')
      return
    }
    setProses(true)
    setGalat('')
    const hasil = await daftar({
      nama: form.nama,
      email: form.email,
      noWhatsapp: waTujuan || formatWaInput(form.whatsapp),
      password: form.password,
      otp,
    })
    setProses(false)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      return
    }
    setBerhasil(true)
    setTimeout(() => {
      navigate('/masuk', {
        replace: true,
        state: { ...lokasi.state, baruDaftar: true, email: form.email.trim().toLowerCase() },
      })
    }, 1200)
  }

  return (
    <div className="bg-zumthor px-4 py-14 md:px-8">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-xl md:p-8">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zodiac text-white shadow-lg">
            {tahap === 'otp' ? <ShieldCheck size={24} /> : <UserPlus size={24} />}
          </span>
          <h1 className="mt-4 font-jakarta text-2xl font-extrabold text-zodiac">
            {tahap === 'otp' ? 'Verifikasi WhatsApp' : 'Daftar Akun'}
          </h1>
          <p className="mt-1.5 font-inter text-xs leading-relaxed text-mako">
            {tahap === 'otp'
              ? 'Masukkan 6 digit kode OTP yang dikirim bot WhatsApp Ratna Farm.'
              : 'Simpan semua pesanan Anda di Riwayat Pesanan. Tidak wajib untuk belanja.'}
          </p>
        </div>

        {tahap === 'form' ? (
          <form onSubmit={mintaOtp} className="mt-6 space-y-4">
            <Field label="Nama Lengkap *">
              <input
                name="nama"
                value={form.nama}
                onChange={ubah}
                required
                placeholder="Contoh: Budi Santoso"
                className={inputClass}
              />
            </Field>
            <Field label="Email *">
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={ubah}
                required
                autoComplete="email"
                placeholder="Nama@gmail.com"
                className={inputClass}
              />
            </Field>
            <Field label="Nomor WhatsApp *">
              <span className="relative block">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-inter text-xs text-zodiac">+62</span>
                <input
                  name="whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={form.whatsapp}
                  onChange={ubah}
                  required
                  placeholder="81234567890"
                  className={`${inputClass} pl-11`}
                />
              </span>
              <span className="mt-1 block font-inter text-[11px] text-mako">
                Kode OTP verifikasi akan dikirim otomatis ke nomor WhatsApp ini.
              </span>
            </Field>
            <Field label="Password * (minimal 8 karakter)">
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={ubah}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                className={inputClass}
              />
            </Field>
            <Field label="Ulangi Password *">
              <input
                name="ulang"
                type="password"
                value={form.ulang}
                onChange={ubah}
                required
                autoComplete="new-password"
                placeholder="Ketik ulang password"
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
          </form>
        ) : (
          <form onSubmit={verifikasiDaftar} className="mt-6 space-y-4">
            <div className="rounded-2xl bg-zumthor/70 px-4 py-3 text-center font-inter text-xs text-zodiac">
              Kode OTP dikirim ke <strong className="font-bold">{waTujuan}</strong>
              <p className="mt-0.5 text-[11px] text-mako">Berlaku selama 5 menit.</p>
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

            {galat && (
              <p className="flex items-center gap-1.5 font-inter text-[12px] font-semibold text-thunderbird">
                <Info size={13} className="shrink-0" />
                {galat}
              </p>
            )}

            {berhasil && (
              <p className="flex items-center gap-2 rounded-xl bg-chateau/10 px-3 py-2.5 font-inter text-xs font-semibold text-chateau">
                <CircleCheck size={15} className="shrink-0" />
                Daftar akun berhasil! Mengarahkan ke halaman Masuk...
              </p>
            )}

            <button
              type="submit"
              disabled={proses || berhasil || otp.length !== 6}
              className="w-full cursor-pointer rounded-xl bg-zodiac px-4 py-3 font-jakarta text-xs font-bold text-white transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {proses || berhasil ? 'Memverifikasi...' : 'Verifikasi & Daftar'}
            </button>

            <div className="flex items-center justify-between pt-1 font-inter text-xs">
              <button
                type="button"
                disabled={proses || berhasil}
                onClick={() => {
                  setTahap('form')
                  setGalat('')
                }}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-mako hover:text-zodiac disabled:opacity-50"
              >
                <ArrowLeft size={14} /> Ubah data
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
          Sudah punya akun?{' '}
          <Link to="/masuk" state={lokasi.state} className="font-bold text-pelorous hover:underline">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  )
}
