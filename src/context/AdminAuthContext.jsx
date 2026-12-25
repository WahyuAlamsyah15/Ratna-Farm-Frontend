import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import useLocalStorage from '../hooks/useLocalStorage'
import {
  ambilAdminApi,
  loginAdminApi,
  logoutAdminApi,
  pakaiApi,
  setOnUnauthorized,
} from '../utils/api'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useLocalStorage('ratna-farm-sesi-admin', null)
  const [token, setToken] = useLocalStorage('ratna-farm-token-admin', null)
  const [memeriksa, setMemeriksa] = useState(Boolean(pakaiApi && token))

  const bersihkanSesi = useCallback(() => {
    setAdmin(null)
    setToken(null)
  }, [setAdmin, setToken])

  useEffect(() => {
    setOnUnauthorized(bersihkanSesi)
    return () => setOnUnauthorized(null)
  }, [bersihkanSesi])

  // Verifikasi token tersimpan ke GET /api/user agar sesi kedaluwarsa/dicabut langsung keluar
  useEffect(() => {
    if (!pakaiApi || !token) {
      setMemeriksa(false)
      return
    }
    const ctrl = new AbortController()
    setMemeriksa(true)
    ambilAdminApi(token, ctrl.signal)
      .then((user) => {
        if (user?.id_admin) setAdmin(user)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        if (err.status === 401 || err.status === 403) bersihkanSesi()
      })
      .finally(() => setMemeriksa(false))
    return () => ctrl.abort()
  }, [token, setAdmin, bersihkanSesi])

  async function masukAdmin(username, password) {
    try {
      const data = await loginAdminApi(username.trim(), password)
      setAdmin(data.user)
      setToken(data.token)
      return { ok: true, admin: data.user }
    } catch (err) {
      return { ok: false, pesan: err.message || 'Username atau kata sandi salah.' }
    }
  }

  async function keluarAdmin() {
    const aktif = token
    bersihkanSesi()
    if (!aktif) return
    try {
      await logoutAdminApi(aktif)
    } catch {
      // Sesi lokal tetap dibersihkan meski server gagal dijangkau
    }
  }

  return (
    <AdminAuthContext.Provider
      value={{ admin, token, memeriksa, masukAdmin, keluarAdmin }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  return useContext(AdminAuthContext)
}
