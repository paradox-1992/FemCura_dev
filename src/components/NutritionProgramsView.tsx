import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, Check, Quote, Search, Sparkles, X } from 'lucide-react';
import { NUTRITION_PROGRAMS } from '../data/nutritionPrograms';
import { useBackHandler } from '../lib/backHandler';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import { useSmoothClose } from '../lib/useSmoothClose';
import type { NutritionProgram } from '../types';

interface NutritionProgramsViewProps {
  initialProgramId: string | null;
  activeProgramId: string | null;
  onStartProgram: (program: NutritionProgram) => void;
  onStopProgram?: () => void;
  onClose: () => void;
}

export function ProgramArtwork({
  program,
  className = 'w-full h-28',
}: {
  program: NutritionProgram;
  className?: string;
}) {
  const imageSrc =
    program.artKind === 'berries' || program.artKind === 'citrus'
      ? FEMCURA_MEDIA.berryBreakfast
      : program.artKind === 'herbs'
        ? FEMCURA_MEDIA.periodCare
        : FEMCURA_MEDIA.nutritionBowl;

  return (
    <div className={`relative overflow-hidden flex items-end p-3 bg-[#241A40] ${className}`}>
      <img src={imageSrc} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: `linear-gradient(155deg, ${program.palette.from}88 0%, rgba(23,16,43,0.72) 100%)`,
        }}
      />
      <span className="relative z-10 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs text-white border border-white/15">
        {program.durationLabel}
      </span>
    </div>
  );
}

