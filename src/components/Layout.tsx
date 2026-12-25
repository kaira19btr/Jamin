import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
  Menu,
  Moon,
  Presentation,
  Settings2,
  ShieldCheck,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { PageRoute, UserRole } from '../types';
import { formatDateShortId } from '../utils/dateUtils';
import { speakIndonesian, stopSpeaking } from '../utils/speech';
import { MesinWaktuBar } from './MesinWaktuBar';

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
  allowedRoles: UserRole[];
}[] = [
  { route: 'beranda', label: 'Beranda', shortLabel: 'Beranda', Icon: Home, allowedRoles: ['pasien', 'pendamping', 'koordinator'] },
  { route: 'jamin-cek', label: 'JAMIN CEK', shortLabel: 'Cek', Icon: ClipboardCheck, allowedRoles: ['pasien', 'pendamping', 'koordinator'] },
  { route: 'jamin-urus', label: 'JAMIN URUS', shortLabel: 'Urus', Icon: GitBranch, allowedRoles: ['pasien', 'pendamping', 'koordinator'] },
  { route: 'jamin-jaga', label: 'JAMIN JAGA', shortLabel: 'Jaga', Icon: ShieldCheck, allowedRoles: ['pasien', 'pendamping', 'koordinator'] },
  { route: 'ruang-pendamping', label: 'Ruang Pendamping', shortLabel: 'Kader', Icon: Users, allowedRoles: ['pendamping', 'koordinator'] },
  { route: 'peta-hambatan', label: 'Peta Hambatan', shortLabel: 'Peta', Icon: BarChart3, allowedRoles: ['pendamping', 'koordinator'] },
  { route: 'bantuan', label: 'Bantuan', shortLabel: 'Bantuan', Icon: Headset, allowedRoles: ['pasien', 'pendamping', 'koordinator'] },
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
    setDemoSettingsOpen,
    presentationOpen,
  } = useJamin();

  const [speaking, setSpeaking] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Close mobile "Lainnya" menu with Escape key
  useEffect(() => {
    if (!moreMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreMenuOpen]);

  const handleToggleSpeech = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      const ok = speakIndonesian(speechText, () => setSpeaking(false));
      setSpeaking(ok);
    }
  };

  // Mode Mudah enlarges and simplifies panels, but NEVER hides pages the role can access
  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(role)
  );

  // Mobile primary bottom bar: Beranda, Cek, Urus, Jaga, Lainnya
  const mobilePrimaryRoutes: PageRoute[] = ['beranda', 'jamin-cek', 'jamin-urus', 'jamin-jaga'];

  return (
    <div className="min-h-screen flex flex-col md:flex-row cmd-grid-bg overflow-x-clip">
      {/* Desktop/Tablet Left Sidebar: icon-only at 768–1279px (md), full at >=1280px (xl), fits 768px height */}
      <aside
        aria-label="Navigasi samping"
        className="hidden md:flex flex-col md:w-20 xl:w-72 shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-outline-variant dark:border-sky-glow/20 bg-surface dark:bg-[#030f29] md:px-2 xl:px-3.5 py-2.5 gap-2 z-30"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('beranda')}
          title="JAMIN Palembang"
          className="flex items-center justify-center xl:justify-start gap-2.5 px-2 min-h-[42px] rounded-xl cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-gold shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy to-blue border border-sky-glow/40 flex items-center justify-center text-gold shadow-lg shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="hidden xl:block min-w-0">
            <span className="font-display text-headline-md text-primary dark:text-white tracking-tight block leading-none">
              JAMIN
            </span>
            <span className="text-[16px] text-surface-muted dark:text-sky-glow">
              Palembang
            </span>
          </div>
        </button>

        {/* Role Switcher (compact so entire sidebar fits comfortably at 1366x768) */}
        <div className="hidden xl:flex cmd-subsurface p-1.5 flex-col gap-1 shrink-0">
          <span className="px-2 text-[16px] leading-tight font-semibold text-surface-muted dark:text-slate-200">
            Peran Aktif
          </span>
          <div className="grid grid-cols-1 gap-1" role="group" aria-label="Pilih peran">
            {ROLE_OPTIONS.map((opt) => {
              const active = role === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRole(opt.id)}
                  className={`min-h-[38px] px-3 rounded-lg font-semibold text-left cursor-pointer transition-colors ${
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
        <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
          {visibleNavItems.map(({ route, label, Icon }) => {
            const active = currentRoute === route;
            return (
              <button
                key={route}
                type="button"
                title={label}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(route)}
                className={`min-h-[42px] md:px-0 xl:px-3 rounded-xl flex items-center justify-center xl:justify-start gap-2.5 font-semibold text-left cursor-pointer transition-all ${
                  active
                    ? 'bg-primary text-white dark:bg-blue/70 dark:border dark:border-sky-glow/50 shadow-md'
                    : 'text-on-surface dark:text-slate-100 hover:bg-surface-container dark:hover:bg-blue/25'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Emergency, Mode Presentasi & Pengaturan Demo */}
        <div className="mt-auto flex flex-col gap-1.5 pt-2 border-t border-outline-variant dark:border-sky-glow/20 shrink-0">
          <button
            type="button"
            title="Darurat"
            aria-label="Darurat"
            onClick={() => setEmergencyOpen(true)}
            className="min-h-[42px] w-full px-2 xl:px-3 rounded-xl bg-error text-white font-semibold flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 shadow-lg"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Darurat</span>
          </button>

          <button
            type="button"
            title="Mode Presentasi"
            aria-label="Mode Presentasi"
            onClick={() => setPresentationOpen(true)}
            className="min-h-[42px] w-full px-2 xl:px-3 rounded-xl border border-gold/70 text-primary dark:text-gold font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-warm dark:hover:bg-amber-950/40"
          >
            <Presentation className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Mode Presentasi</span>
          </button>

          <button
            type="button"
            title="Pengaturan Demo"
            aria-label="Pengaturan Demo"
            onClick={() => setDemoSettingsOpen(true)}
            className="min-h-[42px] w-full px-2 xl:px-3 rounded-xl border border-outline-variant dark:border-sky-glow/25 text-primary dark:text-sky-glow font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
          >
            <Settings2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Pengaturan Demo</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          presentationOpen ? 'pb-40 md:pb-24' : 'pb-24 md:pb-8'
        }`}
      >
        {/* Shared Prototype Notice Bar */}
        <div className="bg-surface-warm dark:bg-[#2c2100] border-b border-gold/60 py-2 px-4">
          <div className="max-w-[1200px] mx-auto flex items-center justify-center gap-2 text-center">
            <Info className="w-5 h-5 text-secondary-dark dark:text-gold shrink-0" aria-hidden="true" />
            <p className="font-semibold text-on-surface-warm dark:text-amber-100">
              Prototipe. Seluruh data adalah ilustrasi.
            </p>
          </div>
        </div>

        {/* Sticky OPAQUE Utility Top Bar */}
        <header className="sticky top-0 z-20 border-b border-outline-variant dark:border-sky-glow/20 bg-surface dark:bg-[#041438] px-3 sm:px-4 py-2.5 shadow-sm">
          <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-2">
            {/* Mobile Brand + Compact Role Dropdown */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('beranda')}
                className="md:hidden min-h-[48px] inline-flex items-center gap-1.5 font-display text-headline-sm text-primary dark:text-white cursor-pointer"
              >
                <ShieldCheck className="w-6 h-6 text-gold shrink-0" aria-hidden="true" />
                <span>JAMIN</span>
              </button>

              {/* Compact Role Dropdown on mobile & collapsed tablet (hidden on xl where sidebar shows buttons) */}
              <div className="xl:hidden">
                <label htmlFor="header-role-select" className="sr-only">
                  Pilih peran aktif
                </label>
                <select
                  id="header-role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="min-h-[48px] px-2.5 rounded-xl border border-gold bg-surface-warm dark:bg-[#07204d] text-primary dark:text-gold font-semibold cursor-pointer"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Mesin Waktu Toggle */}
              <button
                type="button"
                onClick={() => setTimeDrawerOpen(!timeDrawerOpen)}
                className={`min-h-[48px] px-2.5 sm:px-3 rounded-xl border font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  timeDrawerOpen
                    ? 'bg-gold text-dark-navy border-gold'
                    : 'border-outline-variant dark:border-sky-glow/30 bg-surface-container dark:bg-blue/30 text-primary dark:text-white'
                }`}
              >
                <CalendarClock className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="tabular-nums hidden sm:inline">
                  {formatDateShortId(currentDate)} 2027
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-label={speaking ? 'Hentikan pembacaan' : 'Bacakan halaman'}
                className="min-h-[48px] min-w-[48px] px-2.5 rounded-xl border border-outline-variant dark:border-sky-glow/25 text-primary dark:text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-surface-container dark:hover:bg-blue/30"
              >
                {speaking ? (
                  <VolumeX className="w-5 h-5 text-gold" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                )}
                <span className="hidden lg:inline">
                  {speaking ? 'Berhenti' : 'Bacakan'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={easyMode}
                aria-label="Mode Mudah"
                onClick={() => setEasyMode(!easyMode)}
                className={`min-h-[48px] min-w-[48px] px-2.5 rounded-xl border font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  easyMode
                    ? 'bg-gold text-dark-navy border-gold'
                    : 'border-outline-variant dark:border-sky-glow/25 text-primary dark:text-white hover:bg-surface-container dark:hover:bg-blue/30'
                }`}
              >
                <Eye className="w-5 h-5" aria-hidden="true" />
                <span className="hidden lg:inline">Mode Mudah</span>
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
                className="md:hidden min-h-[48px] px-3 rounded-xl bg-error text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Darurat</span>
              </button>
            </div>
          </div>
        </header>

        {/* Inline Mesin Waktu Dock (NEVER overlaps Darurat or Mode Presentasi) */}
        <MesinWaktuBar />

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 xl:px-8 py-6 min-w-0">
          <div key={currentRoute} className="max-w-[1200px] mx-auto animate-page-enter min-w-0">
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t border-outline-variant dark:border-sky-glow/20 bg-primary-deep text-white px-4 sm:px-6 xl:px-8 py-6">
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

      {/* Mobile Bottom Navigation Bar: Beranda, Cek, Urus, Jaga, Lainnya */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-outline-variant dark:border-sky-glow/25 bg-surface dark:bg-[#041230] grid grid-cols-5"
      >
        {NAV_ITEMS.filter((i) => mobilePrimaryRoutes.includes(i.route)).map(
          ({ route, shortLabel, Icon }) => {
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
          }
        )}

        <button
          type="button"
          onClick={() => setMoreMenuOpen(true)}
          aria-expanded={moreMenuOpen}
          className={`min-h-[60px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            ['ruang-pendamping', 'peta-hambatan', 'bantuan'].includes(currentRoute)
              ? 'text-primary dark:text-gold font-semibold bg-surface-container/60 dark:bg-blue/30'
              : 'text-surface-muted dark:text-slate-300'
          }`}
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
          <span className="text-[16px] leading-tight">Lainnya</span>
        </button>
      </nav>

      {/* Mobile "Lainnya" Portal Sheet */}
      {moreMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lainnya-menu-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <button
              type="button"
              aria-label="Tutup menu lainnya"
              onClick={() => setMoreMenuOpen(false)}
              className="fixed inset-0 bg-black/70 cursor-pointer border-0"
            />
            <div className="relative z-10 w-full max-w-sm bg-surface dark:bg-[#06183b] text-on-surface dark:text-white rounded-2xl border border-sky-glow/30 p-5 flex flex-col gap-3 shadow-2xl animate-page-enter">
              <div className="flex items-center justify-between gap-2 border-b border-outline-variant dark:border-sky-glow/20 pb-3">
                <h2
                  id="lainnya-menu-title"
                  className="font-headline text-headline-md text-primary dark:text-white"
                >
                  Menu Lainnya
                </h2>
                <button
                  type="button"
                  aria-label="Tutup menu lainnya"
                  onClick={() => setMoreMenuOpen(false)}
                  className="min-w-[48px] min-h-[48px] rounded-md border border-outline-variant dark:border-sky-glow/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-6 h-6" aria-hidden="true" />
                </button>
              </div>

              {role !== 'pasien' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onNavigate('ruang-pendamping');
                    }}
                    className="min-h-[48px] px-4 rounded-xl cmd-subsurface flex items-center gap-3 font-semibold text-primary dark:text-white cursor-pointer"
                  >
                    <Users className="w-5 h-5 text-gold" aria-hidden="true" />
                    <span>Ruang Pendamping</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onNavigate('peta-hambatan');
                    }}
                    className="min-h-[48px] px-4 rounded-xl cmd-subsurface flex items-center gap-3 font-semibold text-primary dark:text-white cursor-pointer"
                  >
                    <BarChart3 className="w-5 h-5 text-sky-glow" aria-hidden="true" />
                    <span>Peta Hambatan</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onNavigate('bantuan');
                }}
                className="min-h-[48px] px-4 rounded-xl cmd-subsurface flex items-center gap-3 font-semibold text-primary dark:text-white cursor-pointer"
              >
                <Headset className="w-5 h-5 text-sky-glow" aria-hidden="true" />
                <span>Bantuan</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setPresentationOpen(true);
                }}
                className="min-h-[48px] px-4 rounded-xl border border-gold flex items-center gap-3 font-semibold text-primary dark:text-gold cursor-pointer"
              >
                <Presentation className="w-5 h-5" aria-hidden="true" />
                <span>Mode Presentasi</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setDemoSettingsOpen(true);
                }}
                className="min-h-[48px] px-4 rounded-xl border border-outline-variant dark:border-sky-glow/30 flex items-center gap-3 font-semibold text-primary dark:text-sky-glow cursor-pointer"
              >
                <Settings2 className="w-5 h-5" aria-hidden="true" />
                <span>Pengaturan Demo</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
