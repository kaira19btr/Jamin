import React from 'react';
import { DataCorrectionTask } from '../types';

interface JagaShield4Props {
  tasks: DataCorrectionTask[];
  onSelectTask: (task: DataCorrectionTask) => void;
}

export const JagaShield4: React.FC<JagaShield4Props> = ({
  tasks,
  onSelectTask,
}) => {
  const confirmedCount = tasks.filter((t) => t.companionConfirmed).length;
  const pct = Math.round((confirmedCount / Math.max(1, tasks.length)) * 100);

  const segmentFill = (task?: DataCorrectionTask) => {
    if (!task) return '#163566';
    if (task.companionConfirmed) return '#38BDF8';
    if (task.patientReported) return '#EDB104';
    return '#142E5C';
  };

  const segmentStroke = (task?: DataCorrectionTask) => {
    if (!task) return '#3B598C';
    if (task.companionConfirmed) return '#BAE6FD';
    if (task.patientReported) return '#FDE68A';
    return '#3B598C';
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="relative w-64 h-72 flex items-center justify-center">
        <div
          className="absolute inset-4 rounded-full blur-2xl transition-opacity duration-500"
          style={{
            background:
              confirmedCount === 4
                ? 'rgba(52,211,153,0.45)'
                : confirmedCount > 0
                  ? 'rgba(56,189,248,0.35)'
                  : 'rgba(237,177,4,0.2)',
          }}
          aria-hidden="true"
        />

        <svg
          viewBox="0 0 240 270"
          className="w-60 h-68 relative z-10 drop-shadow-xl"
          role="img"
          aria-label={`Perisai JAMIN JAGA: ${confirmedCount} dari 4 segmen terkonfirmasi`}
        >
          {/* Quadrant 1: Top-Left */}
          <path
            d="M116 20 C76 26 36 42 36 72 L36 130 L116 130 Z"
            fill={segmentFill(tasks[0])}
            stroke={segmentStroke(tasks[0])}
            strokeWidth="4"
            className="cursor-pointer transition-all duration-300 hover:brightness-110"
            onClick={() => tasks[0] && onSelectTask(tasks[0])}
          />
          <text
            x="78"
            y="88"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="24"
            fontWeight="700"
            className="pointer-events-none"
          >
            1
          </text>

          {/* Quadrant 2: Top-Right */}
          <path
            d="M124 20 L124 130 L204 130 L204 72 C204 42 164 26 124 20 Z"
            fill={segmentFill(tasks[1])}
            stroke={segmentStroke(tasks[1])}
            strokeWidth="4"
            className="cursor-pointer transition-all duration-300 hover:brightness-110"
            onClick={() => tasks[1] && onSelectTask(tasks[1])}
          />
          <text
            x="162"
            y="88"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="24"
            fontWeight="700"
            className="pointer-events-none"
          >
            2
          </text>

          {/* Quadrant 3: Bottom-Left */}
          <path
            d="M36 138 C36 184 68 224 116 250 L116 138 Z"
            fill={segmentFill(tasks[2])}
            stroke={segmentStroke(tasks[2])}
            strokeWidth="4"
            className="cursor-pointer transition-all duration-300 hover:brightness-110"
            onClick={() => tasks[2] && onSelectTask(tasks[2])}
          />
          <text
            x="82"
            y="186"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="24"
            fontWeight="700"
            className="pointer-events-none"
          >
            3
          </text>

          {/* Quadrant 4: Bottom-Right */}
          <path
            d="M124 138 L124 250 C172 224 204 184 204 138 Z"
            fill={segmentFill(tasks[3])}
            stroke={segmentStroke(tasks[3])}
            strokeWidth="4"
            className="cursor-pointer transition-all duration-300 hover:brightness-110"
            onClick={() => tasks[3] && onSelectTask(tasks[3])}
          />
          <text
            x="158"
            y="186"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="24"
            fontWeight="700"
            className="pointer-events-none"
          >
            4
          </text>
        </svg>
      </div>

      <div className="text-center">
        <p className="font-headline text-headline-md text-primary dark:text-white tabular-nums">
          {confirmedCount} / 4 Segmen Menyala ({pct}%)
        </p>
        <p className="text-surface-muted dark:text-slate-200">
          Biru = dikonfirmasi pendamping · Emas = dilaporkan pasien
        </p>
      </div>
    </div>
  );
};
