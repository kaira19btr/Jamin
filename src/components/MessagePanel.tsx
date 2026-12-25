import React, { useState } from 'react';
import { MessageSquare, Send, ShieldAlert } from 'lucide-react';
import { useJamin } from '../context/JaminContext';
import { formatDateShortId } from '../utils/dateUtils';

interface MessagePanelProps {
  patientId: string;
  ticketId?: string;
  title?: string;
}

export const MessagePanel: React.FC<MessagePanelProps> = ({
  patientId,
  ticketId,
  title = 'Pesan Pasien & Pendamping',
}) => {
  const { messages, sendMessage, role } = useJamin();
  const [draft, setDraft] = useState('');

  const thread = messages.filter((m) => m.patientId === patientId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(patientId, draft, ticketId);
    setDraft('');
  };

  return (
    <section className="cmd-card p-6 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-headline-sm text-primary dark:text-white">
              {title}
            </h2>
            <p className="text-surface-muted dark:text-sky-glow">
              Mengirim sebagai: <strong className="capitalize">{role}</strong>
            </p>
          </div>
        </div>
      </header>

      <div className="cmd-subsurface p-3 flex items-center gap-2 text-on-surface-warm dark:text-gold">
        <ShieldAlert className="w-5 h-5 shrink-0 text-secondary-dark dark:text-gold" aria-hidden="true" />
        <span>Jangan kirim NIK, diagnosis, foto berkas, PIN, OTP, atau uang.</span>
      </div>

      <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1">
        {thread.length === 0 ? (
          <p className="cmd-subsurface p-4 text-surface-muted dark:text-slate-300">
            Belum ada pesan. Kirim pesan singkat untuk memulai koordinasi.
          </p>
        ) : (
          thread.map((msg) => {
            const isMine = msg.senderRole === role;
            return (
              <div
                key={msg.id}
                className={`rounded-xl p-3.5 max-w-[88%] flex flex-col gap-1 ${
                  isMine
                    ? 'self-end bg-primary text-white dark:bg-blue border border-sky-glow/30'
                    : 'self-start cmd-subsurface text-on-surface dark:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-semibold text-[16px]">
                    {msg.senderName}{' '}
                    <span className="font-normal opacity-80 capitalize">
                      ({msg.senderRole})
                    </span>
                  </span>
                  <span className="opacity-75 tabular-nums text-[16px]">
                    {formatDateShortId(msg.date)} · {msg.time}
                  </span>
                </div>
                <p className="leading-relaxed">{msg.text}</p>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <label htmlFor={`chat-input-${patientId}`} className="sr-only">
          Tulis pesan
        </label>
        <input
          id={`chat-input-${patientId}`}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Tulis pesan singkat tanpa data pribadi sensitif..."
          className="flex-1 min-h-[48px] px-4 py-2 rounded-md border border-outline dark:border-sky-glow/30 bg-surface dark:bg-deep-space text-on-surface dark:text-white focus:border-primary dark:focus:border-gold focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-[48px] px-5 py-2 cmd-btn-gold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Send className="w-5 h-5" aria-hidden="true" />
          <span>Kirim</span>
        </button>
      </form>
    </section>
  );
};
