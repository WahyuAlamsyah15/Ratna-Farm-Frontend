import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { useKeranjang } from '../context/KeranjangContext'
import { useAuth } from '../context/AuthContext'
import { useProduk } from '../context/ProdukContext'
import { adaPreorder } from '../data/stok'
import {
  batalkanPesananApi,
  buatQrisApi,
  checkoutApi,
  hitungOngkirApi,
  kirimOtpCheckoutApi,
  pakaiApi,
} from '../utils/api'
import FormPenerima from '../components/Checkout/FormPenerima'
import MetodeTerima from '../components/Checkout/MetodeTerima'
import FormAlamat from '../components/Checkout/FormAlamat'
import RingkasanPesanan from '../components/Checkout/RingkasanPesanan'
import PembayaranQris from '../components/Checkout/PembayaranQris'
import PopupStok from '../components/Produk/PopupStok'

const KUNCI_DRAF_CHECKOUT = 'ratna-farm-checkout-draf'
const TTL_DRAF_MS = 30 * 60 * 1000

function normalisasiWa(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  return `+62${digits.replace(/^62/, '').replace(/^0/, '')}`
}

function bacaDrafCheckout() {
  try {
    const mentah = JSON.parse(localStorage.getItem(KUNCI_DRAF_CHECKOUT))
    if (!mentah || typeof mentah !== 'object') return null
    if (!mentah.disimpanPada || Date.now() - Number(mentah.disimpanPada) > TTL_DRAF_MS) {
      localStorage.removeItem(KUNCI_DRAF_CHECKOUT)
      return null
    }
    return mentah
  } catch {
    return null
  }
}

function hapusDrafCheckout() {
  try {
    localStorage.removeItem(KUNCI_DRAF_CHECKOUT)
  } catch {
    // Abaikan jika penyimpanan browser dinonaktifkan
  }
}

function sisaDetik(until, now) {
  if (!until) return 0
  return Math.max(0, Math.ceil((until - now) / 1000))
}

