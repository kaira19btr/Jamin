import React from 'react';
import { Settings2, Users } from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { COMPANION_OPTIONS } from '../data/patientsData';
import { ConfirmDialog } from './ConfirmDialog';
import { getInsuranceStatusLabel } from '../utils/caseRules';

export const DemoSettingsModal: React.FC = () => {
  const {
    demoSettingsOpen,
    setDemoSettingsOpen,
    patients,
    activePatient,
    selectActivePatient,
    role,
    setRole,
    assignedCompanion,
    setAssignedCompanion,
  } = useJamin();

  return (
    <ConfirmDialog
      open={demoSettingsOpen}
      titleId="demo-settings-title"
      title="Pengaturan Demo"
      icon={<Settings2 className="w-6 h-6" aria-hidden="true" />}
      onClose={() => setDemoSettingsOpen(false)}
      footer={
        <button
          type="button"
          onClick={() => setDemoSettingsOpen(false)}
          className="min-h-[48px] px-6 py-2.5 cmd-btn-gold cursor-pointer"
        >
          Selesai
        </button>
      }
    >
      <p className="text-surface-muted leading-relaxed">
        Panel ini khusus untuk keperluan simulasi dan presentasi. Pada aplikasi
        nyata, pasien hanya melihat kasusnya sendiri tanpa daftar pasien lain.
      </p>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="demo-role-select" className="font-semibold text-primary">
          Peran Aktif
        </label>
        <select
          id="demo-role-select"
          value={role}
          onChange={(e) => setRole(e.target.value as 'pasien' | 'pendamping' | 'koordinator')}
          className="min-h-[48px] rounded-md border border-outline bg-surface text-on-surface px-3 font-medium"
        >
          <option value="pasien">Pasien</option>
          <option value="pendamping">Pendamping</option>
          <option value="koordinator">Koordinator</option>
        </select>
      </div>

      {role === 'pendamping' && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="demo-companion-select" className="font-semibold text-primary">
            Pendamping yang Sedang Masuk
          </label>
          <select
            id="demo-companion-select"
            value={assignedCompanion}
            onChange={(e) => setAssignedCompanion(e.target.value)}
            className="min-h-[48px] rounded-md border border-outline bg-surface text-on-surface px-3 font-medium"
          >
            {COMPANION_OPTIONS.map((name) => (
              <option key={name} value={name}>
                {name} ({patients.filter((p) => p.companion === name).length} pasien binaan)
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="demo-patient-select"
          className="font-semibold text-primary flex items-center gap-2"
        >
          <Users className="w-5 h-5" aria-hidden="true" />
          <span>Pilih Kasus Pasien Ilustrasi (Demo)</span>
        </label>
        <select
          id="demo-patient-select"
          value={activePatient.id}
          onChange={(e) => selectActivePatient(e.target.value)}
          className="min-h-[48px] rounded-md border border-outline bg-surface text-on-surface px-3 font-medium"
        >
          {patients.map((pt) => (
            <option key={pt.id} value={pt.id}>
              {pt.caseCode} — {pt.nickname} ({getInsuranceStatusLabel(pt.status)},{' '}
              {pt.group.toUpperCase()}
              {pt.everReactivated ? ', pernah reaktivasi' : ''})
            </option>
          ))}
        </select>
      </div>
    </ConfirmDialog>
  );
};
