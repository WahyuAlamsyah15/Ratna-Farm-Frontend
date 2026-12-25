import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { AdminProvider } from '../../context/AdminContext'

// Pelindung semua halaman /admin/* + hanya memuat AdminProvider setelah terautentikasi
export default function WajibAdmin() {
  const { admin, token, memeriksa } = useAdminAuth()
  const lokasi = useLocation()

  if (memeriksa) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zumthor font-inter text-sm text-mako">
        Memeriksa sesi admin...
      </div>
    )
  }

  if (!admin || !token) {
    return <Navigate to="/admin/login" replace state={{ dari: lokasi.pathname }} />
  }

  return (
    <AdminProvider>
      <Outlet />
    </AdminProvider>
  )
}
