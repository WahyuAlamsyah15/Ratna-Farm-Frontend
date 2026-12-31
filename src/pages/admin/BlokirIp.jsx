import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ShieldBan, ShieldCheck, RefreshCw, AlertTriangle } from 'lucide-react'
import { useAdminAuth } from '../../context/AdminAuthContext'
import {
  ambilBlokirIpAdminApi,
  blokirIpAdminApi,
  bukaBlokirIpAdminApi,
  pakaiApi,
} from '../../utils/api'
import { rupiah, tanggalPanjang, jamWib } from '../../utils/format'
import { STATUS_PESANAN_LABEL, NADA_STATUS_PESANAN } from '../../data/adminData'
import { JudulHalaman, Kartu, Lencana, Tombol, Isian, DialogKonfirmasi, Kosong, inputAdmin } from '../../components/Admin/ui'

const OPSI_DURASI = [
  { label: '1 Jam', menit: 60 },
  { label: '6 Jam', menit: 360 },
  { label: '24 Jam', menit: 1440 },
  { label: '7 Hari', menit: 10080 },
  { label: 'Permanen', menit: 0 },
]

const LABEL_RAWAN = {
  OTP_TIDAK_DIVERIFIKASI: { teks: 'OTP Tidak Dimasukkan', tone: 'kuning' },
  PESANAN_TIDAK_DIPROSES: { teks: 'Pesanan Tidak Diproses', tone: 'merah' },
  ANOMALI: { teks: 'Anomali', tone: 'kuning' },
}

