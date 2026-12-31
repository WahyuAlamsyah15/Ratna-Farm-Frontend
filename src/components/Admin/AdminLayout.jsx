import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ClipboardList, Package, ChartColumn, BellRing, BookOpen, ShieldBan,
  LogOut, Menu, X, ExternalLink, RefreshCw, AlertTriangle,
} from 'lucide-react'
import logo from '../../assets/logo.png'
import TombolTema from '../TombolTema'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { useAdmin } from '../../context/AdminContext'

const menu = [
  { to: '/admin', label: 'Dashboard', ikon: LayoutDashboard, tepat: true },
  { to: '/admin/pesanan', label: 'Pesanan', ikon: ClipboardList },
  { to: '/admin/produk', label: 'Produk & Stok', ikon: Package },
  { to: '/admin/laporan', label: 'Laporan Penjualan', ikon: ChartColumn },
  { to: '/admin/alert', label: 'Alert Calon Mitra', ikon: BellRing, lencana: 'alert' },
  { to: '/admin/faq', label: 'FAQ Chatbot', ikon: BookOpen },
  { to: '/admin/blokir-ip', label: 'Blokir IP', ikon: ShieldBan },
]

function Sidebar({ onPilih }) {
  const { daftarAlert } = useAdmin()
  const baru = daftarAlert.filter((a) => a.status === 'TERKIRIM').length

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
      {menu.map(({ to, label, ikon: Ikon, tepat, lencana }) => (
        <NavLink
          key={to}
          to={to}
          end={tepat}
          onClick={onPilih}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 font-jakarta text-sm font-semibold transition ${
              isActive
                ? 'admin-nav-active bg-white text-zodiac shadow'
                : 'text-white/80 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <Ikon size={18} />
          <span className="flex-1">{label}</span>
          {lencana === 'alert' && baru > 0 && (
            <span className="rounded-full bg-thunderbird px-2 py-0.5 text-[10px] font-bold text-white">{baru}</span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export default function AdminLayout() {
  const { admin, keluarAdmin } = useAdminAuth()
  const { daftarAlert, alertMasuk, tutupAlertMasuk, galatMuat, memuatAdmin, muatSemuaAdmin } = useAdmin()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [buka, setBuka] = useState(false)
  const jumlahAlertBaru = daftarAlert.filter((a) => a.status === 'TERKIRIM').length

  useEffect(() => {
    setBuka(false)
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    if (!alertMasuk) return
    const timer = setTimeout(tutupAlertMasuk, 10_000)
    return () => clearTimeout(timer)
  }, [alertMasuk, tutupAlertMasuk])

  useEffect(() => {
    if (!buka) return
    const tekan = (e) => e.key === 'Escape' && setBuka(false)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', tekan)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', tekan)
    }
  }, [buka])

  function keluar() {
    keluarAdmin()
    navigate('/admin/login', { replace: true })
  }

  const kepala = (
    <div className="flex items-center gap-2 px-5 py-5">
      <img src={logo} alt="Logo Ratna Farm" className="h-9 w-9 rounded-full bg-white object-contain p-0.5" />
      <div className="leading-tight">
        <p className="font-jakarta text-sm font-bold text-white">Ratna Farm</p>
        <p className="font-jakarta text-[9px] font-bold uppercase tracking-wide text-pelorous">Panel Admin</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-zumthor lg:flex">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-zodiac lg:flex">
        {kepala}
        <Sidebar />
        <div className="border-t border-white/10 p-4">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 font-inter text-xs text-white/70 hover:text-white">
            <ExternalLink size={14} /> Lihat website
          </a>
        </div>
      </aside>

      {/* Sidebar mobile */}
      {buka && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setBuka(false)} />
          <aside className="absolute left-0 top-0 flex h-dvh w-64 flex-col bg-zodiac shadow-2xl">
            <div className="flex items-center justify-between pr-3">
              {kepala}
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setBuka(false)}
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <Sidebar onPilih={() => setBuka(false)} />
            <div className="border-t border-white/10 p-4">
              <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 font-inter text-xs text-white/70 hover:text-white">
                <ExternalLink size={14} /> Lihat website
              </a>
            </div>
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-2 bg-white px-4 shadow-sm md:px-8">
          <button
            type="button"
            aria-label="Buka menu"
            onClick={() => setBuka(!buka)}
            className="-ml-2 rounded-lg p-2 text-zodiac hover:bg-zumthor lg:hidden"
          >
            {buka ? <X size={22} /> : <Menu size={22} />}
          </button>
          <p className="hidden font-jakarta text-sm font-semibold text-mako lg:block">Panel Admin Ratna Farm</p>
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <TombolTema className="shrink-0" />
            <Link
              to="/admin/alert"
              aria-label={
                jumlahAlertBaru > 0
                  ? `${jumlahAlertBaru} alert calon mitra belum ditindaklanjuti`
                  : 'Alert calon mitra'
              }
              title="Alert Calon Mitra"
              className="relative shrink-0 rounded-lg p-2 text-zodiac transition hover:bg-zumthor"
            >
              <BellRing size={19} className={jumlahAlertBaru > 0 ? 'text-zodiac' : 'text-mako'} />
              {jumlahAlertBaru > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-thunderbird px-1 font-jakarta text-[10px] font-bold leading-none text-white">
                  {jumlahAlertBaru > 99 ? '99+' : jumlahAlertBaru}
                </span>
              )}
            </Link>
            <div className="min-w-0 max-w-[120px] text-right leading-tight sm:max-w-none">
              <p className="truncate font-jakarta text-sm font-bold text-zodiac">{admin?.nama}</p>
              <p className="truncate font-inter text-[10px] text-mako">{admin?.peran}</p>
            </div>
            <button
              type="button"
              onClick={keluar}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-zodiac px-3 py-2 font-jakarta text-xs font-bold text-white hover:brightness-125 active:scale-95"
            >
              <LogOut size={14} className="text-thunderbird" /> Keluar
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
          {galatMuat && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-thunderbird/20 bg-thunderbird/10 px-4 py-3 font-inter text-xs font-medium text-thunderbird"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                {galatMuat}
              </span>
              <button
                type="button"
                disabled={memuatAdmin}
                onClick={() => muatSemuaAdmin()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zodiac px-3 py-1.5 font-jakarta text-[11px] font-bold text-white hover:brightness-125 disabled:opacity-60"
              >
                <RefreshCw size={12} className={memuatAdmin ? 'animate-spin' : ''} />
                {memuatAdmin ? 'Memuat...' : 'Muat Ulang'}
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {alertMasuk && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 z-50 rounded-2xl border border-pelorous/30 bg-zodiac p-4 text-white shadow-2xl sm:left-auto sm:w-80"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-thunderbird text-white">
              <BellRing size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-jakarta text-xs font-extrabold text-white">Alert Calon Mitra Baru</p>
                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  onClick={tutupAlertMasuk}
                  className="-mr-1 -mt-1 rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="mt-0.5 truncate font-jakarta text-xs font-bold text-[#7fd6e6]">
                {alertMasuk.nama_calon_mitra}
              </p>
              <p className="mt-0.5 line-clamp-2 font-inter text-[11px] leading-snug text-white/85">
                {alertMasuk.ringkasan}
              </p>
              <Link
                to="/admin/alert"
                onClick={tutupAlertMasuk}
                className="admin-toast-btn mt-2.5 inline-flex items-center rounded-lg bg-white px-3 py-1.5 font-jakarta text-[11px] font-bold text-zodiac hover:bg-zumthor"
              >
                Lihat Alert
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
