/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { JaminProvider, useJamin } from './context/JaminContext';
import { Layout } from './components/Layout';
import { DetailDrawer } from './components/DetailDrawer';
import { NotificationCenter } from './components/NotificationCenter';
import { EmergencySheet } from './components/EmergencySheet';
import { MesinWaktuBar } from './components/MesinWaktuBar';
import { PresentationOverlay } from './components/PresentationOverlay';
import { BerandaPage } from './pages/BerandaPage';
import { JaminCekPage } from './pages/JaminCekPage';
import { JaminUrusPage } from './pages/JaminUrusPage';
import { JaminJagaPage } from './pages/JaminJagaPage';
import { PetaHambatanPage } from './pages/PetaHambatanPage';
import { RuangPendampingPage } from './pages/RuangPendampingPage';
import { BantuanPage } from './pages/BantuanPage';
import { PageRoute } from './types';
import { formatDateId } from './utils/dateUtils';

const ROUTE_TITLES: Record<PageRoute, string> = {
  beranda: 'Beranda — JAMIN',
  'jamin-cek': 'JAMIN CEK — JAMIN',
  'jamin-urus': 'JAMIN URUS — JAMIN',
  'jamin-jaga': 'JAMIN JAGA — JAMIN',
  'peta-hambatan': 'Peta Hambatan — JAMIN',
  'ruang-pendamping': 'Ruang Pendamping — JAMIN',
  bantuan: 'Bantuan dan Keamanan — JAMIN',
};

const VALID_ROUTES = new Set<PageRoute>([
  'beranda',
  'jamin-cek',
  'jamin-urus',
  'jamin-jaga',
  'peta-hambatan',
  'ruang-pendamping',
  'bantuan',
]);

function readRouteFromHash(): PageRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim() as PageRoute;
  return VALID_ROUTES.has(cleaned) ? cleaned : 'beranda';
}

const JaminShell: React.FC = () => {
  const { activePatient, activeTicket, currentDate, navigateFnRef } = useJamin();
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(() =>
    readRouteFromHash()
  );

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentRoute(readRouteFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    document.title = ROUTE_TITLES[currentRoute];
  }, [currentRoute]);

  const navigate = (route: PageRoute) => {
    setCurrentRoute(route);
    window.location.hash = route === 'beranda' ? '' : `#${route}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  navigateFnRef.current = navigate;

  const speechText = useMemo(() => {
    const dateText = formatDateId(currentDate);
    switch (currentRoute) {
      case 'beranda':
        return `Halaman Beranda JAMIN, tanggal simulasi ${dateText}. Pasien aktif saat ini ${activePatient.nickname} dengan status ${activePatient.status.replace('_', ' ')}. Ketuk perisai Inti Jaminan untuk melihat rincian lengkap. Jangan menunda terapi.`;
      case 'jamin-cek':
        return `Halaman JAMIN CEK. Pilih pasien ${activePatient.nickname}, atur Alarm Berobat, periksa status secara mandiri lewat kanal resmi, lalu tekan salah satu tombol hasil pemeriksaan.`;
      case 'jamin-urus':
        return `Halaman JAMIN URUS untuk tiket ${activeTicket?.id ?? 'pendampingan'} pasien ${activePatient.nickname}. Lihat peta jalur bercahaya A sampai D, daftar periksa berkas tanpa unggah, dan simulasi keputusan. Jangan menunda terapi.`;
      case 'jamin-jaga':
        return `Halaman JAMIN JAGA untuk ${activePatient.nickname}. Lengkapi keempat segmen perisai perbaikan data hingga seluruhnya dikonfirmasi pendamping.`;
      case 'peta-hambatan':
        return `Halaman Peta Hambatan yang dihitung langsung dari 24 pasien ilustrasi per ${dateText}. Jumlah di bawah 5 disamarkan menjadi kurang dari 5. Ketuk grafik untuk menyaring seluruh halaman.`;
      case 'ruang-pendamping':
        return `Halaman Ruang Pendamping. Gunakan pencarian, filter, dan pengurutan untuk menangani tiket masuk dari JAMIN CEK serta mencatat simulasi keputusan.`;
      case 'bantuan':
        return `Halaman Bantuan dan Keamanan. JAMIN tidak pernah meminta NIK, diagnosis, PIN, OTP, foto dokumen, atau uang. Dalam keadaan darurat, segera ke IGD atau hubungi 119.`;
    }
  }, [currentRoute, activePatient, activeTicket, currentDate]);

  const renderPage = () => {
    switch (currentRoute) {
      case 'beranda':
        return <BerandaPage onNavigate={navigate} />;
      case 'jamin-cek':
        return <JaminCekPage onNavigate={navigate} />;
      case 'jamin-urus':
        return <JaminUrusPage onNavigate={navigate} />;
      case 'jamin-jaga':
        return <JaminJagaPage onNavigate={navigate} />;
      case 'peta-hambatan':
        return <PetaHambatanPage onNavigate={navigate} />;
      case 'ruang-pendamping':
        return <RuangPendampingPage onNavigate={navigate} />;
      case 'bantuan':
        return <BantuanPage onNavigate={navigate} />;
      default:
        return <BerandaPage onNavigate={navigate} />;
    }
  };

  return (
    <>
      <Layout
        currentRoute={currentRoute}
        onNavigate={navigate}
        speechText={speechText}
      >
        {renderPage()}
      </Layout>
      <DetailDrawer />
      <NotificationCenter onNavigate={navigate} />
      <EmergencySheet onNavigate={navigate} />
      <MesinWaktuBar />
      <PresentationOverlay onNavigate={navigate} />
    </>
  );
};

export default function App() {
  return (
    <JaminProvider>
      <JaminShell />
    </JaminProvider>
  );
}