export default function BlokirIp() {
  const { token } = useAdminAuth()
  const [searchParams] = useSearchParams()
  const [terblokir, setTerblokir] = useState([])
  const [anomali, setAnomali] = useState([])
  const [ipPemesan, setIpPemesan] = useState([])
  const [batasAnomali, setBatasAnomali] = useState(3)
  const [ipAnda, setIpAnda] = useState('')
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')
  const [info, setInfo] = useState('')

  const [ipInput, setIpInput] = useState(() => searchParams.get('ip') || '')
  const [durasiMenit, setDurasiMenit] = useState(1440)
  const [alasan, setAlasan] = useState('')
  const [sibuk, setSibuk] = useState('')
  const [konfirmasi, setKonfirmasi] = useState(null)
  const [terbuka, setTerbuka] = useState({})

  const muatData = useCallback(
    async (signal) => {
      if (!pakaiApi || !token) {
        setMemuat(false)
        return
      }
      setMemuat(true)
      setGalat('')
      try {
        const res = await ambilBlokirIpAdminApi(token, signal)
        if (signal?.aborted) return
        setTerblokir(Array.isArray(res?.blocked) ? res.blocked : [])
        setAnomali(
          Array.isArray(res?.watchlist)
            ? res.watchlist
            : Array.isArray(res?.anomalies)
              ? res.anomalies
              : [],
        )
        setIpPemesan(Array.isArray(res?.order_ips) ? res.order_ips : [])
        if (res?.threshold) setBatasAnomali(Number(res.threshold))
        if (res?.your_ip) setIpAnda(res.your_ip)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setGalat(err.message || 'Gagal memuat daftar blokir IP.')
        }
      } finally {
        if (!signal?.aborted) setMemuat(false)
      }
    },
    [token],
  )

  useEffect(() => {
    const ctrl = new AbortController()
    muatData(ctrl.signal)
    return () => ctrl.abort()
  }, [muatData])

  async function blokirManual(e) {
    e.preventDefault()
    if (sibuk) return
    setGalat('')
    setInfo('')
    const ipBersih = ipInput.trim()
    if (!ipBersih) return
    setSibuk('form')
    try {
      await blokirIpAdminApi(token, {
        ip: ipBersih,
        alasan: alasan.trim() || 'Diblokir manual oleh admin',
        durasiMenit: Number(durasiMenit) === 0 ? null : Number(durasiMenit),
      })
      setIpInput('')
      setAlasan('')
      setInfo(`IP ${ipBersih} berhasil diblokir.`)
      await muatData()
    } catch (err) {
      setGalat(err.message || 'Gagal memblokir alamat IP.')
    } finally {
      setSibuk('')
    }
  }

  async function blokirCepat(item) {
    if (sibuk) return
    setGalat('')
    setInfo('')
    setSibuk(`block:${item.ip}`)
    try {
      await blokirIpAdminApi(token, {
        ip: item.ip,
        alasan: `Blokir manual dari anomali: ${item.last_reason}`,
        durasiMenit: 1440,
      })
      setInfo(`IP ${item.ip} diblokir selama 24 jam.`)
      await muatData()
    } catch (err) {
      setGalat(err.message || 'Gagal memblokir alamat IP.')
    } finally {
      setSibuk('')
    }
  }

  async function blokirDariPesanan(item) {
    if (sibuk) return
    setGalat('')
    setInfo('')
    setSibuk(`order-block:${item.ip}`)
    try {
      await blokirIpAdminApi(token, {
        ip: item.ip,
        alasan: `Diblokir dari riwayat pesanan (${item.nama_terakhir} · #${item.pesanan_terakhir})`,
        durasiMenit: 1440,
      })
      setInfo(`IP ${item.ip} diblokir selama 24 jam.`)
      await muatData()
    } catch (err) {
      setGalat(err.message || 'Gagal memblokir alamat IP.')
    } finally {
      setSibuk('')
    }
  }

  async function bukaBlokir(ip) {
    if (sibuk) return
    setGalat('')
    setInfo('')
    setSibuk(`unblock:${ip}`)
    try {
      await bukaBlokirIpAdminApi(token, ip)
      setInfo(`Blokir IP ${ip} berhasil dibuka.`)
      await muatData()
    } catch (err) {
      setGalat(err.message || 'Gagal membuka blokir IP.')
    } finally {
      setSibuk('')
    }
  }

  async function jalankanKonfirmasi() {
    if (!konfirmasi || sibuk) return
    const target = konfirmasi
    if (target.aksi === 'unblock') {
      await bukaBlokir(target.item)
    } else if (target.aksi === 'order-block') {
      await blokirDariPesanan(target.item)
    } else {
      await blokirCepat(target.item)
    }
    setKonfirmasi(null)
  }

  return (
    <>
      <JudulHalaman
        judul="Blokir IP & Anti-Spam"
        deskripsi={`IP yang memicu ${batasAnomali}× anomali dalam 30 menit akan otomatis diblokir selama 24 jam di endpoint publik. Panel admin dan webhook WA tidak pernah ikut terblokir.`}
        aksi={
          <Tombol varian="garis" disabled={memuat} onClick={() => muatData()}>
            <RefreshCw size={14} className={memuat ? 'animate-spin' : ''} />
            Muat Ulang
          </Tombol>
        }
      />

      {ipAnda && (
        <p className="mb-4 font-inter text-xs text-mako">
          IP Anda saat ini: <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-zodiac">{ipAnda}</code>
        </p>
      )}

      {galat && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-medium text-thunderbird">
          <AlertTriangle size={15} className="shrink-0" />
          {galat}
        </p>
      )}

      {info && (
        <p role="status" className="mb-4 rounded-xl bg-chateau/15 px-4 py-3 font-inter text-xs font-semibold text-chateau">
          {info}
        </p>
      )}

      <div className="space-y-6">
        <Kartu judul="Blokir IP Manual">
          <form onSubmit={blokirManual} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_160px_minmax(0,1.4fr)_auto]">
            <Isian label="Alamat IP (IPv4 / IPv6)">
              <input
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                placeholder="Contoh: 203.0.113.10"
                className={inputAdmin}
                required
              />
            </Isian>
            <Isian label="Durasi Blokir">
              <select
                value={durasiMenit}
                onChange={(e) => setDurasiMenit(Number(e.target.value))}
                className={inputAdmin}
              >
                {OPSI_DURASI.map((o) => (
                  <option key={o.menit} value={o.menit}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Isian>
            <Isian label="Alasan (opsional)">
              <input
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Contoh: Spam pesanan / upload bukti palsu"
                maxLength={255}
                className={inputAdmin}
              />
            </Isian>
            <Tombol type="submit" varian="bahaya" disabled={sibuk !== ''} className="h-[40px] sm:h-[38px]">
              <ShieldBan size={14} />
              {sibuk === 'form' ? 'Memblokir...' : 'Blokir IP'}
            </Tombol>
          </form>
        </Kartu>

        <Kartu
          judul={`Daftar IP Terblokir (${terblokir.length})`}
          aksi={memuat && <span className="font-inter text-xs text-mako">Memuat...</span>}
        >
          {terblokir.length === 0 ? (
            <Kosong teks="Belum ada alamat IP yang diblokir." />
          ) : (
            <ul className="space-y-3">
              {terblokir.map((b) => (
                <li
                  key={b.ip}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-zumthor p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-sm font-extrabold text-zodiac">{b.ip}</code>
                      <Lencana tone={b.sumber === 'OTOMATIS' ? 'kuning' : 'merah'}>
                        {b.sumber === 'OTOMATIS'
                          ? `Otomatis (${b.jumlah_anomali}× anomali)`
                          : 'Manual Admin'}
                      </Lencana>
                      <Lencana tone={b.berakhir_pada ? 'biru' : 'abu'}>
                        {b.berakhir_pada
                          ? `Hingga ${tanggalPanjang(b.berakhir_pada)}, ${jamWib(b.berakhir_pada)}`
                          : 'Permanen'}
                      </Lencana>
                    </div>
                    <p className="break-words font-inter text-xs text-zodiac">{b.alasan}</p>
                    <p className="font-inter text-[11px] text-mako">
                      Diblokir: {tanggalPanjang(b.diblokir_pada)}, {jamWib(b.diblokir_pada)}
                    </p>
                  </div>
                  <Tombol
                    varian="garis"
                    disabled={sibuk !== ''}
                    onClick={() =>
                      setKonfirmasi({
                        aksi: 'unblock',
                        item: b.ip,
                        nada: 'sukses',
                        judul: 'Buka Blokir IP?',
                        deskripsi: 'Alamat IP ini akan kembali diizinkan mengakses seluruh halaman publik website Ratna Farm.',
                        labelKonfirmasi: 'Ya, Buka Blokir',
                        detail: [
                          ['Alamat IP', b.ip],
                          ['Alasan sebelumnya', b.alasan],
                        ],
                      })
                    }
                  >
                    <ShieldCheck size={14} />
                    {sibuk === `unblock:${b.ip}` ? 'Membuka...' : 'Buka Blokir'}
                  </Tombol>
                </li>
              ))}
            </ul>
          )}
        </Kartu>

        <Kartu judul={`Daftar Rawan (${anomali.length})`}>
          {anomali.length === 0 ? (
            <Kosong teks="Tidak ada IP pada daftar rawan saat ini." />
          ) : (
            <ul className="space-y-3">
              {anomali.map((a) => {
                const infoKategori = LABEL_RAWAN[a.category] || LABEL_RAWAN.ANOMALI
                return (
                  <li
                    key={a.ip}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-zumthor p-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-mono text-sm font-extrabold text-zodiac">{a.ip}</code>
                        <Lencana tone={infoKategori.tone}>{infoKategori.teks}</Lencana>
                        <Lencana tone="kuning">
                          {a.count}/{a.threshold} skor rawan
                        </Lencana>
                      </div>
                      <p className="break-words font-inter text-xs text-zodiac">{a.last_reason}</p>
                      {(a.last_phone || a.pesanan_terakhir) && (
                        <p className="font-inter text-[11px] text-mako">
                          {a.last_phone && (
                            <>
                              WA: <b className="text-zodiac">{a.last_phone}</b>
                            </>
                          )}
                          {a.last_phone && a.pesanan_terakhir && ' · '}
                          {a.pesanan_terakhir && (
                            <Link
                              to={`/admin/pesanan/${a.pesanan_terakhir}`}
                              className="font-jakarta font-bold text-pelorous hover:underline"
                            >
                              #{a.pesanan_terakhir}
                            </Link>
                          )}
                        </p>
                      )}
                      {a.last_at && (
                        <p className="font-inter text-[11px] text-mako">
                          Terakhir: {tanggalPanjang(a.last_at)}, {jamWib(a.last_at)}
                        </p>
                      )}
                    </div>
                    <Tombol
                      varian="bahaya"
                      disabled={sibuk !== ''}
                      onClick={() =>
                        setKonfirmasi({
                          aksi: 'block',
                          item: a,
                          nada: 'bahaya',
                          judul: 'Blokir Alamat IP?',
                          deskripsi: 'Seluruh akses publik dari alamat IP ini akan langsung diblokir selama 24 jam. Rute admin tetap aman.',
                          labelKonfirmasi: 'Ya, Blokir 24 Jam',
                          detail: [
                            ['Alamat IP', a.ip],
                            ...(a.last_phone ? [['WhatsApp', a.last_phone]] : []),
                            ['Catatan', a.last_reason],
                            ['Durasi', '24 Jam'],
                          ],
                        })
                      }
                    >
                      <ShieldBan size={14} />
                      {sibuk === `block:${a.ip}` ? 'Memblokir...' : 'Blokir 24 Jam'}
                    </Tombol>
                  </li>
                )
              })}
            </ul>
          )}
        </Kartu>

        <Kartu judul={`IP yang Pernah Memesan (${ipPemesan.length})`}>
          {ipPemesan.length === 0 ? (
            <Kosong teks="Belum ada riwayat IP pemesan yang tercatat." />
          ) : (
            <ul className="space-y-3">
              {ipPemesan.map((o) => {
                const riwayat = Array.isArray(o.riwayat_pesanan) ? o.riwayat_pesanan : []
                const produkDipesan = Array.isArray(o.produk_dipesan) ? o.produk_dipesan : []
                const semuaTampil = Boolean(terbuka[o.ip])
                const daftarTampil = semuaTampil ? riwayat : riwayat.slice(0, 3)

                return (
                  <li
                    key={o.ip}
                    className="space-y-3 rounded-xl border border-zumthor p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="font-mono text-sm font-extrabold text-zodiac">{o.ip}</code>
                          <Lencana tone="biru">{o.total_pesanan} pesanan</Lencana>
                          {o.total_dibatalkan > 0 && (
                            <Lencana tone="kuning">{o.total_dibatalkan} dibatalkan</Lencana>
                          )}
                          {o.terblokir && <Lencana tone="merah">Terblokir</Lencana>}
                        </div>
                        {produkDipesan.length > 0 && (
                          <p className="break-words font-inter text-xs text-mako">
                            Produk dipesan: <b className="text-zodiac">{produkDipesan.join(', ')}</b>
                          </p>
                        )}
                      </div>
                      {o.terblokir ? (
                        <Tombol
                          varian="garis"
                          disabled={sibuk !== ''}
                          onClick={() =>
                            setKonfirmasi({
                              aksi: 'unblock',
                              item: o.ip,
                              nada: 'sukses',
                              judul: 'Buka Blokir IP?',
                              deskripsi: 'Alamat IP ini akan kembali diizinkan mengakses halaman publik dan membuat pesanan.',
                              labelKonfirmasi: 'Ya, Buka Blokir',
                              detail: [
                                ['Alamat IP', o.ip],
                                ['Pemesan Terakhir', o.nama_terakhir],
                              ],
                            })
                          }
                        >
                          <ShieldCheck size={14} />
                          {sibuk === `unblock:${o.ip}` ? 'Membuka...' : 'Buka Blokir'}
                        </Tombol>
                      ) : (
                        <Tombol
                          varian="bahaya"
                          disabled={sibuk !== ''}
                          onClick={() =>
                            setKonfirmasi({
                              aksi: 'order-block',
                              item: o,
                              nada: 'bahaya',
                              judul: 'Blokir IP Pemesan?',
                              deskripsi: 'Seluruh akses publik dari alamat IP ini akan diblokir selama 24 jam.',
                              labelKonfirmasi: 'Ya, Blokir 24 Jam',
                              detail: [
                                ['Alamat IP', o.ip],
                                ['Pemesan Terakhir', `${o.nama_terakhir} (${o.kontak_terakhir})`],
                                ['Riwayat', `${o.total_pesanan} pesanan (${o.total_dibatalkan} batal)`],
                                ['Durasi', '24 Jam'],
                              ],
                            })
                          }
                        >
                          <ShieldBan size={14} />
                          {sibuk === `order-block:${o.ip}` ? 'Memblokir...' : 'Blokir 24 Jam'}
                        </Tombol>
                      )}
                    </div>

                    {daftarTampil.length > 0 && (
                      <div className="space-y-1.5 border-t border-zumthor pt-2.5">
                        {daftarTampil.map((ord) => (
                          <div
                            key={ord.id_pesanan}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zumthor/40 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/admin/pesanan/${ord.id_pesanan}`}
                                  className="font-jakarta font-bold text-pelorous hover:underline"
                                >
                                  #{ord.id_pesanan}
                                </Link>
                                <Lencana tone={NADA_STATUS_PESANAN[ord.status_pesanan] || 'abu'}>
                                  {STATUS_PESANAN_LABEL[ord.status_pesanan] || ord.status_pesanan}
                                </Lencana>
                                <span className="font-inter font-semibold text-zodiac">
                                  {ord.nama_penerima}
                                </span>
                                <span className="font-inter text-[11px] text-mako">
                                  ({ord.no_kontak})
                                </span>
                              </div>
                              <p className="font-inter text-[11px] text-mako">
                                {ord.produk?.length > 0 ? `${ord.produk.join(', ')} · ` : ''}
                                {tanggalPanjang(ord.tanggal)}, {jamWib(ord.tanggal)}
                              </p>
                            </div>
                            <span className="shrink-0 font-jakarta font-bold tabular-nums text-zodiac">
                              {rupiah(ord.total)}
                            </span>
                          </div>
                        ))}

                        {riwayat.length > 3 && (
                          <button
                            type="button"
                            onClick={() =>
                              setTerbuka((lama) => ({ ...lama, [o.ip]: !lama[o.ip] }))
                            }
                            className="cursor-pointer pt-1 font-jakarta text-xs font-bold text-pelorous hover:underline"
                          >
                            {semuaTampil
                              ? 'Sembunyikan riwayat lainnya'
                              : `Lihat semua ${riwayat.length} pesanan dari IP ini`}
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Kartu>
      </div>

      {konfirmasi && (
        <DialogKonfirmasi
          judul={konfirmasi.judul}
          deskripsi={konfirmasi.deskripsi}
          detail={konfirmasi.detail}
          nada={konfirmasi.nada}
          labelKonfirmasi={konfirmasi.labelKonfirmasi}
          memproses={sibuk !== ''}
          onKonfirmasi={jalankanKonfirmasi}
          onTutup={() => setKonfirmasi(null)}
        />
      )}
    </>
  )
}
