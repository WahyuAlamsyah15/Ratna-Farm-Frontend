import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { useKeranjang } from '../context/KeranjangContext'
import { usePesanan } from '../context/PesananContext'
import { useAuth } from '../context/AuthContext'
import { useProduk } from '../context/ProdukContext'
import { adaPreorder } from '../data/stok'
import { SIMULASI_PEMBAYARAN } from '../data/pembayaran'
import {
  batalkanPesananApi,
  buatQrisApi,
  checkoutApi,
  hitungOngkirApi,
  pakaiApi,
} from '../utils/api'
import { jamWib } from '../utils/format'
import { estimasiAwal } from '../utils/preorder'
import FormPenerima from '../components/Checkout/FormPenerima'
import MetodeTerima from '../components/Checkout/MetodeTerima'
import FormAlamat from '../components/Checkout/FormAlamat'
import RingkasanPesanan from '../components/Checkout/RingkasanPesanan'
import PembayaranQris from '../components/Checkout/PembayaranQris'
import PopupStok from '../components/Produk/PopupStok'

export default function Checkout() {
  const navigate = useNavigate()
  const { itemsTerpilih: items, subtotalTerpilih: subtotal, hapusTerpilih } = useKeranjang()
  const { tambahPesanan } = usePesanan()
  const { pengguna, token: customerToken } = useAuth()
  const { produk: semuaProduk, muatUlang: muatUlangProduk } = useProduk()

  const [baru, setBaru] = useState(null)
  const [sedangKirim, setSedangKirim] = useState(false)
  const [galatCheckout, setGalatCheckout] = useState('')
  const [form, setForm] = useState({
    nama: pengguna?.nama ?? '',
    whatsapp: (pengguna?.noWhatsapp ?? '').replace(/^\+62/, ''),
    catatan: '',
  })
  const [alamat, setAlamat] = useState({ alamat: '', kota: '', kodePos: '' })
  const [titik, setTitik] = useState(null)
  const [titikWajib, setTitikWajib] = useState(false)
  const [diluarWilayah, setDiluarWilayah] = useState(false)
  const [terima, setTerima] = useState('diantar')
  const [infoOngkir, setInfoOngkir] = useState({
    ongkir: null,
    jarakKm: null,
    keterangan: 'Tandai titik lokasi di peta',
  })
  const [masalahStok, setMasalahStok] = useState(null)
  const [dibatalkan, setDibatalkan] = useState(false)

  const diantar = terima === 'diantar'
  const kgTotal = items.reduce((jumlah, i) => jumlah + i.kg, 0)
  const preorder = adaPreorder(items, semuaProduk)

  // Hitung ongkir & validasi Jabodetabek langsung di BE_V2 (Mapbox Directions / Haversine)
  useEffect(() => {
    if (!diantar) {
      setInfoOngkir({ ongkir: 0, jarakKm: 0, keterangan: 'Ambil sendiri, gratis' })
      setDiluarWilayah(false)
      return
    }
    if (!titik) {
      setInfoOngkir({ ongkir: null, jarakKm: null, keterangan: 'Tandai titik lokasi di peta' })
      return
    }
    if (!pakaiApi) return

    const ctrl = new AbortController()
    hitungOngkirApi({ titik, beratKg: kgTotal, metode: terima }, ctrl.signal)
      .then((res) => {
        setDiluarWilayah(false)
        setInfoOngkir({
          ongkir: res.ongkir,
          jarakKm: res.jarakKm,
          keterangan: res.keterangan,
        })
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        if (err.status === 422 && err.data?.dalam_jabodetabek === false) {
          setDiluarWilayah(true)
          setTitik(null)
          setInfoOngkir({ ongkir: null, jarakKm: null, keterangan: err.message })
        } else {
          setInfoOngkir({ ongkir: null, jarakKm: null, keterangan: 'Gagal menghitung ongkir dari server' })
        }
      })
    return () => ctrl.abort()
  }, [diantar, titik, kgTotal, terima])

  if (items.length === 0 && !baru) return <Navigate to="/keranjang" replace />

  const { ongkir, jarakKm, keterangan } = infoOngkir
  const total = subtotal + (ongkir ?? 0)

  function ubahForm(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }
  function ubahAlamat(e) {
    setAlamat({ ...alamat, [e.target.name]: e.target.value })
  }
  function isiAlamat(data) {
    setAlamat((a) => ({ ...a, ...data }))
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

    const noWa = `+62${form.whatsapp.replace(/^0/, '')}`
    let kodeBaru = `RF-${Math.floor(10000 + Math.random() * 90000)}`
    let totalFinal = total
    let ongkirFinal = ongkir ?? 0
    let jarakFinal = jarakKm
    let isPreorderFinal = preorder
    let iso = new Date().toISOString()
    let qrisUrl = null
    let kedaluwarsaPada = null

    if (pakaiApi) {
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
            items: items.map((i) => ({
              slug: i.slug,
              id_paket: i.idPaket ?? null,
              jumlah_kg: i.kg,
            })),
          },
          { customerToken },
        )
        kodeBaru = res.id_pesanan
        totalFinal = Number(res.total)
        ongkirFinal = Number(res.biaya_ongkir ?? 0)
        jarakFinal = res.jarak_km
        isPreorderFinal = Boolean(res.is_preorder)
        iso = res.tanggal || iso
        kedaluwarsaPada = res.kedaluwarsa_pada ?? null

        // Buat QRIS asli lewat Midtrans di BE_V2 (bila server sudah terkonfigurasi Midtrans)
        try {
          const qris = await buatQrisApi(kodeBaru)
          qrisUrl = qris.qris_url ?? null
          kedaluwarsaPada = qris.kedaluwarsa_pada ?? kedaluwarsaPada
        } catch (qErr) {
          if (!(qErr.code === 'MIDTRANS_NOT_CONFIGURED' && SIMULASI_PEMBAYARAN)) {
            await batalkanPesananApi(kodeBaru, 'Gagal membuat QRIS di Midtrans.').catch(() => {})
            setGalatCheckout(qErr.message || 'Gagal membuat transaksi QRIS.')
            setSedangKirim(false)
            return
          }
        }
      } catch (err) {
        setGalatCheckout(err.message || 'Gagal membuat pesanan di server.')
        setSedangKirim(false)
        return
      }
      setSedangKirim(false)
    }

    const pesanan = {
      kode: kodeBaru,
      pemilik: pengguna?.email ?? null,
      dibuat: iso,
      items: items.map(({ slug, idPaket, varian, hargaPerKg, kg }) => ({
        slug,
        idPaket: idPaket ?? null,
        varian,
        hargaPerKg,
        kg,
      })),
      ongkir: ongkirFinal,
      jarakKm: jarakFinal,
      metodeBayar: 'qris',
      statusBayar: 'belum_dibayar',
      metodeTerima: terima,
      status: 'baru',
      isPreorder: isPreorderFinal,
      estimasiSiap: null,
      jam: [jamWib(iso)],
      estimasi: estimasiAwal(isPreorderFinal),
      penerima: {
        nama: form.nama,
        whatsapp: noWa,
        alamat: diantar
          ? `${alamat.alamat}, ${alamat.kota} ${alamat.kodePos}`
          : 'Ambil sendiri di Kolam Ratna Farm',
        catatan: form.catatan,
      },
      lokasi: diantar ? { ...titik, kota: alamat.kota, kodePos: alamat.kodePos } : null,
    }
    setBaru({
      kode: kodeBaru,
      total: totalFinal,
      preorder: isPreorderFinal,
      terima,
      qrisUrl,
      kedaluwarsaPada,
      pesanan,
    })
  }

  function lunas(dataLunas) {
    tambahPesanan({ ...baru.pesanan, ...dataLunas })
    muatUlangProduk()
  }

  // Menutup pop-up sebelum lunas: batalkan pesanan di server agar stok langsung kembali
  // dan mencegah pesanan ganda saat user menekan Buat Pesanan lagi (Activity Tab 2).
  async function batalBayar() {
    if (pakaiApi && baru?.kode) {
      await batalkanPesananApi(baru.kode, 'Pop-up QRIS ditutup sebelum membayar.').catch(() => {})
      muatUlangProduk()
    }
    setBaru(null)
    setDibatalkan(true)
  }

  async function batalPesanan() {
    if (pakaiApi && baru?.kode) {
      await batalkanPesananApi(baru.kode, 'Dibatalkan pelanggan saat pembayaran gagal.').catch(() => {})
      muatUlangProduk()
    }
    setBaru(null)
    navigate('/produk')
  }

  async function pantau() {
    const kode = baru.kode
    await hapusTerpilih()
    setBaru(null)
    navigate(`/lacak-pesanan?kode=${kode}`)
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
            <FormPenerima form={form} onChange={ubahForm} />
            <MetodeTerima metode={terima} onMetode={setTerima} />
            {diantar && (
              <FormAlamat
                alamat={alamat}
                onChange={ubahAlamat}
                onIsi={isiAlamat}
                titik={titik}
                onTitik={setTitik}
                jarakKm={jarakKm}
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
          kedaluwarsaPada={baru.kedaluwarsaPada}
          onLunas={lunas}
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
