import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Headset,
  Lock,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { BANTUAN_FAQS } from '../data/patientsData';
import { PageRoute } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatDateId } from '../utils/dateUtils';

interface BantuanPageProps {
  onNavigate: (route: PageRoute) => void;
}

const VERIFY_STEPS = [
  {
    step: '1',
    title: 'Periksa identitas pendamping',
    desc: 'Pendamping Muda JAMIN selalu memperkenalkan nama panggilan dan wilayah kerjanya di Palembang.',
  },
  {
    step: '2',
    title: 'Pastikan tidak ada permintaan uang atau kode',
    desc: 'Pendampingan JAMIN gratis. Hentikan percakapan bila ada yang meminta transfer, PIN, OTP, atau kata sandi.',
  },
  {
    step: '3',
    title: 'Cek kanal resmi secara mandiri',
    desc: 'Selalu konfirmasi status resmi melalui Mobile JKN, PANDAWA, atau telepon 165 milik kanal resmi terkait.',
  },
];

export const BantuanPage: React.FC<BantuanPageProps> = ({ onNavigate }) => {
  const { currentDate, resetAllDemoData, openDetail, setEmergencyOpen } = useJamin();
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(BANTUAN_FAQS[0]?.id ?? '');
  const [resetOpen, setResetOpen] = useState(false);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    if (!q) return BANTUAN_FAQS;
    return BANTUAN_FAQS.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.keywords.toLowerCase().includes(q)
    );
  }, [faqSearch]);

  const handleConfirmReset = () => {
    resetAllDemoData();
    setResetOpen(false);
    onNavigate('beranda');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="cmd-card p-6 flex flex-col gap-3">
        <span className="font-semibold text-secondary-dark dark:text-gold">
          Privasi, Keamanan &amp; Darurat
        </span>
        <h1 className="font-display text-display-md text-primary dark:text-white">
          Bantuan dan Keamanan
        </h1>
        <p className="text-surface-muted dark:text-slate-200 max-w-2xl">
          Ketahui batasan privasi JAMIN, cara memverifikasi pendamping, serta
          langkah cepat bila kondisi pasien mendesak.
        </p>
      </section>

      {/* Emergency Box */}
      <section className="rounded-2xl border-2 border-error bg-error-container/25 dark:bg-red-950/35 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-error text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-error dark:text-red-300">
              Keadaan Mendesak? Segera ke IGD atau Hubungi 119
            </h2>
            <p className="text-on-surface dark:text-slate-100 leading-relaxed">
              Jangan pernah menunda pengobatan karena urusan administrasi.
              Berangkat sesuai jadwal, hubungi petugas fasilitas kesehatan, atau
              telepon 119 bila darurat.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href="tel:119"
            className="min-h-[48px] px-5 py-2.5 rounded-md bg-error text-white font-semibold inline-flex items-center gap-2"
          >
            <Phone className="w-5 h-5" aria-hidden="true" />
            <span>Telepon 119</span>
          </a>
          <button
            type="button"
            onClick={() => setEmergencyOpen(true)}
            className="min-h-[48px] px-5 py-2.5 rounded-md border border-error text-error dark:text-red-200 font-semibold cursor-pointer"
          >
            Buka Panduan
          </button>
        </div>
      </section>

      {/* 3 Verification Steps */}
      <section className="flex flex-col gap-4">
        <h2 className="font-headline text-headline-lg text-primary dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-gold" aria-hidden="true" />
          <span>3 Cara Memverifikasi Pendamping yang Aman</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VERIFY_STEPS.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() =>
                openDetail({
                  title: item.title,
                  subtitle: `Verifikasi Langkah ${item.step}`,
                  status: 'Wajib diterapkan',
                  statusTone: 'success',
                  meaning: item.desc,
                  nextStep: 'Simpan pengingat ini sebelum membagikan kabar status apa pun.',
                  responsible: 'Pasien & keluarga',
                  deadline: 'Setiap kali berkomunikasi',
                  history: [
                    {
                      date: formatDateId(currentDate),
                      text: 'JAMIN bukan layanan resmi BPJS Kesehatan atau pemerintah.',
                    },
                  ],
                })
              }
              className="cmd-card p-5 text-left flex flex-col gap-2 cursor-pointer hover:border-gold"
            >
              <span className="w-10 h-10 rounded-full bg-primary text-gold font-headline text-headline-sm flex items-center justify-center">
                {item.step}
              </span>
              <h3 className="font-headline text-headline-sm text-primary dark:text-white">
                {item.title}
              </h3>
              <p className="text-surface-muted dark:text-slate-200 leading-relaxed">
                {item.desc}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Privacy 2 Columns */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="cmd-card p-6 flex flex-col gap-3 border-t-4 border-t-success">
          <h2 className="font-headline text-headline-md text-primary dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-success" aria-hidden="true" />
            <span>Yang Kami Catat</span>
          </h2>
          <ul className="flex flex-col gap-2 text-on-surface dark:text-slate-100">
            <li>• Nama panggilan singkat pasien (tanpa nama lengkap resmi)</li>
            <li>• Wilayah kecamatan dan kelompok risiko (Merah/Kuning/Hijau)</li>
            <li>• Tanggal kontrol berikutnya untuk pengingat Alarm Berobat</li>
            <li>• Status aktif/nonaktif dan progres tahapan tiket</li>
          </ul>
        </div>

        <div className="cmd-card p-6 flex flex-col gap-3 border-t-4 border-t-error">
          <h2 className="font-headline text-headline-md text-primary dark:text-white flex items-center gap-2">
            <XCircle className="w-6 h-6 text-error" aria-hidden="true" />
            <span>Yang Tidak Pernah Kami Minta</span>
          </h2>
          <ul className="flex flex-col gap-2 text-on-surface dark:text-slate-100">
            <li>• Nomor Induk Kependudukan (NIK) atau nomor kartu penuh</li>
            <li>• Diagnosis medis, hasil laboratorium, atau rekam medis</li>
            <li>• PIN, OTP, kata sandi, atau kode rahasia perbankan</li>
            <li>• Foto dokumen pribadi atau uang dalam bentuk apa pun</li>
          </ul>
        </div>
      </section>

      {/* Searchable FAQ Accordion */}
      <section className="cmd-card p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="font-headline text-headline-md text-primary dark:text-white flex items-center gap-2">
            <Lock className="w-6 h-6 text-gold" aria-hidden="true" />
            <span>Tanya Jawab Keamanan</span>
          </h2>
          <div className="relative flex items-center w-full md:w-80">
            <Search
              className="w-5 h-5 absolute left-3 text-surface-muted dark:text-slate-300 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari pertanyaan bantuan"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              placeholder="Cari pertanyaan..."
              className="min-h-[48px] w-full pl-10 pr-3 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {filteredFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id} className="cmd-subsurface rounded-xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  className="w-full min-h-[56px] px-5 py-3 flex items-center justify-between gap-3 text-left font-semibold text-primary dark:text-white cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-gold' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-on-surface dark:text-slate-200 leading-relaxed border-t border-outline-variant/50 dark:border-white/10 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
          {filteredFaqs.length === 0 && (
            <p className="cmd-subsurface p-4 text-surface-muted dark:text-slate-200">
              Tidak ditemukan pertanyaan dengan kata kunci tersebut.
            </p>
          )}
        </div>
      </section>

      {/* Contact & Reset Demo Data */}
      <section className="cmd-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-primary text-gold flex items-center justify-center shrink-0">
            <Headset className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-headline-sm text-primary dark:text-white">
              Tentang Prototipe Ini
            </h2>
            <p className="text-surface-muted dark:text-slate-200">
              Prototipe. Seluruh data adalah ilustrasi. Dibuat oleh Tim Avanomics.
              Bukan sistem resmi BPJS Kesehatan atau pemerintah.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="min-h-[48px] px-5 py-2.5 rounded-md border border-error text-error font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0 hover:bg-error-container/30"
        >
          <RotateCcw className="w-5 h-5" aria-hidden="true" />
          <span>Reset Data Simulasi</span>
        </button>
      </section>

      <ConfirmDialog
        open={resetOpen}
        titleId="reset-demo-title"
        title="Reset Seluruh Data Simulasi?"
        icon={<RotateCcw className="w-6 h-6" aria-hidden="true" />}
        iconContainerClassName="bg-error text-white"
        onClose={() => setResetOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-md border border-outline text-primary font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="min-h-[48px] px-6 py-2.5 rounded-md bg-error text-white font-semibold cursor-pointer"
            >
              Ya, Reset Semua
            </button>
          </>
        }
      >
        <p className="text-on-surface leading-relaxed">
          Seluruh tiket baru, catatan, pesan, alarm, pemberitahuan, dan tanggal
          Mesin Waktu akan dikembalikan ke data awal 24 pasien ilustrasi.
        </p>
      </ConfirmDialog>
    </div>
  );
};
