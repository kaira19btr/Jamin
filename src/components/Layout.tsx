import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarClock,
  ClipboardCheck,
  Eye,
  GitBranch,
  Headset,
  Home,
  Info,
  Moon,
  Presentation,
  ShieldCheck,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { PageRoute, UserRole } from '../types';
import { formatDateShortId } from '../utils/dateUtils';
import { speakIndonesian, stopSpeaking } from '../utils/speech';

interface LayoutProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  speechText: string;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  route: PageRoute;
  label: string;
  shortLabel: string;
  Icon: React.ElementType;
  mobilePrimary?: boolean;
}[] = [
  { route: 'beranda', label: 'Beranda', shortLabel: 'Beranda', Icon: Home, mobilePrimary: true },
  { route: 'jamin-cek', label: 'JAMIN CEK', shortLabel: 'Cek', Icon: ClipboardCheck, mobilePrimary: true },
  { route: 'jamin-urus', label: 'JAMIN URUS', shortLabel: 'Urus', Icon: GitBranch, mobilePrimary: true },
  { route: 'jamin-jaga', label: 'JAMIN JAGA', shortLabel: 'Jaga', Icon: ShieldCheck, mobilePrimary: true },
  { route: 'ruang-pendamping', label: 'Ruang Pendamping', shortLabel: 'Kader', Icon: Users, mobilePrimary: true },
  { route: 'peta-hambatan', label: 'Peta Hambatan', shortLabel: 'Peta', Icon: BarChart3 },
  { route: 'bantuan', label: 'Bantuan', shortLabel: 'Bantuan', Icon: Headset },
];

const ROLE_OPTIONS: { id: UserRole; label: string }[] = [
  { id: 'pasien', label: 'Pasien' },
  { id: 'pendamping', label: 'Pendamping' },
  { id: 'koordinator', label: 'Koordinator' },
];

