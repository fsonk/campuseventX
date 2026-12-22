import { useState } from 'react';
import { Download, Printer, X, Copy, Check } from 'lucide-react';
import { CampusEvent, QrPermit, Venue } from '../types/campus';
import { formatDateReadable, formatTime12h } from '../utils/formatting';
import QrCodeImage from './QrCodeImage';

interface PermitModalProps {
  permit: QrPermit;
  event: CampusEvent;
  venue: Venue | undefined;
  onClose: () => void;
  onRevoke?: (permitId: string) => void;
}

export default function PermitModal({
  permit,
  event,
  venue,
  onClose,
  onRevoke,
}: PermitModalProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(permit.token).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `${permit.token}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusText =
    permit.status === 'Checked In'
      ? 'Checked in'
      : permit.status === 'Revoked'
      ? 'Revoked'
      : 'Active entry permit';

  const statusClass =
    permit.status === 'Checked In'
      ? 'text-navy-700'
      : permit.status === 'Revoked'
      ? 'text-red-700'
      : 'text-emerald-800';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="QR Entry Permit"
      onClick={onClose}
    >
      <div
        className="print-permit w-full max-w-md bg-white border border-line rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-navy-900 text-white">
          <div>
            <p className="text-xs text-white/75 tracking-wide">SZABIST CampusEventX</p>
            <h2 className="text-base font-semibold tracking-tight">Entry Permit</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded transition-colors cursor-pointer"
            aria-label="Close permit modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <p className={`text-xs font-medium mb-1 ${statusClass}`}>{statusText}</p>
            <h3 className="text-lg font-semibold text-ink leading-snug">{event.title}</h3>
            <p className="text-xs text-ink-muted mt-1">
              {event.code} · {formatDateReadable(event.date)} · {formatTime12h(event.startTime)}–{formatTime12h(event.endTime)}
            </p>
            <p className="text-xs text-ink-muted mt-0.5">
              {venue ? `${venue.campus} — ${venue.name}` : 'Campus Venue'}
            </p>
          </div>

          <div className="flex flex-col items-center py-5 bg-canvas border border-line rounded">
            <QrCodeImage
              value={permit.token}
              size={172}
              alt={`QR permit code for ${event.title}`}
              className="p-2 border border-line rounded-sm"
              onDataUrl={setQrUrl}
            />
            <div className="flex items-center gap-2 mt-3">
              <span className="font-mono text-xs font-medium text-ink tracking-wide">
                {permit.token}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1 text-ink-muted hover:text-navy-900 cursor-pointer"
                title="Copy token"
                aria-label="Copy permit token"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs border-t border-line pt-4">
            <div>
              <dt className="text-ink-subtle">Attendee</dt>
              <dd className="font-medium text-ink mt-0.5">{permit.holderName}</dd>
            </div>
            <div>
              <dt className="text-ink-subtle">University ID</dt>
              <dd className="font-mono font-medium text-ink mt-0.5">{permit.holderId}</dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Department</dt>
              <dd className="font-medium text-ink mt-0.5">{permit.holderDepartment}</dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Entry Policy</dt>
              <dd className="font-medium text-ink mt-0.5">{event.entryPolicy}</dd>
            </div>
          </dl>

          {permit.checkedInAt && (
            <p className="text-xs text-ink-muted border-t border-line pt-3">
              Scanned at {permit.checkedInGate || 'campus gate'} on{' '}
              {new Date(permit.checkedInAt).toLocaleString('en-GB', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
              .
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save QR PNG
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-line-strong text-ink rounded hover:bg-canvas transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
            {onRevoke && permit.status === 'Valid' && (
              <button
                type="button"
                onClick={() => onRevoke(permit.id)}
                className="px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel permit
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
