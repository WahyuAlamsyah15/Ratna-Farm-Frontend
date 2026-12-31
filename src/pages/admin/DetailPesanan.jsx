import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  MessageCircle,
  Clock,
  Check,
  Copy,
  CircleCheck,
  CircleX,
  ZoomIn,
  Truck,
  Store,
  CreditCard,
  ExternalLink,
  ShieldBan,
  X,
} from 'lucide-react'
import { useAdmin } from '../../context/AdminContext'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { ambilGambarPrivatAdminApi } from '../../utils/api'
import { rupiah, tanggalPanjang, jamWib } from '../../utils/format'
import {
  ALUR_STATUS,
  STATUS_PESANAN_LABEL,
  STATUS_BAYAR_LABEL,
  NADA_STATUS_PESANAN,
  NADA_STATUS_BAYAR,
  METODE_TERIMA_LABEL,
} from '../../data/adminData'
import {
  Kartu,
  Lencana,
  Tombol,
  Isian,
  Modal,
  DialogKonfirmasi,
  inputAdmin,
} from '../../components/Admin/ui'

function linkWa(kontak) {
  const digits = String(kontak || '').replace(/\D/g, '').replace(/^0/, '62')
  return digits ? `https://wa.me/${digits}` : ''
}

function StepperPesanan({ statusPesanan, metodeTerima }) {
  if (statusPesanan === 'DIBATALKAN') {
    return (
      <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-thunderbird/10 px-3.5 py-2.5 font-inter text-xs font-semibold text-thunderbird">
        <CircleX size={16} className="shrink-0" />
        Pesanan ini telah dibatalkan. Stok produk otomatis dikembalikan.
      </div>
    )
  }

  const indeksAktif = ALUR_STATUS.indexOf(statusPesanan)
  const labelTahap = [
    'Baru',
    'Diproses',
    metodeTerima === 'DIANTAR' ? 'Dikirim' : 'Siap Diambil',
    'Selesai',
  ]

  return (
    <ol
      aria-label="Progres status pesanan"
      className="mt-4 grid grid-cols-4 gap-2 border-t border-zumthor pt-4"
    >
      {ALUR_STATUS.map((kodeTahap, idx) => {
        const selesai = indeksAktif > idx || (indeksAktif === ALUR_STATUS.length - 1 && idx === indeksAktif)
        const aktif = indeksAktif === idx && !selesai
        return (
          <li key={kodeTahap} className="relative flex flex-col items-center text-center">
            {idx > 0 && (
              <span
                aria-hidden="true"
                className={`absolute right-1/2 top-3.5 -z-0 h-0.5 w-full ${
                  indeksAktif >= idx ? 'bg-chateau' : 'bg-zumthor'
                }`}
              />
            )}
            <span
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full font-jakarta text-[11px] font-extrabold transition ${
                selesai
                  ? 'bg-chateau text-white'
                  : aktif
                    ? 'bg-zodiac text-white ring-4 ring-pelorous/25'
                    : 'bg-zumthor text-mako'
              }`}
            >
              {selesai ? <Check size={14} strokeWidth={3} /> : idx + 1}
            </span>
            <span
              className={`mt-1.5 font-jakarta text-[11px] leading-tight ${
                selesai || aktif ? 'font-bold text-zodiac' : 'font-medium text-mako'
              }`}
            >
              {labelTahap[idx]}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function SkeletonDetail() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-4 w-28 rounded bg-white" />
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="h-7 w-56 rounded bg-zumthor" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="h-16 rounded-xl bg-zumthor" />
          <div className="h-16 rounded-xl bg-zumthor" />
          <div className="h-16 rounded-xl bg-zumthor" />
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="h-64 rounded-2xl bg-white shadow-sm" />
        <div className="h-64 rounded-2xl bg-white shadow-sm" />
      </div>
    </div>
  )
}

export default function DetailPesanan() {
  const { kode } = useParams()
  const { token } = useAdminAuth()
  const { cariPesananAdmin, memuatAdmin, ubahStatusPesanan, verifikasiPembayaran } = useAdmin()
  const p = cariPesananAdmin(kode)

  const [catatan, setCatatan] = useState('')
  const [proses, setProses] = useState(false)
  const [pesanAksi, setPesanAksi] = useState(null)
  const [tersalin, setTersalin] = useState(false)

  const [urlBukti, setUrlBukti] = useState('')
  const [galatBukti, setGalatBukti] = useState('')
  const [perbesarBukti, setPerbesarBukti] = useState(false)
  const [konfirmasi, setKonfirmasi] = useState(null)

  const adaBuktiUpload =
    typeof p?.bukti_ref === 'string' && p.bukti_ref.startsWith('/api/admin/uploads/bukti/')

  useEffect(() => {
    if (!adaBuktiUpload || !token) {
      setUrlBukti('')
      setGalatBukti('')
      return
    }
    const ctrl = new AbortController()
    let objUrl = ''
    setGalatBukti('')
    ambilGambarPrivatAdminApi(token, p.bukti_ref, ctrl.signal)
      .then((blob) => {
        objUrl = URL.createObjectURL(blob)
        setUrlBukti(objUrl)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setGalatBukti('Foto bukti gagal dimuat.')
      })
    return () => {
      ctrl.abort()
      if (objUrl) URL.revokeObjectURL(objUrl)
    }
  }, [adaBuktiUpload, p?.bukti_ref, token])

  if (memuatAdmin && !p) return <SkeletonDetail />

  if (!p) {
    return (
      <div className="rounded-2xl bg-white py-16 text-center shadow-sm">
        <p className="font-jakarta text-xl font-extrabold text-zodiac">Pesanan tidak ditemukan</p>
        <p className="mt-1 font-inter text-xs text-mako">
          Periksa kembali kode pesanan #{kode} atau kembali ke daftar pesanan.
        </p>
        <Link
          to="/admin/pesanan"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-zodiac px-4 py-2 font-jakarta text-xs font-bold text-white hover:brightness-125"
        >
          <ArrowLeft size={14} /> Kembali ke Daftar Pesanan
        </Link>
      </div>
    )
  }

  const lunas = p.status_bayar === 'TERBAYAR'
  const dibatalkan = p.status_pesanan === 'DIBATALKAN'
  const perluVerifikasiBayar = !lunas && !dibatalkan
  const indeks = ALUR_STATUS.indexOf(p.status_pesanan)
  const berikutnya = indeks >= 0 && indeks < ALUR_STATUS.length - 1 ? ALUR_STATUS[indeks + 1] : null
  const bisaBatal = ['BARU', 'DIPROSES'].includes(p.status_pesanan)
  const subtotal = p.items.reduce((j, i) => j + Number(i.subtotal), 0)
  const totalKg = Math.round(p.items.reduce((j, i) => j + Number(i.jumlah_kg || 0), 0) * 100) / 100
  const adaSegar = p.items.some((i) => i.varian === 'SEGAR')
  const diantar = p.metode_terima === 'DIANTAR'
  const mapsUrl =
    p.alamat?.latitude != null && p.alamat?.longitude != null
      ? `https://www.google.com/maps?q=${encodeURIComponent(`${p.alamat.latitude},${p.alamat.longitude}`)}`
      : ''

  const labelAksi = {
    DIPROSES: 'Mulai Proses Pesanan',
    DIKIRIM_SIAP_DIAMBIL: diantar ? 'Tandai Dikirim' : 'Tandai Siap Diambil',
    SELESAI: 'Tandai Selesai',
  }

  function salinKode() {
    navigator.clipboard?.writeText(p.id_pesanan)
    setTersalin(true)
    setTimeout(() => setTersalin(false), 1500)
  }

  function mintaKonfirmasiStatus(statusBaru) {
    const batal = statusBaru === 'DIBATALKAN'
    const detail = [
      ['ID Pesanan', `#${p.id_pesanan}`],
      ['Penerima', p.nama_penerima],
      ['Status Tujuan', STATUS_PESANAN_LABEL[statusBaru]],
      ...(batal ? [['Total Pesanan', rupiah(p.total)]] : []),
      ...(catatan.trim() ? [['Catatan', catatan.trim()]] : []),
    ]
    setKonfirmasi({
      jenis: 'status',
      nilai: statusBaru,
      nada: batal ? 'bahaya' : statusBaru === 'SELESAI' ? 'sukses' : 'utama',
      judul: batal ? 'Batalkan Pesanan?' : `${labelAksi[statusBaru]}?`,
      deskripsi: batal
        ? 'Pesanan dibatalkan permanen, stok ikan otomatis dikembalikan, dan notifikasi WhatsApp dikirim ke pembeli.'
        : 'Perubahan status bersifat satu arah dan notifikasi WhatsApp akan langsung dikirim ke pembeli.',
      labelKonfirmasi: batal ? 'Ya, Batalkan Pesanan' : `Ya, ${labelAksi[statusBaru]}`,
      detail,
    })
  }

  function mintaKonfirmasiBayar(statusBayar) {
    const terima = statusBayar === 'TERBAYAR'
    const detail = [
      ['ID Pesanan', `#${p.id_pesanan}`],
      ['Penerima', p.nama_penerima],
      ['Total Tagihan', rupiah(p.total)],
      ...(catatan.trim() ? [['Catatan', catatan.trim()]] : []),
    ]
    setKonfirmasi({
      jenis: 'bayar',
      nilai: statusBayar,
      nada: terima ? 'sukses' : 'bahaya',
      judul: terima ? 'Konfirmasi Pembayaran Lunas?' : 'Tolak Bukti Pembayaran?',
      deskripsi: terima
        ? 'Pastikan dana mutasi QRIS benar-benar sudah masuk. Setelah dikonfirmasi, pesanan siap diproses dan notifikasi lunas otomatis terkirim ke WhatsApp pembeli.'
        : 'Bukti transfer ini akan ditolak dan pembeli otomatis menerima pesan WhatsApp agar mengunggah ulang bukti pembayaran.',
      labelKonfirmasi: terima ? 'Ya, Konfirmasi Lunas' : 'Ya, Tolak Bukti',
      detail,
    })
  }

  async function jalankanKonfirmasi() {
    if (!konfirmasi || proses) return
    const target = konfirmasi
    setProses(true)
    setPesanAksi(null)
    const hasil =
      target.jenis === 'bayar'
        ? await verifikasiPembayaran(p.id_pesanan, target.nilai, catatan)
        : await ubahStatusPesanan(p.id_pesanan, target.nilai, catatan)
    setProses(false)
    setKonfirmasi(null)
    if (hasil.ok) setCatatan('')
    setPesanAksi({
      ok: hasil.ok,
      teks: hasil.ok
        ? target.jenis === 'bayar'
          ? target.nilai === 'TERBAYAR'
            ? 'Pembayaran dikonfirmasi lunas & notifikasi WA terkirim ke pembeli.'
            : 'Bukti pembayaran ditolak & pembeli diberitahu lewat WA untuk upload ulang.'
          : `Status pesanan diubah menjadi "${STATUS_PESANAN_LABEL[target.nilai]}" & notifikasi WA terkirim.`
        : hasil.pesan,
    })
  }

  const blokBukti = adaBuktiUpload && (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-jakarta text-xs font-bold text-zodiac">Bukti Transfer Pelanggan</p>
        {urlBukti && (
          <button
            type="button"
            onClick={() => setPerbesarBukti(true)}
            className="inline-flex cursor-pointer items-center gap-1 font-jakarta text-[11px] font-bold text-pelorous hover:underline"
          >
            <ZoomIn size={13} /> Perbesar
          </button>
        )}
      </div>
      {urlBukti ? (
        <button
          type="button"
          onClick={() => setPerbesarBukti(true)}
          className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-zumthor bg-zumthor/40"
        >
          <img
            src={urlBukti}
            alt="Bukti transfer QRIS"
            className="max-h-60 w-full object-contain transition group-hover:scale-[1.01]"
          />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-zodiac/85 px-2.5 py-1 font-jakarta text-[10px] font-bold text-white">
            <ZoomIn size={12} /> Ketuk untuk perbesar
          </span>
        </button>
      ) : (
        <p className="rounded-xl bg-zumthor/60 px-3 py-2.5 font-inter text-xs text-mako">
          {galatBukti || 'Memuat foto bukti...'}
        </p>
      )}
    </div>
  )

  return (
    <>
      <Link
        to="/admin/pesanan"
        className="mb-3 inline-flex items-center gap-1.5 font-jakarta text-xs font-bold text-zodiac hover:underline"
      >
        <ArrowLeft size={14} /> Daftar pesanan
      </Link>

      {/* Ringkasan Header + 3 Metrik + Stepper Progres */}
      <Kartu className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-all font-jakarta text-xl font-extrabold text-zodiac sm:text-2xl">
                #{p.id_pesanan}
              </h1>
              <button
                type="button"
                onClick={salinKode}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-zumthor px-2 py-1 font-jakarta text-[11px] font-bold text-zodiac hover:brightness-95"
              >
                {tersalin ? <Check size={12} /> : <Copy size={12} />}
                {tersalin ? 'Tersalin' : 'Salin'}
              </button>
              {p.is_preorder && <Lencana tone="toska">Pre-Order</Lencana>}
            </div>
            <p className="mt-1 font-inter text-xs text-mako">
              Dibuat {tanggalPanjang(p.tanggal)}, {jamWib(p.tanggal)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Lencana tone={NADA_STATUS_BAYAR[p.status_bayar]}>
              {STATUS_BAYAR_LABEL[p.status_bayar]}
            </Lencana>
            <Lencana tone={NADA_STATUS_PESANAN[p.status_pesanan]}>
              {STATUS_PESANAN_LABEL[p.status_pesanan]}
            </Lencana>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zumthor bg-zumthor/40 p-3">
            <p className="font-inter text-[11px] text-mako">Total Tagihan</p>
            <p className="mt-0.5 font-jakarta text-lg font-extrabold tabular-nums text-zodiac">
              {rupiah(p.total)}
            </p>
            <p className="font-inter text-[11px] text-mako">
              {totalKg} kg · {p.metode_bayar}
            </p>
          </div>
          <div className="rounded-xl border border-zumthor bg-zumthor/40 p-3">
            <p className="font-inter text-[11px] text-mako">Pembayaran</p>
            <p className="mt-1 flex items-center gap-1.5 font-jakarta text-sm font-bold text-zodiac">
              <CreditCard size={15} className="shrink-0 text-pelorous" />
              {STATUS_BAYAR_LABEL[p.status_bayar]}
            </p>
            <p className="mt-0.5 font-inter text-[11px] text-mako">
              {p.waktu_bayar
                ? `Lunas ${tanggalPanjang(p.waktu_bayar)}, ${jamWib(p.waktu_bayar)}`
                : adaBuktiUpload
                  ? 'Bukti transfer sudah diunggah'
                  : 'Belum ada bukti transfer'}
            </p>
          </div>
          <div className="rounded-xl border border-zumthor bg-zumthor/40 p-3">
            <p className="font-inter text-[11px] text-mako">Metode Terima</p>
            <p className="mt-1 flex items-center gap-1.5 font-jakarta text-sm font-bold text-zodiac">
              {diantar ? (
                <Truck size={15} className="shrink-0 text-pelorous" />
              ) : (
                <Store size={15} className="shrink-0 text-pelorous" />
              )}
              {METODE_TERIMA_LABEL[p.metode_terima]}
            </p>
            <p className="mt-0.5 truncate font-inter text-[11px] text-mako">
              {p.nama_penerima}
              {diantar && p.jarak_km != null ? ` · ${p.jarak_km} km` : ''}
            </p>
          </div>
        </div>

        <StepperPesanan statusPesanan={p.status_pesanan} metodeTerima={p.metode_terima} />
      </Kartu>

      {/* Notifikasi hasil aksi bersama (tidak ikut hilang saat status berubah) */}
      {pesanAksi && (
        <div
          role={pesanAksi.ok ? 'status' : 'alert'}
          className={`mb-6 flex items-start justify-between gap-3 rounded-2xl px-4 py-3 font-inter text-xs font-semibold ${
            pesanAksi.ok
              ? 'bg-chateau/15 text-chateau'
              : 'bg-thunderbird/10 text-thunderbird'
          }`}
        >
          <span className="flex items-start gap-2">
            {pesanAksi.ok ? (
              <CircleCheck size={16} className="mt-0.5 shrink-0" />
            ) : (
              <CircleX size={16} className="mt-0.5 shrink-0" />
            )}
            {pesanAksi.teks}
          </span>
          <button
            type="button"
            aria-label="Tutup pesan"
            onClick={() => setPesanAksi(null)}
            className="shrink-0 cursor-pointer rounded-md p-0.5 opacity-70 hover:opacity-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Konten Utama: Kiri (Item, Penerima, Riwayat) | Kanan sticky (1 Kartu Tindakan Berikutnya) */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Kartu
            judul="Item Pesanan"
            aksi={
              <span className="font-jakarta text-xs font-bold text-mako">
                {p.items.length} item · {totalKg} kg
              </span>
            }
          >
            <ul className="divide-y divide-zumthor">
              {p.items.map((i, idx) => (
                <li
                  key={`${i.slug}-${i.varian}-${idx}`}
                  className="flex items-start justify-between gap-4 py-3 first:pt-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-jakarta text-sm font-bold text-zodiac">{i.nama}</p>
                      <Lencana tone={i.varian === 'MARINASI' ? 'toska' : 'biru'}>
                        {i.varian === 'MARINASI' ? 'Marinasi' : 'Segar'}
                      </Lencana>
                    </div>
                    <p className="mt-1 font-inter text-xs tabular-nums text-mako">
                      {i.jumlah_kg} kg × {rupiah(i.harga_satuan)}
                    </p>
                  </div>
                  <p className="shrink-0 font-jakarta text-sm font-extrabold tabular-nums text-zodiac">
                    {rupiah(i.subtotal)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="mt-3 space-y-1.5 border-t border-zumthor pt-4 font-inter text-sm">
              <div className="flex justify-between text-mako">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{rupiah(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-mako">
                <dt>Ongkir {diantar && p.jarak_km != null ? `(${p.jarak_km} km)` : ''}</dt>
                <dd className="tabular-nums">
                  {p.biaya_ongkir === 0 ? 'Gratis (Rp 0)' : rupiah(p.biaya_ongkir)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-zumthor pt-2 font-jakarta text-base font-extrabold text-zodiac">
                <dt>Total</dt>
                <dd className="tabular-nums">{rupiah(p.total)}</dd>
              </div>
            </dl>

            {p.is_preorder && (
              <div className="mt-4 flex gap-3 rounded-xl bg-pelorous/10 p-3.5">
                <Clock size={18} className="mt-0.5 shrink-0 text-pelorous" />
                <div className="font-inter text-xs leading-relaxed text-zodiac">
                  <p className="font-jakarta font-extrabold">Pesanan Pre-Order (Marinasi)</p>
                  <p className="mt-0.5">
                    {p.estimasi_siap
                      ? `Estimasi siap: ${tanggalPanjang(p.estimasi_siap)}, ${jamWib(p.estimasi_siap)}.`
                      : 'Estimasi siap dihitung otomatis setelah pembayaran dikonfirmasi lunas.'}
                  </p>
                  {adaSegar && (
                    <p className="mt-0.5 font-semibold">
                      Item ikan segar ikut ditahan agar dikirim bersamaan dengan marinasi.
                    </p>
                  )}
                </div>
              </div>
            )}
          </Kartu>

          <Kartu judul="Penerima & Pengiriman">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-jakarta text-base font-extrabold text-zodiac">
                    {p.nama_penerima}
                  </p>
                  <p className="font-inter text-xs text-mako">{p.no_kontak}</p>
                </div>
                <Lencana tone={diantar ? 'biru' : 'hijau'}>
                  {METODE_TERIMA_LABEL[p.metode_terima]}
                </Lencana>
              </div>

              {p.alamat ? (
                <div className="rounded-xl border border-zumthor bg-zumthor/40 p-3.5">
                  <p className="flex items-start gap-2 font-inter text-xs leading-relaxed text-zodiac">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-pelorous" />
                    <span>
                      {p.alamat.alamat_lengkap}
                      {(p.alamat.kota_kabupaten || p.alamat.kode_pos) && (
                        <span className="mt-0.5 block font-semibold text-mako">
                          {[p.alamat.kota_kabupaten, p.alamat.kode_pos].filter(Boolean).join(' · ')}
                          {p.jarak_km != null ? ` · Jarak ${p.jarak_km} km` : ''}
                        </span>
                      )}
                    </span>
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-zumthor bg-zumthor/40 p-3 font-inter text-xs text-mako">
                  Pelanggan mengambil langsung pesanan di Kolam Ratna Farm (Jatikramat, Bekasi).
                </p>
              )}

              {p.catatan && (
                <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 font-inter text-xs text-amber-800">
                  <b>Catatan pembeli:</b> {p.catatan}
                </p>
              )}

              {p.ip_pemesan && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zumthor bg-zumthor/40 px-3.5 py-2.5 text-xs">
                  <span className="font-inter text-mako">
                    IP Pemesan:{' '}
                    <code className="font-mono font-bold text-zodiac">{p.ip_pemesan}</code>
                  </span>
                  <Link
                    to={`/admin/blokir-ip?ip=${encodeURIComponent(p.ip_pemesan)}`}
                    className="inline-flex items-center gap-1 font-jakarta font-bold text-thunderbird hover:underline"
                  >
                    <ShieldBan size={13} /> Kelola / Blokir IP
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {linkWa(p.no_kontak) && (
                  <a
                    href={linkWa(p.no_kontak)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 font-jakarta text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle size={14} /> Chat WhatsApp
                  </a>
                )}
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zumthor px-3.5 py-2 font-jakarta text-xs font-bold text-zodiac transition hover:brightness-95"
                  >
                    <ExternalLink size={14} /> Buka Google Maps
                  </a>
                )}
              </div>
            </div>
          </Kartu>

          <Kartu judul="Riwayat Status">
            <ol className="relative space-y-4 border-l-2 border-zumthor pl-5">
              {[...p.riwayat].reverse().map((r, n) => {
                const berubahTahap = r.status_lama && r.status_lama !== r.status_baru
                const judulEvent = berubahTahap
                  ? `${STATUS_PESANAN_LABEL[r.status_lama]} → ${STATUS_PESANAN_LABEL[r.status_baru]}`
                  : !r.status_lama
                    ? 'Pesanan Dibuat'
                    : r.catatan || STATUS_PESANAN_LABEL[r.status_baru]
                const tampilCatatan =
                  r.catatan && (berubahTahap || !r.status_lama)

                return (
                  <li key={n} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ${
                        n === 0 ? 'bg-pelorous ring-4 ring-pelorous/20' : 'bg-mako/40'
                      }`}
                    />
                    <p className="font-jakarta text-xs font-bold text-zodiac">{judulEvent}</p>
                    <p className="mt-0.5 font-inter text-[11px] text-mako">
                      {tanggalPanjang(r.waktu_ubah)}, {jamWib(r.waktu_ubah)}
                      {r.id_admin_pengubah ? ` · Admin #${r.id_admin_pengubah}` : ' · Sistem'}
                    </p>
                    {tampilCatatan && (
                      <p className="mt-0.5 font-inter text-[11px] italic text-mako">
                        "{r.catatan}"
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>
          </Kartu>
        </div>

        {/* Kolom Kanan: 1 Kartu Tindakan Kontekstual (sticky di desktop, urutan pertama di mobile) */}
        <div className="order-first space-y-6 xl:order-none xl:sticky xl:top-20">
          <Kartu
            judul={
              perluVerifikasiBayar
                ? 'Verifikasi Pembayaran'
                : berikutnya
                  ? 'Tindakan Pesanan'
                  : 'Status Akhir'
            }
          >
            {perluVerifikasiBayar ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-zumthor bg-zumthor/50 px-3.5 py-2.5">
                  <span className="font-inter text-xs text-mako">Nominal harus masuk</span>
                  <span className="font-jakarta text-base font-extrabold tabular-nums text-zodiac">
                    {rupiah(p.total)}
                  </span>
                </div>

                {blokBukti || (
                  <p className="rounded-xl bg-amber-50 p-3 font-inter text-xs text-amber-800">
                    Pelanggan belum mengunggah foto bukti transfer. Pastikan mutasi QRIS merchant sudah masuk sebelum mengonfirmasi.
                  </p>
                )}

                <Isian label="Catatan verifikasi / alasan tolak (opsional)">
                  <input
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    className={inputAdmin}
                    placeholder="Contoh: Mutasi sesuai / nominal kurang"
                  />
                </Isian>

                <div className="space-y-2">
                  <Tombol
                    varian="sukses"
                    disabled={proses}
                    onClick={() => mintaKonfirmasiBayar('TERBAYAR')}
                    className="w-full py-2.5"
                  >
                    <CircleCheck size={15} />
                    {proses ? 'Menyimpan...' : `Konfirmasi Lunas (${rupiah(p.total)})`}
                  </Tombol>
                  <div className="grid grid-cols-2 gap-2">
                    <Tombol
                      varian="garis"
                      disabled={proses}
                      className="!text-thunderbird"
                      onClick={() => mintaKonfirmasiBayar('GAGAL')}
                    >
                      Tolak Bukti
                    </Tombol>
                    {bisaBatal && (
                      <Tombol
                        varian="garis"
                        disabled={proses}
                        className="!text-thunderbird"
                        onClick={() => mintaKonfirmasiStatus('DIBATALKAN')}
                      >
                        Batalkan
                      </Tombol>
                    )}
                  </div>
                </div>
              </div>
            ) : berikutnya ? (
              <div className="space-y-4">
                <Isian label="Catatan untuk pembeli (opsional)">
                  <input
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    className={inputAdmin}
                    placeholder={
                      berikutnya === 'DIKIRIM_SIAP_DIAMBIL'
                        ? diantar
                          ? 'Contoh: Dikirim kurir internal, estimasi 30 menit'
                          : 'Contoh: Sudah dikemas, siap diambil di kolam'
                        : 'Contoh: Pesanan sedang disiapkan'
                    }
                  />
                </Isian>

                <div className="space-y-2">
                  <Tombol
                    varian={berikutnya === 'SELESAI' ? 'sukses' : 'utama'}
                    disabled={proses}
                    onClick={() => mintaKonfirmasiStatus(berikutnya)}
                    className="w-full py-2.5"
                  >
                    {proses ? 'Menyimpan...' : labelAksi[berikutnya]}
                  </Tombol>
                  {bisaBatal && (
                    <Tombol
                      varian="garis"
                      disabled={proses}
                      className="w-full !text-thunderbird"
                      onClick={() => mintaKonfirmasiStatus('DIBATALKAN')}
                    >
                      Batalkan Pesanan
                    </Tombol>
                  )}
                </div>

                {blokBukti && <div className="border-t border-zumthor pt-4">{blokBukti}</div>}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="font-inter text-xs leading-relaxed text-mako">
                  Pesanan sudah berada di status akhir (
                  <b className="text-zodiac">{STATUS_PESANAN_LABEL[p.status_pesanan]}</b>). Tidak ada
                  tindakan lanjutan yang diperlukan.
                </p>
                {blokBukti && <div className="border-t border-zumthor pt-4">{blokBukti}</div>}
              </div>
            )}
          </Kartu>
        </div>
      </div>

      {perbesarBukti && urlBukti && (
        <Modal judul={`Bukti Transfer · #${p.id_pesanan}`} onTutup={() => setPerbesarBukti(false)} lebar="max-w-2xl">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zumthor bg-zumthor/50 px-3.5 py-2 text-xs">
              <span className="font-inter text-mako">Total yang harus dibayar</span>
              <span className="font-jakarta font-extrabold tabular-nums text-zodiac">
                {rupiah(p.total)}
              </span>
            </div>
            <div className="overflow-hidden rounded-2xl border border-zumthor bg-zumthor/40">
              <img
                src={urlBukti}
                alt={`Bukti transfer pesanan ${p.id_pesanan}`}
                className="max-h-[70dvh] w-full object-contain"
              />
            </div>
          </div>
        </Modal>
      )}

      {konfirmasi && (
        <DialogKonfirmasi
          judul={konfirmasi.judul}
          deskripsi={konfirmasi.deskripsi}
          detail={konfirmasi.detail}
          nada={konfirmasi.nada}
          labelKonfirmasi={konfirmasi.labelKonfirmasi}
          memproses={proses}
          onKonfirmasi={jalankanKonfirmasi}
          onTutup={() => setKonfirmasi(null)}
        />
      )}
    </>
  )
}