export const Layout: React.FC<LayoutProps> = ({
  currentRoute,
  onNavigate,
  speechText,
  children,
}) => {
  const {
    role,
    setRole,
    theme,
    toggleTheme,
    easyMode,
    setEasyMode,
    currentDate,
    unreadNotificationsCount,
    setNotificationsOpen,
    timeDrawerOpen,
    setTimeDrawerOpen,
    setPresentationOpen,
    setEmergencyOpen,
  } = useJamin();

  const [speaking, setSpeaking] = useState(false);

  const handleToggleSpeech = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      const ok = speakIndonesian(speechText, () => setSpeaking(false));
      setSpeaking(ok);
    }
  };

  const visibleNavItems = easyMode
    ? NAV_ITEMS.filter((item) =>
        ['beranda', 'jamin-cek', 'jamin-urus', 'jamin-jaga', 'bantuan'].includes(item.route)
      )
    : NAV_ITEMS;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row cmd-grid-bg">
      {/* Desktop Left Side Navigation */}
      <aside
        aria-label="Navigasi samping"
        className="hidden lg:flex flex-col w-72 shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-outline-variant dark:border-sky-glow/20 bg-surface/95 dark:bg-[#030f29]/95 px-4 py-5 gap-5 z-30"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('beranda')}
          className="flex items-center gap-3 px-2 min-h-[48px] rounded-xl cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-gold"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-navy to-blue border border-sky-glow/40 flex items-center justify-center text-gold shadow-lg shrink-0">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="font-display text-headline-md text-primary dark:text-white tracking-tight block leading-none">
              JAMIN
            </span>
            <span className="text-[16px] text-surface-muted dark:text-sky-glow">
              Palembang
            </span>
          </div>
        </button>

        {/* Role Switcher */}
        <div className="cmd-subsurface p-2 flex flex-col gap-2">
          <span className="px-2 text-[16px] font-semibold text-surface-muted dark:text-slate-200">
            Peran Aktif
          </span>
          <div className="grid grid-cols-1 gap-1.5" role="group" aria-label="Pilih peran">
            {ROLE_OPTIONS.map((opt) => {
              const active = role === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRole(opt.id)}
                  className={`min-h-[48px] px-3 rounded-lg font-semibold text-left cursor-pointer transition-colors ${
                    active
                      ? 'cmd-btn-gold'
                      : 'text-primary dark:text-slate-100 hover:bg-surface dark:hover:bg-blue/30'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Navigasi utama" className="flex flex-col gap-1.5">
          {visibleNavItems.map(({ route, label, Icon }) => {
            const active = currentRoute === route;
            return (
              <button
                key={route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(route)}
                className={`min-h-[48px] px-3 rounded-xl flex items-center gap-3 font-semibold text-left cursor-pointer transition-all ${
                  active
                    ? 'bg-primary text-white dark:bg-blue/70 dark:border dark:border-sky-glow/50 shadow-md'
                    : 'text-on-surface dark:text-slate-100 hover:bg-surface-container dark:hover:bg-blue/25'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Emergency Button */}
        <div className="mt-auto flex flex-col gap-2 pt-3 border-t border-outline-variant dark:border-sky-glow/20">
          <button
            type="button"
            onClick={() => setEmergencyOpen(true)}
            className="min-h-[48px] w-full px-4 rounded-xl bg-error text-white font-semibold flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 shadow-lg"
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            <span>Darurat</span>
          </button>

          <button
            type="button"
            onClick={() => setPresentationOpen(true)}
            className="min-h-[48px] w-full px-4 rounded-xl border border-gold/70 text-primary dark:text-gold font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-warm dark:hover:bg-amber-950/40"
          >
            <Presentation className="w-5 h-5" aria-hidden="true" />
            <span>Mode Presentasi</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-8">
        {/* Shared Prototype Notice Bar */}
        <div className="bg-surface-warm dark:bg-[#2c2100] border-b border-gold/60 py-2 px-4">
          <div className="max-w-[1200px] mx-auto flex items-center justify-center gap-2 text-center">
            <Info className="w-5 h-5 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
            <p className="font-semibold text-on-surface-warm dark:text-amber-100">
              Prototipe. Seluruh data adalah ilustrasi.
            </p>
          </div>
        </div>

        {/* Sticky Utility Top Bar */}
        <header className="sticky top-0 z-20 border-b border-outline-variant dark:border-sky-glow/20 bg-surface/95 dark:bg-[#041438]/92 px-4 py-2.5">
          <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-2">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => onNavigate('beranda')}
                className="min-h-[48px] inline-flex items-center gap-2 font-display text-headline-sm text-primary dark:text-white cursor-pointer"
              >
                <ShieldCheck className="w-6 h-6 text-gold" aria-hidden="true" />
                <span>JAMIN</span>
              </button>
            </div>

            {/* Active Date / Mesin Waktu Toggle */}
            <button
              type="button"
              onClick={() => setTimeDrawerOpen(!timeDrawerOpen)}
              className="min-h-[48px] px-3 rounded-xl border border-outline-variant dark:border-sky-glow/30 bg-surface-container dark:bg-blue/30 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:brightness-105"
            >
              <CalendarClock className="w-5 h-5 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{formatDateShortId(currentDate)} 2027</span>
            </button>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-label={speaking ? 'Hentikan pembacaan' : 'Bacakan halaman'}
                className="min-h-[48px] px-3 rounded-xl border border-outline-variant dark:border-sky-glow/25 text-primary dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
              >
                {speaking ? (
                  <VolumeX className="w-5 h-5 text-gold" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {speaking ? 'Berhenti' : 'Bacakan'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={easyMode}
                onClick={() => setEasyMode(!easyMode)}
                className={`min-h-[48px] px-3 rounded-xl border font-semibold inline-flex items-center gap-2 cursor-pointer ${
                  easyMode
                    ? 'bg-gold text-dark-navy border-gold'
                    : 'border-outline-variant dark:border-sky-glow/25 text-primary dark:text-white hover:bg-surface-container dark:hover:bg-blue/30'
                }`}
              >
                <Eye className="w-5 h-5" aria-hidden="true" />
                <span className="hidden sm:inline">Mode Mudah</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
                className="min-w-[48px] min-h-[48px] rounded-xl border border-outline-variant dark:border-sky-glow/25 text-primary dark:text-gold inline-flex items-center justify-center cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Moon className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                aria-label={`Pemberitahuan (${unreadNotificationsCount} belum dibaca)`}
                className="relative min-w-[48px] min-h-[48px] rounded-xl border border-outline-variant dark:border-sky-glow/25 text-primary dark:text-white inline-flex items-center justify-center cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[24px] h-6 px-1 rounded-full bg-error text-white text-[16px] leading-none font-bold inline-flex items-center justify-center tabular-nums">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="lg:hidden min-h-[48px] px-3 rounded-xl bg-error text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                <span>Darurat</span>
              </button>
            </div>
          </div>

          {/* Mobile Role Switcher Row */}
          <div className="lg:hidden mt-2 flex items-center gap-1.5 overflow-x-auto pb-1">
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={role === opt.id}
                onClick={() => setRole(opt.id)}
                className={`min-h-[48px] px-4 rounded-lg font-semibold shrink-0 cursor-pointer ${
                  role === opt.id
                    ? 'cmd-btn-gold'
                    : 'cmd-subsurface text-primary dark:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPresentationOpen(true)}
              className="min-h-[48px] px-3 rounded-lg border border-gold text-primary dark:text-gold font-semibold shrink-0 cursor-pointer"
            >
              Presentasi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('peta-hambatan')}
              className="min-h-[48px] px-3 rounded-lg cmd-subsurface text-primary dark:text-white font-semibold shrink-0 cursor-pointer"
            >
              Peta Hambatan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bantuan')}
              className="min-h-[48px] px-3 rounded-lg cmd-subsurface text-primary dark:text-white font-semibold shrink-0 cursor-pointer"
            >
              Bantuan
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div key={currentRoute} className="max-w-[1200px] mx-auto animate-page-enter">
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t border-outline-variant dark:border-sky-glow/20 bg-primary-deep text-white px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="font-display text-headline-sm text-white">JAMIN</span>
              <p className="text-slate-200">
                Jaringan Anak Muda untuk Informasi dan Navigasi Jaminan Kesehatan — Palembang
              </p>
              <p className="text-slate-300">
                Bukan sistem resmi BPJS Kesehatan atau pemerintah. Tanpa logo resmi.
              </p>
            </div>
            <div className="flex flex-col md:items-end gap-1">
              <p className="font-semibold text-gold">
                JAMIN tidak pernah meminta uang, PIN, atau OTP.
              </p>
              <p className="text-slate-200">Dibuat oleh Tim Avanomics</p>
              <p className="text-slate-300">
                Prototipe. Seluruh data adalah ilustrasi.
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-outline-variant dark:border-sky-glow/25 bg-surface/98 dark:bg-[#041230]/98 grid grid-cols-5"
      >
        {NAV_ITEMS.filter((i) => i.mobilePrimary).map(({ route, shortLabel, Icon }) => {
          const active = currentRoute === route;
          return (
            <button
              key={route}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(route)}
              className={`min-h-[60px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active
                  ? 'text-primary dark:text-gold font-semibold bg-surface-container/60 dark:bg-blue/30'
                  : 'text-surface-muted dark:text-slate-300'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[16px] leading-tight">{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
