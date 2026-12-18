import { useState } from 'react';
import { ArrowLeft, Calendar, FileText, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useBackHandler } from '../lib/backHandler';
import { formatReadableDate, isValidIsoDate } from '../lib/cycleMath';
import { useSmoothClose } from '../lib/useSmoothClose';
import type { MedicalReportRecord } from '../types';

interface MyReportsViewProps {
  reports: MedicalReportRecord[];
  defaultDate: string;
  onAddReport: (report: MedicalReportRecord) => void;
  onUpdateReport?: (report: MedicalReportRecord) => void;
  onDeleteReport: (id: string) => void;
  onClose: () => void;
}

const REPORT_CATEGORIES: MedicalReportRecord['category'][] = [
  'Ultrasound',
  'Blood Panel',
  'Ob-Gyn Visit',
  'Hormone Lab',
  'Other',
];

export function MyReportsView({
  reports,
  defaultDate,
  onAddReport,
  onUpdateReport,
  onDeleteReport,
  onClose,
}: MyReportsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MedicalReportRecord['category']>('Ultrasound');
  const [date, setDate] = useState(defaultDate);
  const [notes, setNotes] = useState('');
  const [pendingDeleteReport, setPendingDeleteReport] = useState<MedicalReportRecord | null>(null);
  const { isClosing, triggerClose } = useSmoothClose(onClose, 195);

  useBackHandler(true, () => {
    if (pendingDeleteReport) {
      setPendingDeleteReport(null);
      return;
    }
    if (showForm) {
      setShowForm(false);
      return;
    }
    triggerClose();
  });

  function openNewForm() {
    setEditingId(null);
    setTitle('');
    setCategory('Ultrasound');
    setDate(defaultDate);
    setNotes('');
    setShowForm(true);
  }

  function openEditForm(rep: MedicalReportRecord) {
    setEditingId(rep.id);
    setTitle(rep.title);
    setCategory(rep.category);
    setDate(isValidIsoDate(rep.date) ? rep.date : defaultDate);
    setNotes(rep.notes);
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const safeDate = isValidIsoDate(date) ? date : defaultDate;
    const payload: MedicalReportRecord = {
      id: editingId ?? `report_${Date.now()}`,
      title: trimmed.slice(0, 100),
      category,
      date: safeDate,
      notes: notes.trim().slice(0, 400),
    };
    if (editingId && onUpdateReport) {
      onUpdateReport(payload);
    } else {
      onAddReport(payload);
    }
    setEditingId(null);
    setTitle('');
    setNotes('');
    setShowForm(false);
  }

  return (
    <div
      className={`fixed inset-0 z-[55] bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-down' : 'fc-page-rise'
      }`}
    >
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center justify-between shrink-0 bg-[var(--fc-surface)]">
        <button
          type="button"
          onClick={triggerClose}
          aria-label="Back"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">My Reports</h1>
        <button
          type="button"
          onClick={openNewForm}
          className="fc-btn-primary min-h-[38px] px-3.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 pb-[calc(32px+var(--fc-safe-bottom))] max-w-xl w-full mx-auto space-y-4">
        <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
          Keep your ultrasounds, iron & hormone lab panels, and Ob-Gyn visit notes organized in one private place.
        </p>

        {reports.length === 0 ? (
          <div className="fc-card rounded-[24px] p-7 text-center space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#8357E8]/12 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[var(--fc-text)]">No reports saved yet</h2>
              <p className="text-xs text-[var(--fc-text-secondary)] max-w-xs mx-auto leading-relaxed">
                Add blood panel results, scan notes, or questions for your next appointment.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewForm}
              className="fc-btn-primary min-h-[44px] px-5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Report
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {reports.map((rep) => (
              <li
                key={rep.id}
                className="fc-card rounded-[20px] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                      {rep.category}
                    </span>
                    <span className="text-[var(--fc-text-secondary)]">·</span>
                    <span className="text-[var(--fc-text-secondary)] inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatReadableDate(rep.date)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--fc-text)]">{rep.title}</h3>
                  {rep.notes && (
                    <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed whitespace-pre-wrap">
                      {rep.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {onUpdateReport && (
                    <button
                      type="button"
                      onClick={() => openEditForm(rep)}
                      aria-label={`Edit ${rep.title}`}
                      className="w-9 h-9 rounded-xl text-[var(--fc-text-secondary)] hover:text-[#8357E8] hover:bg-[#8357E8]/10 flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPendingDeleteReport(rep)}
                    aria-label={`Delete ${rep.title}`}
                    className="w-9 h-9 rounded-xl text-[var(--fc-text-secondary)] hover:text-[#E63946] hover:bg-[#E63946]/10 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showForm && (
        <div
          onClick={() => setShowForm(false)}
          className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] fc-card p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:p-6 space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-medium text-[var(--fc-text)]">
                {editingId ? 'Edit Medical Report' : 'Add Medical Report'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="report-title"
                  className="block text-xs font-semibold text-[var(--fc-text)]"
                >
                  Report Title
                </label>
                <input
                  id="report-title"
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Week 12 Ultrasound or Ferritin & Iron Panel"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="report-cat"
                    className="block text-xs font-semibold text-[var(--fc-text)]"
                  >
                    Category
                  </label>
                  <select
                    id="report-cat"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as MedicalReportRecord['category'])
                    }
                    className="w-full min-h-[46px] px-3 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] focus:outline-none focus:border-[#8357E8]"
                  >
                    {REPORT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="report-date"
                    className="block text-xs font-semibold text-[var(--fc-text)]"
                  >
                    Date
                  </label>
                  <input
                    id="report-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] focus:outline-none focus:border-[#8357E8]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="report-notes"
                  className="block text-xs font-semibold text-[var(--fc-text)]"
                >
                  Key Values / Doctor Notes
                </label>
                <textarea
                  id="report-notes"
                  rows={3}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record hemoglobin, heart rate, due date adjustment, or follow-up items..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="fc-btn-primary w-full min-h-[48px] text-sm font-semibold cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Report'}
            </button>
          </form>
        </div>
      )}

      {pendingDeleteReport && (
        <div
          onClick={() => setPendingDeleteReport(null)}
          className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-[28px] sm:rounded-[28px] fc-card p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:p-6 space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-medium text-[var(--fc-text)]">
                Delete report?
              </h2>
              <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
                Are you sure you want to permanently remove{' '}
                <strong className="text-[var(--fc-text)]">{pendingDeleteReport.title}</strong>?
                This cannot be undone.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteReport(null)}
                className="min-h-[44px] rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteReport(pendingDeleteReport.id);
                  setPendingDeleteReport(null);
                }}
                className="min-h-[44px] rounded-full bg-[#E63946] hover:bg-[#cf2f3b] text-white text-xs font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
