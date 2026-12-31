import { CircleCheck, KeyRound } from 'lucide-react'
import KartuLangkah from './KartuLangkah'
import Field, { inputClass } from './Field'

function formatDetik(detik) {
  const m = Math.floor(detik / 60)
  const s = detik % 60
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}d`
}

export default function FormPenerima({
  form,
  onChange,
  wajibOtp = false,
  otp = '',
  onOtp,
  onKirimOtp,
  sedangKirimOtp = false,
  hitungMundurOtp = 0,
  infoOtp = '',
  galatOtp = '',
}) {
  const waValid = form.whatsapp.replace(/\D/g, '').length >= 9
  const namaTerisi = form.nama.trim().length > 0

  return (
    <KartuLangkah no={1} judul="Informasi Penerima">
      <div className="space-y-4">
        <Field label="Nama Lengkap Pembeli / Bisnis *">
          <input
            name="nama"
            value={form.nama}
            onChange={onChange}
            required
            placeholder="Contoh: Budi Santoso (RM Barokah Bahari)"
            className={inputClass}
          />
        </Field>

        <Field label="Nomor WhatsApp Aktif *">
          <span className="relative block">
            <span className="absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 font-inter text-xs text-zodiac">
              <span className="h-3 w-4 rounded-sm bg-linear-to-b from-thunderbird to-white ring-1 ring-mako/20" />
              +62
            </span>
            <input
              name="whatsapp"
              type="tel"
              inputMode="tel"
              value={form.whatsapp}
              onChange={onChange}
              required
              placeholder="82129818323"
              className={`${inputClass} pl-16 pr-10`}
            />
            {waValid && (
              <CircleCheck size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-pelorous" />
            )}
          </span>
        </Field>

        {wajibOtp && (
          <div className="space-y-2.5 rounded-xl border border-pelorous/40 bg-zumthor/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-jakarta text-xs font-extrabold text-zodiac">
                <KeyRound size={14} className="text-pelorous" />
                Verifikasi WhatsApp (OTP)
              </p>
              <span className="rounded-full bg-white px-2 py-0.5 font-jakarta text-[10px] font-bold text-mako">
                Wajib tanpa login
              </span>
            </div>
            <p className="font-inter text-[11px] leading-relaxed text-mako">
              Kirim kode 6 digit ke WhatsApp Anda untuk memastikan nomor aktif sebelum membuat pesanan.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={sedangKirimOtp || hitungMundurOtp > 0 || !waValid || !namaTerisi}
                onClick={onKirimOtp}
                className="shrink-0 cursor-pointer rounded-lg bg-zodiac px-3.5 py-2.5 font-jakarta text-xs font-bold text-white transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sedangKirimOtp
                  ? 'Mengirim OTP...'
                  : hitungMundurOtp > 0
                    ? `Kirim Ulang (${formatDetik(hitungMundurOtp)})`
                    : 'Kirim Kode OTP'}
              </button>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => onOtp?.(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Masukkan 6 digit kode OTP"
                className={`${inputClass} font-mono tracking-widest`}
              />
            </div>

            {infoOtp && (
              <p role="status" className="font-inter text-[11px] font-semibold text-chateau">
                {infoOtp}
              </p>
            )}
            {galatOtp && (
              <p role="alert" className="font-inter text-[11px] font-semibold text-thunderbird">
                {galatOtp}
              </p>
            )}
          </div>
        )}

        <Field label="Instruksi Khusus Siang Ikan & Kemasan" hint="Opsional">
          <input
            name="catatan"
            value={form.catatan}
            onChange={onChange}
            placeholder="Contoh: Tolong disiangi bersih (buang sisik & insang), pisahkan kantong per 1 KG."
            className={inputClass}
          />
        </Field>
      </div>
    </KartuLangkah>
  )
}