export default function Checkout() {
  const navigate = useNavigate()
  const {
    itemsTerpilih: items,
    subtotalTerpilih: subtotal,
    hapusTerpilih,
    memuat: memuatKeranjang,
  } = useKeranjang()
  const { pengguna, token: customerToken } = useAuth()
  const { produk: semuaProduk, muatUlang: muatUlangProduk } = useProduk()

  const [drafAwal] = useState(bacaDrafCheckout)
  const [baru, setBaru] = useState(null)
  const [sedangKirim, setSedangKirim] = useState(false)
  const [galatCheckout, setGalatCheckout] = useState('')
  const [form, setForm] = useState(() => ({
    nama: drafAwal?.form?.nama || pengguna?.nama || '',
    whatsapp:
      drafAwal?.form?.whatsapp ||
      (pengguna?.noWhatsapp ?? '').replace(/^\+62/, ''),
    catatan: drafAwal?.form?.catatan || '',
  }))
  const [alamat, setAlamat] = useState(() => ({
    alamat: drafAwal?.alamat?.alamat || '',
    kota: drafAwal?.alamat?.kota || '',
    kodePos: drafAwal?.alamat?.kodePos || '',
  }))
  const [titik, setTitik] = useState(() => {
    const t = drafAwal?.titik
    return t && Number.isFinite(t.lat) && Number.isFinite(t.lng)
      ? { lat: t.lat, lng: t.lng }
      : null
  })
  const [titikWajib, setTitikWajib] = useState(false)
  const [diluarWilayah, setDiluarWilayah] = useState(false)
  const [terima, setTerima] = useState(() =>
    drafAwal?.terima === 'ambil' ? 'ambil' : 'diantar',
  )
  const [infoOngkir, setInfoOngkir] = useState({
    ongkir: null,
    jarakKm: null,
    sumberJarak: null,
    rute: null,
    estimasiMenit: null,
    keterangan: 'Tandai titik lokasi di peta',
  })
  const [masalahStok, setMasalahStok] = useState(null)
  const [dibatalkan, setDibatalkan] = useState(false)
  const [otp, setOtp] = useState('')
  const [sedangKirimOtp, setSedangKirimOtp] = useState(false)
  const [otpSesi, setOtpSesi] = useState(() => {
    const o = drafAwal?.otpSesi
    if (!o?.noWa) return null
    const now = Date.now()
    if ((o.expiresUntil || 0) <= now && (o.resendUntil || 0) <= now) return null
    return o
  })
  const [sekarang, setSekarang] = useState(() => Date.now())
  const [infoOtp, setInfoOtp] = useState('')
  const [galatOtp, setGalatOtp] = useState('')

  const wajibOtp = !pengguna
  const diantar = terima === 'diantar'
  const kgTotal = items.reduce((jumlah, i) => jumlah + i.kg, 0)
  const preorder = adaPreorder(items, semuaProduk)

  const noWaAktif = normalisasiWa(form.whatsapp)
  const otpCocok = Boolean(otpSesi && noWaAktif && otpSesi.noWa === noWaAktif)
  const hitungMundurOtp = otpCocok ? sisaDetik(otpSesi.resendUntil, sekarang) : 0
  const sisaBerlakuOtp = otpCocok ? sisaDetik(otpSesi.expiresUntil, sekarang) : 0
  const infoOtpTampil =
    infoOtp ||
    (sisaBerlakuOtp > 0
      ? 'Kode OTP sudah dikirim & masih berlaku — langsung tempel 6 digit kode dari WhatsApp Anda.'
      : '')

  // Lengkapi nama/WA dari akun bila user login termuat setelah render pertama
  useEffect(() => {
    if (!pengguna) return
    setForm((f) => ({
      ...f,
      nama: f.nama || pengguna.nama || '',
      whatsapp: f.whatsapp || (pengguna.noWhatsapp ?? '').replace(/^\+62/, ''),
    }))
  }, [pengguna])

  // Simpan draf form & timer OTP di localStorage agar tidak hilang saat browser HP reload sepulang dari WA
  useEffect(() => {
    if (baru || sedangKirim) return
    const adaIsi =
      form.nama.trim() ||
      form.whatsapp.trim() ||
      form.catatan.trim() ||
      alamat.alamat.trim() ||
      alamat.kota.trim() ||
      alamat.kodePos.trim() ||
      titik ||
      terima !== 'diantar' ||
      otpSesi
    if (!adaIsi) return
    try {
      localStorage.setItem(
        KUNCI_DRAF_CHECKOUT,
        JSON.stringify({
          disimpanPada: Date.now(),
          form,
          alamat,
          titik,
          terima,
          otpSesi,
        }),
      )
    } catch {
      // Abaikan jika penyimpanan browser dinonaktifkan
    }
  }, [baru, sedangKirim, form, alamat, titik, terima, otpSesi])

  // Hitung mundur berbasis jam nyata agar akurat meski tab sempat dibekukan saat buka WhatsApp
  useEffect(() => {
    if (!otpCocok || (hitungMundurOtp <= 0 && sisaBerlakuOtp <= 0)) return
    const perbarui = () => setSekarang(Date.now())
    const timer = setInterval(perbarui, 1000)
    document.addEventListener('visibilitychange', perbarui)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', perbarui)
    }
  }, [otpCocok, hitungMundurOtp, sisaBerlakuOtp])

  // Hitung ongkir & validasi Jabodetabek langsung di BE_V2 (Mapbox Directions / Haversine)
  useEffect(() => {
    if (!diantar) {
      setInfoOngkir({
        ongkir: 0,
        jarakKm: 0,
        sumberJarak: 'ambil_sendiri',
        rute: null,
        estimasiMenit: null,
        keterangan: 'Ambil sendiri, gratis',
      })
      setDiluarWilayah(false)
      return
    }
    if (!titik) {
      setInfoOngkir({
        ongkir: null,
        jarakKm: null,
        sumberJarak: null,
        rute: null,
        estimasiMenit: null,
        keterangan: 'Tandai titik lokasi di peta',
      })
      return
    }
    if (!pakaiApi) return

    const ctrl = new AbortController()
    setInfoOngkir((prev) => ({ ...prev, rute: null, estimasiMenit: null }))
    hitungOngkirApi({ titik, beratKg: kgTotal, metode: terima }, ctrl.signal)
      .then((res) => {
        setDiluarWilayah(false)
        setInfoOngkir({
          ongkir: res.ongkir,
          jarakKm: res.jarakKm,
          sumberJarak: res.sumberJarak,
          rute: res.rute,
          estimasiMenit: res.estimasiMenit,
          keterangan: res.keterangan,
        })
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        if (err.status === 422 && err.data?.dalam_jabodetabek === false) {
          setDiluarWilayah(true)
          setTitik(null)
          setInfoOngkir({
            ongkir: null,
            jarakKm: null,
            sumberJarak: null,
            rute: null,
            estimasiMenit: null,
            keterangan: err.message,
          })
        } else {
          setInfoOngkir({
            ongkir: null,
            jarakKm: null,
            sumberJarak: null,
            rute: null,
            estimasiMenit: null,
            keterangan: 'Gagal menghitung ongkir dari server',
          })
        }
      })
    return () => ctrl.abort()
  }, [diantar, titik, kgTotal, terima])

  if (memuatKeranjang && items.length === 0 && !baru) {
    return (
      <div className="bg-zumthor px-4 py-20 text-center font-inter text-sm text-mako">
        Memuat data keranjang...
      </div>
    )
  }

  if (items.length === 0 && !baru) return <Navigate to="/keranjang" replace />

  const { ongkir, jarakKm, sumberJarak, rute, estimasiMenit, keterangan } = infoOngkir
  const total = subtotal + (ongkir ?? 0)

  function ubahForm(e) {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    if (name === 'whatsapp') {
      setOtp('')
      setInfoOtp('')
      setGalatOtp('')
    }
  }
  function ubahAlamat(e) {
    setAlamat({ ...alamat, [e.target.name]: e.target.value })
  }
  function isiAlamat(data) {
    setAlamat((a) => ({ ...a, ...data }))
  }

  async function mintaOtpCheckout() {
    if (sedangKirimOtp || hitungMundurOtp > 0) return
    setGalatOtp('')
    setInfoOtp('')
    if (!pakaiApi) {
      setGalatOtp('Server backend (VITE_API_URL) belum terkonfigurasi.')
      return
    }
    const nama = form.nama.trim()
    const waDigits = form.whatsapp.replace(/\D/g, '')
    if (!nama || waDigits.length < 9) {
      setGalatOtp('Isi nama lengkap dan nomor WhatsApp aktif terlebih dahulu.')
      return
    }
    const noWa = normalisasiWa(form.whatsapp)
    setSedangKirimOtp(true)
    try {
      const res = await kirimOtpCheckoutApi({ nama, noKontak: noWa })
      const now = Date.now()
      const resendSec = Number(res?.resend_after_seconds ?? 300)
      const expiresSec = Number(res?.expires_in_seconds ?? 300)
      setOtpSesi({
        noWa,
        resendUntil: now + resendSec * 1000,
        expiresUntil: now + expiresSec * 1000,
      })
      setSekarang(now)
      setInfoOtp('Kode OTP 6 digit telah dikirim ke WhatsApp Anda (berlaku 5 menit).')
    } catch (err) {
      if (err.data?.retry_after_seconds && err.data?.otp_active) {
        const now = Date.now()
        const until = now + Number(err.data.retry_after_seconds) * 1000
        setOtpSesi((prev) => ({
          noWa,
          resendUntil: until,
          expiresUntil: Math.max(prev?.expiresUntil ?? 0, until),
        }))
        setSekarang(now)
      }
      setGalatOtp(err.message || 'Gagal mengirim kode OTP ke WhatsApp.')
    } finally {
      setSedangKirimOtp(false)
    }
  }

  async function buatPesanan(e) {
    e.preventDefault()
    if (baru || sedangKirim) return
    setDibatalkan(false)
    setGalatCheckout('')
    if (diantar && !titik) {
      setTitikWajib(true)
      return
    }

    if (!pakaiApi) {
      setGalatCheckout('Server backend (VITE_API_URL) belum terkonfigurasi.')
      return
    }
    if (wajibOtp && !/^\d{6}$/.test(otp.trim())) {
      const msg = 'Verifikasi nomor WhatsApp terlebih dahulu: klik Kirim Kode OTP lalu masukkan 6 digit kodenya.'
      setGalatOtp(msg)
      setGalatCheckout(msg)
      return
    }

    const noWa = `+62${form.whatsapp.replace(/\D/g, '').replace(/^62/, '').replace(/^0/, '')}`
    let kodeBaru = ''
    let totalFinal = total
    let isPreorderFinal = preorder
    let qrisUrl = null
    let modeBayar = 'STATIC'
    let kedaluwarsaPada = null

    setSedangKirim(true)
    try {
      const res = await checkoutApi(
        {
          nama_penerima: form.nama,
          no_kontak: noWa,
          catatan: form.catatan || null,
          metode_terima: diantar ? 'DIANTAR' : 'AMBIL_SENDIRI',
          alamat_lengkap: diantar ? alamat.alamat : null,
          kota_kabupaten: diantar ? alamat.kota : null,
          kode_pos: diantar ? alamat.kodePos : null,
          latitude: diantar ? titik.lat : null,
          longitude: diantar ? titik.lng : null,
          metode: 'QRIS',
          ...(wajibOtp ? { otp: otp.trim() } : {}),
          items: items.map((i) => ({
            slug: i.slug,
            id_paket: i.idPaket ?? null,
            jumlah_kg: i.kg,
          })),
        },
        { customerToken },
      )
      kodeBaru = res.id_pesanan
      hapusDrafCheckout()
      if (wajibOtp) {
        setOtp('')
        setOtpSesi(null)
        setInfoOtp('')
        setGalatOtp('')
      }
      totalFinal = Number(res.total)
      isPreorderFinal = Boolean(res.is_preorder)
      kedaluwarsaPada = res.kedaluwarsa_pada ?? null

      // Simpan kode pesanan terakhir di browser agar pelanggan tanpa login tidak kehilangan ID pesanan
      try {
        const lama = JSON.parse(localStorage.getItem('ratna-farm-lacak-terakhir'))
        const daftar = Array.isArray(lama) ? lama : []
        localStorage.setItem(
          'ratna-farm-lacak-terakhir',
          JSON.stringify([kodeBaru, ...daftar.filter((k) => k !== kodeBaru)].slice(0, 3)),
        )
      } catch {
        // Abaikan jika penyimpanan browser dinonaktifkan
      }

      // Buat QRIS (otomatis Midtrans dinamis bila aktif, atau QRIS statis bila belum)
      try {
        const qris = await buatQrisApi(kodeBaru)
        qrisUrl = qris.qris_url ?? null
        modeBayar = qris.mode ?? 'STATIC'
        kedaluwarsaPada = qris.kedaluwarsa_pada ?? kedaluwarsaPada
      } catch (qErr) {
        await batalkanPesananApi(kodeBaru, 'Gagal menyiapkan transaksi QRIS.', {
          noKontak: noWa,
          customerToken,
        }).catch(() => {})
        setGalatCheckout(qErr.message || 'Gagal membuat transaksi QRIS.')
        setSedangKirim(false)
        return
      }
    } catch (err) {
      setGalatCheckout(err.message || 'Gagal terhubung ke server untuk membuat pesanan.')
      setSedangKirim(false)
      return
    }
    setSedangKirim(false)

    setBaru({
      kode: kodeBaru,
      total: totalFinal,
      preorder: isPreorderFinal,
      terima,
      qrisUrl,
      modeBayar,
      noKontak: noWa,
      buktiTerkirim: false,
      kedaluwarsaPada,
    })
  }

  function lunas() {
    muatUlangProduk()
  }

  async function buktiTerkirim() {
    setBaru((b) => (b ? { ...b, buktiTerkirim: true } : b))
    await hapusTerpilih()
    muatUlangProduk()
  }

  // Menutup pop-up sebelum lunas/upload bukti: batalkan pesanan agar stok langsung kembali.
  // Bila bukti sudah terkirim, jangan batalkan — arahkan ke halaman Lacak Pesanan.
  async function batalBayar() {
    if (baru?.buktiTerkirim) {
      navigate(`/lacak-pesanan?kode=${encodeURIComponent(baru.kode)}`, { replace: true })
      return
    }
    if (pakaiApi && baru?.kode) {
      await batalkanPesananApi(baru.kode, 'Pop-up QRIS ditutup sebelum membayar.', {
        noKontak: baru.noKontak,
        customerToken,
      }).catch(() => {})
      muatUlangProduk()
    }
    setBaru(null)
    setDibatalkan(true)
  }

  async function batalPesanan() {
    if (pakaiApi && baru?.kode) {
      await batalkanPesananApi(baru.kode, 'Dibatalkan pelanggan saat pembayaran gagal.', {
        noKontak: baru.noKontak,
        customerToken,
      }).catch(() => {})
      muatUlangProduk()
    }
    setBaru(null)
    navigate('/produk')
  }

  async function pantau() {
    const kode = baru.kode
    if (!baru.buktiTerkirim) await hapusTerpilih()
    navigate(`/lacak-pesanan?kode=${encodeURIComponent(kode)}`, { replace: true })
  }

  return (
    <div className="bg-zumthor">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <Link to="/keranjang" aria-label="Kembali ke keranjang" className="inline-flex text-zodiac">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="mt-3 font-jakarta text-3xl font-extrabold text-zodiac md:text-4xl">
          Checkout Pesanan
        </h1>
        <p className="mt-2 max-w-xl font-inter text-sm leading-relaxed text-mako">
          Isi data pengiriman Anda. ID pesanan diterbitkan setelah pembayaran berhasil, tanpa
          registrasi akun.
        </p>

        {/* Progress stepper 3 tahap */}
        <ol aria-label="Tahap checkout" className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <li className="flex items-center gap-1.5 rounded-full bg-chateau/15 px-3 py-1 font-jakarta font-bold text-chateau">
            <Check size={13} strokeWidth={3} />
            1. Keranjang
          </li>
          <span className="text-mako/40">→</span>
          <li className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-jakarta font-bold ${baru ? 'bg-chateau/15 text-chateau' : 'bg-zodiac text-white'}`}>
            {baru && <Check size={13} strokeWidth={3} />}
            2. Pengiriman &amp; Data
          </li>
          <span className="text-mako/40">→</span>
          <li className={`rounded-full px-3 py-1 font-jakarta font-bold ${baru ? 'bg-zodiac text-white' : 'bg-white text-mako'}`}>
            3. Pembayaran QRIS
          </li>
        </ol>

        {galatCheckout && (
          <p role="alert" className="mt-4 max-w-xl rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-semibold text-thunderbird">
            {galatCheckout}
          </p>
        )}

        {dibatalkan && (
          <p className="mt-4 max-w-xl rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-semibold text-thunderbird">
            Pembayaran dibatalkan. Keranjang Anda masih tersimpan — tekan Buat Pesanan untuk mengulang pembayaran.
          </p>
        )}

        <form onSubmit={buatPesanan} className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            <FormPenerima
              form={form}
              onChange={ubahForm}
              wajibOtp={wajibOtp}
              otp={otp}
              onOtp={(v) => {
                setOtp(v)
                setGalatOtp('')
              }}
              onKirimOtp={mintaOtpCheckout}
              sedangKirimOtp={sedangKirimOtp}
              hitungMundurOtp={hitungMundurOtp}
              infoOtp={infoOtpTampil}
              galatOtp={galatOtp}
            />
            <MetodeTerima metode={terima} onMetode={setTerima} />
            {diantar && (
              <FormAlamat
                alamat={alamat}
                onChange={ubahAlamat}
                onIsi={isiAlamat}
                titik={titik}
                onTitik={setTitik}
                jarakKm={jarakKm}
                sumberJarak={sumberJarak}
                rute={rute}
                estimasiMenit={estimasiMenit}
                titikWajib={titikWajib}
                diluarWilayah={diluarWilayah}
                onTutupDiluar={() => setDiluarWilayah(false)}
              />
            )}
          </div>

          <RingkasanPesanan
            items={items}
            kgTotal={kgTotal}
            subtotal={subtotal}
            ongkir={ongkir}
            ketOngkir={keterangan}
            total={total}
            sedangBuat={baru !== null || sedangKirim}
            preorder={preorder}
          />
        </form>
      </div>

      {baru && (
        <PembayaranQris
          kode={baru.kode}
          total={baru.total}
          isPreorder={baru.preorder}
          metodeTerima={baru.terima}
          qrisUrl={baru.qrisUrl}
          modeBayar={baru.modeBayar}
          noKontak={baru.noKontak}
          kedaluwarsaPada={baru.kedaluwarsaPada}
          onLunas={lunas}
          onBuktiTerkirim={buktiTerkirim}
          onPantau={pantau}
          onTutup={batalBayar}
          onBatal={batalPesanan}
        />
      )}

      {masalahStok && (
        <PopupStok
          masalah={masalahStok}
          tombol="Ubah Jumlah di Keranjang"
          onTutup={() => {
            setMasalahStok(null)
            navigate('/keranjang')
          }}
        />
      )}
    </div>
  )
}
