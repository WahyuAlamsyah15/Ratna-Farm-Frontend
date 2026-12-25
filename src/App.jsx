import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ChatCS from './components/ChatCS'
import Beranda from './pages/Beranda'
import TentangBioflok from './pages/TentangBioflok'
import Kemitraan from './pages/Kemitraan'
import Produk from './pages/Produk'
import DetailProduk from './pages/DetailProduk'
import Keranjang from './pages/Keranjang'
import Checkout from './pages/Checkout'
import LacakPesanan from './pages/LacakPesanan'
import Masuk from './pages/Masuk'
import Daftar from './pages/Daftar'
import LupaPassword from './pages/LupaPassword'
import Riwayat from './pages/Riwayat'
import WajibAdmin from './components/Admin/WajibAdmin'

// Halaman admin dimuat terpisah (code-splitting) agar pengunjung publik tidak mengunduhnya
const AdminLayout = lazy(() => import('./components/Admin/AdminLayout'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const DaftarPesanan = lazy(() => import('./pages/admin/DaftarPesanan'))
const DetailPesanan = lazy(() => import('./pages/admin/DetailPesanan'))
const KelolaProduk = lazy(() => import('./pages/admin/KelolaProduk'))
const Laporan = lazy(() => import('./pages/admin/Laporan'))
const AlertMitra = lazy(() => import('./pages/admin/AlertMitra'))
const KelolaFaq = lazy(() => import('./pages/admin/KelolaFaq'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

const fallbackAdmin = (
  <div className="flex min-h-screen items-center justify-center bg-zumthor font-inter text-sm text-mako">
    Memuat halaman admin...
  </div>
)

export default function App() {
  const { pathname } = useLocation()
  const halamanAdmin = pathname.startsWith('/admin')

  return (
    <>
      <ScrollToTop />
      {!halamanAdmin && <Navbar />}
      <main>
        <Suspense fallback={fallbackAdmin}>
          <Routes>
            {/* ===== Halaman pelanggan ===== */}
            <Route path="/" element={<Beranda />} />
            <Route path="/tentang-bioflok" element={<TentangBioflok />} />
            <Route path="/kemitraan" element={<Kemitraan />} />
            <Route path="/produk" element={<Produk />} />
            <Route path="/produk/:slug" element={<DetailProduk />} />
            <Route path="/keranjang" element={<Keranjang />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/lacak-pesanan" element={<LacakPesanan />} />
            <Route path="/masuk" element={<Masuk />} />
            <Route path="/daftar" element={<Daftar />} />
            <Route path="/lupa-password" element={<LupaPassword />} />
            <Route path="/riwayat" element={<Riwayat />} />

            {/* ===== Halaman admin (lazy) ===== */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route element={<WajibAdmin />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<Dashboard />} />
                <Route path="/admin/pesanan" element={<DaftarPesanan />} />
                <Route path="/admin/pesanan/:kode" element={<DetailPesanan />} />
                <Route path="/admin/produk" element={<KelolaProduk />} />
                <Route path="/admin/laporan" element={<Laporan />} />
                <Route path="/admin/alert" element={<AlertMitra />} />
                <Route path="/admin/faq" element={<KelolaFaq />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </main>
      {!halamanAdmin && <Footer />}
      {!halamanAdmin && <ChatCS />}
    </>
  )
}
