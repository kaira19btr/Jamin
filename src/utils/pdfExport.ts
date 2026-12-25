import { jsPDF } from 'jspdf';
import { PatientRecord, RouteEvaluation, TicketRecord } from '../types';
import { formatDateId } from './dateUtils';
import { getInsuranceStatusLabel, getTicketStatusLabel } from './caseRules';

export function downloadTicketPdf(
  ticket: TicketRecord,
  patient: PatientRecord,
  routeEvaluations: RouteEvaluation[],
  currentDate: string
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  let y = 52;

  doc.setFillColor(4, 48, 95);
  doc.rect(0, 0, 595, 92, 'F');
  doc.setTextColor(237, 177, 4);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('JAMIN - Ringkasan Tiket Pendampingan', margin, 36);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text(`Tiket ${ticket.id} - ${patient.caseCode}`, margin, 66);

  y = 118;
  doc.setFillColor(255, 249, 233);
  doc.rect(margin, y - 16, 507, 28, 'F');
  doc.setTextColor(64, 45, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    'Prototipe. Seluruh data adalah ilustrasi. Dokumen ini tidak memuat NIK, diagnosis, PIN, atau OTP.',
    margin + 10,
    y + 2
  );

  y += 38;
  doc.setTextColor(4, 20, 56);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Informasi Utama', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const infoLines = [
    `Kode Kasus: ${patient.caseCode} (${patient.nickname})`,
    `Wilayah: ${patient.district}`,
    `Kelompok Risiko: ${patient.group.toUpperCase()}`,
    `Pendamping: ${ticket.companion}`,
    `Status Jaminan: ${getInsuranceStatusLabel(patient.status)}`,
    `Status Tiket: ${getTicketStatusLabel(ticket.status)}`,
    `Tahap Tiket: ${ticket.currentStage}`,
    `Tanggal Dibuat: ${formatDateId(ticket.createdAt)}`,
    `Batas Waktu: ${formatDateId(ticket.deadline)}`,
    `Tanggal Cetak (Simulasi): ${formatDateId(currentDate)}`,
    `Keputusan Simulasi: ${
      ticket.decision
        ? `${ticket.decision.outcome.toUpperCase()} (${formatDateId(ticket.decision.decidedAt)}) - ${ticket.decision.note}`
        : 'Belum diputuskan'
    }`,
  ];
  infoLines.forEach((line) => {
    const split = doc.splitTextToSize(line, 507);
    doc.text(split, margin, y);
    y += split.length * 16;
  });

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Evaluasi Jalur Pendampingan (A - D)', margin, y);
  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  routeEvaluations.forEach((route) => {
    const line = `Jalur ${route.id} (${route.title}) [${route.statusLabel}]: ${route.reason}`;
    const split = doc.splitTextToSize(line, 507);
    doc.text(split, margin, y);
    y += split.length * 14 + 4;
  });

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Daftar Periksa Berkas (Dipegang Pasien)', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  ticket.checklist.forEach((item) => {
    doc.text(`${item.checked ? '[x]' : '[ ]'} ${item.label}`, margin, y);
    y += 16;
  });

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Riwayat Aktivitas Terbaru', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  ticket.activities.slice(-6).forEach((act) => {
    const split = doc.splitTextToSize(
      `${formatDateId(act.date)} (${act.actor}): ${act.description}`,
      507
    );
    if (y > 760) {
      doc.addPage();
      y = 52;
    }
    doc.text(split, margin, y);
    y += split.length * 13 + 3;
  });

  y = Math.min(790, Math.max(y + 18, 760));
  doc.setTextColor(4, 48, 95);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    'Pengingat: Jangan menunda terapi. JAMIN tidak pernah meminta uang, PIN, atau OTP.',
    margin,
    y
  );

  doc.save(`jamin-tiket-${ticket.id.toLowerCase()}.pdf`);
}
