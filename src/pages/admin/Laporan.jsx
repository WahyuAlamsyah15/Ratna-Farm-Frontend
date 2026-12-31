import { useCallback, useEffect, useMemo, useState } from 'react'
import { Wallet, ShoppingBag, Receipt, RefreshCw, Trophy } from 'lucide-react'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { ambilLaporanAdminApi, pakaiApi } from '../../utils/api'
import { rupiah } from '../../utils/format'
import { JudulHalaman, Kartu, KartuAngka, Lencana, Kosong, WadahTabel, th, td } from '../../components/Admin/ui'

function singkat(n) {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  }
  if (n >= 1_000) return `${Math.round(n / 1_000).toLocaleString('id-ID')} rb`
  return String(Math.round(n))
}

function hitungSkala(maks) {
  if (maks <= 0) return 40_000
  const targetStep = maks / 4
  const pangkat = 10 ** Math.floor(Math.log10(targetStep))
  const norm = targetStep / pangkat
  const rapi = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10
  return rapi * pangkat * 4
}

function SkeletonLaporan() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ${i === 2 ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
            <div className="h-12 w-12 shrink-0 rounded-xl bg-zumthor" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 rounded bg-zumthor" />
              <div className="h-6 w-32 rounded bg-zumthor" />
              <div className="h-2.5 w-20 rounded bg-zumthor/70" />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 h-4 w-48 rounded bg-zumthor" />
        <div className="h-52 w-full rounded-xl bg-zumthor/60" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="mb-4 h-4 w-36 rounded bg-zumthor" />
            <div className="space-y-3">
              {[0, 1, 2, 3].map((r) => (
                <div key={r} className="h-9 rounded-lg bg-zumthor/60" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function GrafikTren({ deret, periode }) {
  const indeksBawaan = useMemo(() => {
    let best = -1
    for (let i = 0; i < deret.length; i += 1) {
      if (deret[i].total > 0 && (best === -1 || deret[i].total >= deret[best].total)) {
        best = i
      }
    }
    return best >= 0 ? best : Math.max(0, deret.length - 1)
  }, [deret])

  const [terpilih, setTerpilih] = useState(null)
  const aktifIdx =
    terpilih != null && terpilih < deret.length ? terpilih : indeksBawaan
  const itemAktif = deret[aktifIdx] ?? null

  const L = 680
  const T = 232
  const kiri = 62
  const kanan = 12
  const atas = 22
  const bawah = 34
  const tinggi = T - bawah - atas
  const lebar = L - kiri - kanan
  const maks = Math.max(...deret.map((d) => d.total), 0)
  const skala = hitungSkala(maks)
  const langkah = lebar / Math.max(deret.length, 1)
  const lebarBatang = Math.min(langkah * 0.56, 38)
  const y = (v) => atas + tinggi - (v / skala) * tinggi

  return (
    <div>
      {itemAktif && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zumthor bg-zumthor/50 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-pelorous" />
            <span className="font-jakarta text-xs font-bold text-zodiac">{itemAktif.label}</span>
            <span className="font-inter text-xs text-mako">
              · {itemAktif.jumlah} pesanan
            </span>
          </div>
          <p className="font-jakarta text-sm font-extrabold tabular-nums text-zodiac">
            {rupiah(itemAktif.total)}
          </p>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${L} ${T}`}
          role="img"
          aria-label="Grafik tren pendapatan"
          className={`w-full ${periode === 'bulanan' ? 'min-w-full' : 'min-w-[480px]'}`}
        >
          {[0, 1, 2, 3, 4].map((n) => {
            const nilai = (skala / 4) * n
            const yPos = y(nilai)
            return (
              <g key={n}>
                <line
                  x1={kiri}
                  x2={L - kanan}
                  y1={yPos}
                  y2={yPos}
                  stroke="var(--color-chart-grid)"
                  strokeDasharray={n === 0 ? undefined : '3 3'}
                />
                <text
                  x={kiri - 8}
                  y={yPos + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--color-mako)"
                >
                  {singkat(nilai)}
                </text>
              </g>
            )
          })}

          {deret.map((d, i) => {
            const cx = kiri + langkah * i + langkah / 2
            const x = cx - lebarBatang / 2
            const isAktif = i === aktifIdx
            const adaNilai = d.total > 0
            const h = adaNilai ? Math.max(4, atas + tinggi - y(d.total)) : 3
            const yBatang = atas + tinggi - h

            return (
              <g
                key={d.kunci}
                className="cursor-pointer outline-none"
                tabIndex={0}
                role="button"
                aria-label={`${d.label}: ${rupiah(d.total)}, ${d.jumlah} pesanan`}
                onMouseEnter={() => setTerpilih(i)}
                onFocus={() => setTerpilih(i)}
                onClick={() => setTerpilih(i)}
              >
                {isAktif && (
                  <rect
                    x={kiri + langkah * i + 2}
                    y={atas - 4}
                    width={Math.max(0, langkah - 4)}
                    height={tinggi + 4}
                    rx="8"
                    fill="var(--color-chart-grid)"
                    opacity="0.45"
                  />
                )}
                <rect
                  x={x}
                  y={yBatang}
                  width={lebarBatang}
                  height={h}
                  rx={adaNilai ? 6 : 1.5}
                  fill={adaNilai ? 'var(--color-chart-bar)' : 'var(--color-chart-grid)'}
                  opacity={adaNilai ? (isAktif ? 1 : 0.72) : 0.9}
                />
                {isAktif && adaNilai && (
                  <text
                    x={cx}
                    y={Math.max(12, yBatang - 6)}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    className="fill-current text-zodiac"
                  >
                    {singkat(d.total)}
                  </text>
                )}
                <text
                  x={cx}
                  y={T - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isAktif ? '700' : '400'}
                  className={isAktif ? 'fill-current text-zodiac' : 'fill-current text-mako'}
                >
                  {d.label}
                </text>
                {/* Area sentuh penuh satu kolom agar mudah diklik/tap di HP */}
                <rect
                  x={kiri + langkah * i}
                  y={atas}
                  width={langkah}
                  height={tinggi + bawah}
                  fill="transparent"
                />
              </g>
            )
          })}
        </svg>
      </div>
      <p className="mt-1 font-inter text-[11px] text-mako">
        Arahkan kursor atau ketuk batang grafik untuk melihat rincian tiap {periode === 'bulanan' ? 'bulan' : 'hari'}.
      </p>
    </div>
  )
}

export default function Laporan() {
  const { token } = useAdminAuth()
  const [periode, setPeriode] = useState('harian')
  const [laporanServer, setLaporanServer] = useState(null)
  const [memuat, setMemuat] = useState(Boolean(pakaiApi && token))
  const [galat, setGalat] = useState('')
  const [hanyaAdaTransaksi, setHanyaAdaTransaksi] = useState(true)
  const [tickMuat, setTickMuat] = useState(0)

  const muatUlang = useCallback(() => setTickMuat((n) => n + 1), [])

  useEffect(() => {
    if (!pakaiApi || !token) {
      setLaporanServer(null)
      setMemuat(false)
      if (!pakaiApi) setGalat('Server backend (VITE_API_URL) belum terkonfigurasi.')
      return
    }
    const ctrl = new AbortController()
    setMemuat(true)
    setGalat('')
    ambilLaporanAdminApi(token, periode, ctrl.signal)
      .then((data) => {
        setLaporanServer(data)
        setMemuat(false)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setGalat(err.message || 'Gagal memuat laporan penjualan dari server.')
          setMemuat(false)
        }
      })
    return () => ctrl.abort()
  }, [token, periode, tickMuat])

  const laporan = laporanServer ?? {
    periode,
    totalPendapatan: 0,
    jumlahPesanan: 0,
    rataRata: 0,
    deret: [],
    terlaris: [],
  }
  const periodeTampil = laporan.periode || periode
  const keterangan = periodeTampil === 'harian' ? '14 hari terakhir' : '6 bulan terakhir'
  const satuanPeriode = periodeTampil === 'harian' ? 'hari' : 'bulan'

  const deretTerbalik = useMemo(() => [...laporan.deret].reverse(), [laporan.deret])
  const jumlahPeriodeAktif = useMemo(
    () => laporan.deret.filter((d) => d.jumlah > 0).length,
    [laporan.deret],
  )
  const maksOmzet = useMemo(
    () => Math.max(...laporan.deret.map((d) => d.total), 0),
    [laporan.deret],
  )
  const totalKg = useMemo(
    () => Math.round(laporan.terlaris.reduce((s, t) => s + Number(t.kg || 0), 0) * 100) / 100,
    [laporan.terlaris],
  )
  const totalNilaiProduk = useMemo(
    () => laporan.terlaris.reduce((s, t) => s + Number(t.nilai || 0), 0),
    [laporan.terlaris],
  )
  const barisRekap =
    hanyaAdaTransaksi && jumlahPeriodeAktif > 0
      ? deretTerbalik.filter((d) => d.jumlah > 0)
      : deretTerbalik

  return (
    <>
      <JudulHalaman
        judul="Laporan Penjualan"
        deskripsi="Hanya pesanan berstatus Terbayar (dan tidak dibatalkan) yang dihitung ke rekap penjualan."
        aksi={
          <div
            className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-zumthor"
            role="tablist"
            aria-label="Periode laporan"
          >
            {[
              ['harian', 'Harian'],
              ['bulanan', 'Bulanan'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={periode === id}
                onClick={() => setPeriode(id)}
                className={`cursor-pointer rounded-lg px-4 py-1.5 font-jakarta text-xs font-bold transition ${
                  periode === id ? 'bg-zodiac text-white' : 'text-zodiac hover:bg-zumthor'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {galat && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-thunderbird/10 px-4 py-3 font-inter text-xs font-medium text-thunderbird"
        >
          <span>{galat}</span>
          <button
            type="button"
            onClick={muatUlang}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-jakarta text-xs font-bold text-zodiac shadow-xs hover:bg-zumthor"
          >
            <RefreshCw size={12} /> Muat Ulang
          </button>
        </div>
      )}

      {memuat && !laporanServer ? (
        <SkeletonLaporan />
      ) : (
        <div className={memuat ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KartuAngka
              ikon={Wallet}
              label="Total pendapatan"
              nilai={rupiah(laporan.totalPendapatan)}
              catatan={keterangan}
              warna="bg-chateau"
            />
            <KartuAngka
              ikon={ShoppingBag}
              label="Jumlah pesanan"
              nilai={laporan.jumlahPesanan}
              catatan={
                jumlahPeriodeAktif > 0
                  ? `${jumlahPeriodeAktif} ${satuanPeriode} ada transaksi`
                  : keterangan
              }
              warna="bg-pelorous"
            />
            <div className="sm:col-span-2 lg:col-span-1">
              <KartuAngka
                ikon={Receipt}
                label="Rata-rata per pesanan"
                nilai={rupiah(laporan.rataRata)}
                catatan={
                  totalKg > 0
                    ? `Total ${totalKg.toLocaleString('id-ID')} kg terjual`
                    : keterangan
                }
              />
            </div>
          </div>

          <Kartu
            judul={`Tren Pendapatan (${keterangan})`}
            aksi={
              memuat ? (
                <span className="font-inter text-xs text-mako">Memuat...</span>
              ) : null
            }
            className="mt-6"
          >
            {laporan.jumlahPesanan === 0 ? (
              <Kosong teks={`Belum ada penjualan pada periode ${keterangan}.`} />
            ) : (
              <GrafikTren
                key={`${periodeTampil}-${laporan.deret.length}`}
                deret={laporan.deret}
                periode={periodeTampil}
              />
            )}
          </Kartu>

          <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
            <Kartu
              judul="Produk Terlaris"
              aksi={
                totalKg > 0 ? (
                  <span className="font-inter text-xs font-medium tabular-nums text-mako">
                    {totalKg.toLocaleString('id-ID')} kg terjual
                  </span>
                ) : null
              }
            >
              {laporan.terlaris.length === 0 ? (
                <Kosong teks="Belum ada produk terjual pada periode ini." />
              ) : (
                <ul className="space-y-4">
                  {laporan.terlaris.map((t, idx) => {
                    const persen =
                      totalNilaiProduk > 0
                        ? Math.round((t.nilai / totalNilaiProduk) * 100)
                        : 0
                    const teratas = idx === 0
                    return (
                      <li key={t.nama} className="space-y-1.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-jakarta text-[11px] font-extrabold ${
                                teratas
                                  ? 'bg-pelorous/15 text-pelorous'
                                  : 'bg-zumthor text-mako'
                              }`}
                            >
                              {teratas ? <Trophy size={12} /> : idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-jakarta text-xs font-bold text-zodiac">
                                {t.nama}
                              </p>
                              <p className="font-inter text-[11px] tabular-nums text-mako">
                                {Number(t.kg).toLocaleString('id-ID')} kg · {persen}% kontribusi
                              </p>
                            </div>
                          </div>
                          <p className="shrink-0 font-jakarta text-xs font-extrabold tabular-nums text-zodiac">
                            {rupiah(t.nilai)}
                          </p>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zumthor">
                          <div
                            className={`h-full rounded-full ${teratas ? 'bg-pelorous' : 'bg-chateau'}`}
                            style={{ width: `${Math.max(4, persen)}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Kartu>

            <Kartu
              judul={periodeTampil === 'harian' ? 'Rekap per Hari' : 'Rekap per Bulan'}
              aksi={
                jumlahPeriodeAktif > 0 && jumlahPeriodeAktif < deretTerbalik.length ? (
                  <button
                    type="button"
                    onClick={() => setHanyaAdaTransaksi((v) => !v)}
                    className="cursor-pointer font-jakarta text-xs font-bold text-pelorous hover:underline"
                  >
                    {hanyaAdaTransaksi
                      ? `Tampilkan semua (${deretTerbalik.length})`
                      : `Hanya ada transaksi (${jumlahPeriodeAktif})`}
                  </button>
                ) : null
              }
            >
              {laporan.jumlahPesanan === 0 ? (
                <Kosong teks={`Belum ada transaksi pada ${keterangan}.`} />
              ) : (
                <WadahTabel minLebar="min-w-full">
                  <thead>
                    <tr className="border-b border-zumthor">
                      <th className={th}>{periodeTampil === 'harian' ? 'Tanggal' : 'Bulan'}</th>
                      <th className={`${th} text-right`}>Pesanan</th>
                      <th className={`${th} text-right`}>Pendapatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barisRekap.map((d) => {
                      const tertinggi =
                        jumlahPeriodeAktif > 1 && maksOmzet > 0 && d.total === maksOmzet
                      const kosong = d.jumlah === 0
                      return (
                        <tr
                          key={d.kunci}
                          className={`border-b border-zumthor/60 last:border-0 ${kosong ? 'opacity-50' : ''}`}
                        >
                          <td className={td}>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium">{d.label}</span>
                              {tertinggi && <Lencana tone="hijau">Tertinggi</Lencana>}
                            </div>
                          </td>
                          <td className={`${td} text-right tabular-nums`}>{d.jumlah}</td>
                          <td className={`${td} text-right font-bold tabular-nums`}>
                            {rupiah(d.total)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-zumthor bg-zumthor/40">
                      <td className={`${td} font-jakarta font-extrabold`}>Total</td>
                      <td className={`${td} text-right font-jakarta font-extrabold tabular-nums`}>
                        {laporan.jumlahPesanan}
                      </td>
                      <td className={`${td} text-right font-jakarta font-extrabold tabular-nums`}>
                        {rupiah(laporan.totalPendapatan)}
                      </td>
                    </tr>
                  </tfoot>
                </WadahTabel>
              )}
            </Kartu>
          </div>
        </div>
      )}
    </>
  )
}
