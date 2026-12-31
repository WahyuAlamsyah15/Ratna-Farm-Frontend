import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  ambilPelangganApi,
  daftarPelangganApi,
  kirimOtpDaftarApi,
  loginPelangganApi,
  logoutPelangganApi,
  pakaiApi,
  setOnCustomerUnauthorized,
} from '../utils/api'

const KUNCI_USER = 'ratna-farm-pelanggan'
const KUNCI_TOKEN = 'ratna-farm-token-pelanggan'

function baca(kunci, awal) {
  try {
    const tersimpan = JSON.parse(localStorage.getItem(kunci))
    return tersimpan ?? awal
  } catch {
    return awal
  }
}

function normalisasiUser(u) {
  if (!u) return null
  return {
    id: u.id_pelanggan ?? u.id,
    id_pelanggan: u.id_pelanggan ?? u.id,
    nama: u.nama,
    email: u.email,
    noWhatsapp: u.no_whatsapp ?? u.noWhatsapp ?? '',
  }
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [pengguna, setPengguna] = useState(() => normalisasiUser(baca(KUNCI_USER, null)))
  const [token, setToken] = useState(() => baca(KUNCI_TOKEN, null))

  const bersihkanSesi = useCallback(() => {
    setPengguna(null)
    setToken(null)
    localStorage.removeItem(KUNCI_USER)
    localStorage.removeItem(KUNCI_TOKEN)
  }, [])

  useEffect(() => {
    setOnCustomerUnauthorized(bersihkanSesi)
    return () => setOnCustomerUnauthorized(null)
  }, [bersihkanSesi])

  useEffect(() => {
    if (pengguna) localStorage.setItem(KUNCI_USER, JSON.stringify(pengguna))
    else localStorage.removeItem(KUNCI_USER)
  }, [pengguna])

  useEffect(() => {
    if (token) localStorage.setItem(KUNCI_TOKEN, JSON.stringify(token))
    else localStorage.removeItem(KUNCI_TOKEN)
  }, [token])

  // Verifikasi token pelanggan tersimpan saat aplikasi dimuat
  useEffect(() => {
    if (!pakaiApi || !token) return
    const ctrl = new AbortController()
    ambilPelangganApi(token, ctrl.signal)
      .then((u) => {
        if (u) setPengguna(normalisasiUser(u))
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        if (err.status === 401 || err.status === 403) bersihkanSesi()
      })
    return () => ctrl.abort()
  }, [token, bersihkanSesi])

  async function kirimOtpDaftar({ nama, email, noWhatsapp, password }) {
    if (!pakaiApi) {
      return { ok: false, galat: 'Server belum terkonfigurasi (VITE_API_URL kosong).' }
    }
    try {
      const data = await kirimOtpDaftarApi({
        nama: nama.trim(),
        email: email.trim().toLowerCase(),
        no_whatsapp: noWhatsapp,
        password,
      })
      return { ok: true, data }
    } catch (err) {
      return {
        ok: false,
        galat: err.message || 'Gagal mengirim kode OTP.',
        retryAfter: err.data?.retry_after_seconds ?? null,
        otpActive: Boolean(err.data?.otp_active),
      }
    }
  }

  async function daftar({ nama, email, noWhatsapp, password, otp }) {
    if (!pakaiApi) {
      return { ok: false, galat: 'Server belum terkonfigurasi (VITE_API_URL kosong).' }
    }
    try {
      await daftarPelangganApi({
        nama: nama.trim(),
        email: email.trim().toLowerCase(),
        no_whatsapp: noWhatsapp,
        password,
        otp,
      })
      return { ok: true }
    } catch (err) {
      return { ok: false, galat: err.message || 'Pendaftaran gagal.' }
    }
  }

  async function masuk(email, password) {
    if (!pakaiApi) {
      return { ok: false, galat: 'Server belum terkonfigurasi (VITE_API_URL kosong).' }
    }
    try {
      const data = await loginPelangganApi(email.trim().toLowerCase(), password)
      setPengguna(normalisasiUser(data.user))
      setToken(data.token)
      return { ok: true }
    } catch (err) {
      return { ok: false, galat: err.message || 'Email atau password salah.' }
    }
  }

  async function keluar() {
    const aktif = token
    bersihkanSesi()
    if (!pakaiApi || !aktif) return
    try {
      await logoutPelangganApi(aktif)
    } catch {
      // Sesi lokal tetap dibersihkan
    }
  }

  return (
    <AuthContext.Provider value={{ pengguna, token, kirimOtpDaftar, daftar, masuk, keluar }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