export function NutritionProgramsView({
  initialProgramId,
  activeProgramId,
  onStartProgram,
  onStopProgram,
  onClose,
}: NutritionProgramsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialProgramId);
  const [searchQuery, setSearchQuery] = useState('');

  const { isClosing, triggerClose } = useSmoothClose(onClose, 190);

  const selectedProgram = useMemo(
    () => NUTRITION_PROGRAMS.find((p) => p.id === selectedId) ?? null,
    [selectedId],
  );

  const handleDetailBack = useCallback(() => {
    if (initialProgramId && selectedId === initialProgramId) {
      triggerClose();
    } else {
      setSelectedId(null);
    }
  }, [initialProgramId, selectedId, triggerClose]);

  useBackHandler(true, () => {
    if (selectedProgram) {
      handleDetailBack();
    } else {
      triggerClose();
    }
  });

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NUTRITION_PROGRAMS;
    return NUTRITION_PROGRAMS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.focusTag.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  // PROGRAM DETAIL SCREEN
  if (selectedProgram) {
    const isFollowing = activeProgramId === selectedProgram.id;
    return (
      <div
        className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
          isClosing ? 'fc-page-exit-right pointer-events-none' : 'fc-page-forward'
        }`}
      >
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleDetailBack}
            aria-label="Back to nutrition plans"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-base sm:text-lg font-medium text-[var(--fc-text)] truncate">
            {selectedProgram.shortTitle}
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 max-w-lg w-full mx-auto space-y-5 pb-28">
          <div className="fc-card rounded-[24px] overflow-hidden">
            <ProgramArtwork program={selectedProgram} className="w-full h-44" />
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E9E6A] dark:text-[#2BB3A3]">
                  {selectedProgram.focusTag}
                </span>
                {isFollowing && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E9E6A] dark:text-[#2BB3A3] bg-[#2BB3A3]/14 border border-[#2BB3A3]/40 px-2.5 py-1 rounded-full">
                    <Check className="w-3 h-3 stroke-[3]" />
                    Following
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl font-medium text-[var(--fc-text)] leading-tight">
                {selectedProgram.title}
              </h2>
              <p className="text-sm text-[var(--fc-text-secondary)] leading-relaxed">
                {selectedProgram.description}
              </p>
            </div>
          </div>

          <section className="fc-card rounded-[22px] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--fc-text)] inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8357E8]" />
              What you get:
            </h3>
            <ul className="space-y-2.5">
              {selectedProgram.whatYouGet.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-[var(--fc-text)] leading-snug"
                >
                  <span className="w-5 h-5 rounded-full bg-[#2BB3A3]/15 text-[#1E9E6A] dark:text-[#2BB3A3] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="fc-card fc-gradient-soft rounded-[22px] p-5 space-y-2">
            <Quote className="w-5 h-5 text-[#8357E8]" />
            <p className="font-display text-lg text-[var(--fc-text)] leading-snug italic">
              “{selectedProgram.quote}”
            </p>
          </section>

          <section className="fc-card rounded-[22px] p-5 space-y-4">
            <h3 className="text-sm font-bold text-[var(--fc-text)]">Dos and don’ts</h3>
            <div className="space-y-2.5">
              {selectedProgram.dos.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[var(--fc-text)] leading-snug"
                >
                  <span className="w-5 h-5 rounded-full bg-[#2BB3A3]/15 text-[#1E9E6A] dark:text-[#2BB3A3] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[var(--fc-border)] space-y-2.5">
              {selectedProgram.donts.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[var(--fc-text-secondary)] leading-snug"
                >
                  <span className="w-5 h-5 rounded-full bg-[#E63946]/14 text-[#E63946] flex items-center justify-center shrink-0 mt-0.5">
                    <X className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="p-4 pb-[calc(20px+var(--fc-safe-bottom))] bg-[var(--fc-surface)] border-t border-[var(--fc-border)] max-w-lg w-full mx-auto">
          {isFollowing ? (
            <div className="flex items-center gap-2.5">
              <div className="flex-1 min-h-[48px] rounded-full bg-[#2BB3A3]/14 border border-[#2BB3A3]/40 text-[#1E9E6A] dark:text-[#2BB3A3] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 px-3">
                <Check className="w-4 h-4 stroke-[3]" />
                Following Plan
              </div>
              {onStopProgram && (
                <button
                  type="button"
                  onClick={() => onStopProgram()}
                  className="min-h-[48px] px-4 rounded-full bg-[#E63946]/12 hover:bg-[#E63946]/18 text-[#E63946] text-xs font-semibold cursor-pointer shrink-0"
                >
                  Leave Plan
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onStartProgram(selectedProgram)}
              className="w-full min-h-[50px] fc-btn-primary text-sm font-semibold transition-all cursor-pointer"
            >
              Start Plan
            </button>
          )}
        </div>
      </div>
    );
  }

  // SEARCHABLE NUTRITION PLANS DIRECTORY
  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-right pointer-events-none' : 'fc-page-forward'
      }`}
    >
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
        <button
          type="button"
          onClick={triggerClose}
          aria-label="Back to nutrition"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">Nutrition Plans</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-[calc(32px+var(--fc-safe-bottom))] max-w-lg w-full mx-auto space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--fc-text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search PCOS, Sugar Reset, Iron, Bloating..."
            className="w-full min-h-[46px] pl-10 pr-10 rounded-2xl bg-[var(--fc-surface)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredPrograms.map((program) => {
            const following = activeProgramId === program.id;
            return (
              <button
                key={program.id}
                type="button"
                onClick={() => setSelectedId(program.id)}
                className="text-left fc-card rounded-[20px] overflow-hidden hover:border-[#8357E8]/55 transition-colors flex flex-col cursor-pointer"
              >
                <div className="relative">
                  <ProgramArtwork program={program} className="w-full h-28" />
                  {following && (
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#2BB3A3] text-white text-[10px] font-bold inline-flex items-center gap-1 shadow-sm">
                      <Check className="w-3 h-3 stroke-[3]" />
                      Following
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div className="text-[11px] font-bold text-[#1E9E6A] dark:text-[#2BB3A3]">
                    {program.focusTag}
                  </div>
                  <h3 className="text-sm font-bold text-[var(--fc-text)] leading-snug">
                    {program.title}
                  </h3>
                  <p className="text-xs text-[var(--fc-text-secondary)] line-clamp-2 leading-relaxed">
                    {program.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {filteredPrograms.length === 0 && (
          <div className="py-10 text-center text-sm text-[var(--fc-text-secondary)]">
            No nutrition plans matched “{searchQuery}”.
          </div>
        )}
      </div>
    </div>
  );
}
