import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Clock, MessageCircleHeart, Sparkles } from 'lucide-react';
import {
  INSIGHT_CATEGORIES,
  INSIGHTS_LIBRARY,
  NUTRITION_INSIGHT_CATEGORIES,
  PREGNANCY_INSIGHT_CATEGORIES,
} from '../data/insightsLibrary';
import { useBackHandler } from '../lib/backHandler';
import { ArticleCoverArt } from './ArticleCoverArt';
import type { InsightArticle, TrackingMode } from '../types';

interface InsightsViewProps {
  trackingMode: TrackingMode;
  selectedArticleId: string | null;
  onSelectArticle: (id: string | null) => void;
  onAskLunaWithPrompt: (prompt: string) => void;
}

export function InsightsView({
  trackingMode,
  selectedArticleId,
  onSelectArticle,
  onAskLunaWithPrompt,
}: InsightsViewProps) {
  const [segment, setSegment] = useState<'forYou' | 'mode' | 'nutrition'>(
    trackingMode === 'pregnancy' ? 'mode' : 'forYou',
  );
  const [segmentDir, setSegmentDir] = useState<'forward' | 'backward' | 'rise'>('rise');

  const segmentOrder: Record<'forYou' | 'mode' | 'nutrition', number> = {
    forYou: 0,
    mode: 1,
    nutrition: 2,
  };

  function handleSelectSegment(next: 'forYou' | 'mode' | 'nutrition') {
    if (next === segment) return;
    setSegmentDir(segmentOrder[next] > segmentOrder[segment] ? 'forward' : 'backward');
    setSegment(next);
  }

  useEffect(() => {
    setSegmentDir('rise');
    setSegment(trackingMode === 'pregnancy' ? 'mode' : 'forYou');
  }, [trackingMode]);

  const [closingArticle, setClosingArticle] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setClosingArticle(false);
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [selectedArticleId]);

  const activeArticle: InsightArticle | undefined = useMemo(
    () => INSIGHTS_LIBRARY.find((a) => a.id === selectedArticleId),
    [selectedArticleId],
  );

  function triggerCloseArticle() {
    if (closingArticle) return;
    setClosingArticle(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setClosingArticle(false);
      onSelectArticle(null);
    }, 185);
  }

  useBackHandler(Boolean(activeArticle), triggerCloseArticle);

  const groupedCategories = useMemo(() => {
    const isPregnancy = trackingMode === 'pregnancy';

    if (segment === 'nutrition') {
      return NUTRITION_INSIGHT_CATEGORIES.map((category) => ({
        category,
        items: INSIGHTS_LIBRARY.filter((a) => a.category === category),
      })).filter((g) => g.items.length > 0);
    }

    if (isPregnancy && segment === 'mode') {
      return PREGNANCY_INSIGHT_CATEGORIES.map((category) => ({
        category,
        items: INSIGHTS_LIBRARY.filter((a) => a.category === category),
      })).filter((g) => g.items.length > 0);
    }

    if (isPregnancy && segment === 'forYou') {
      const combined = [...PREGNANCY_INSIGHT_CATEGORIES.slice(0, 4), 'Everyday Wellness', 'Ob-Gyn Advice'];
      return combined
        .map((category) => ({
          category,
          items: INSIGHTS_LIBRARY.filter((a) => a.category === category),
        }))
        .filter((g) => g.items.length > 0);
    }

    return INSIGHT_CATEGORIES.map((category) => {
      const items = INSIGHTS_LIBRARY.filter(
        (article) =>
          article.category === category &&
          (article.tab === 'both' ||
            (segment === 'forYou' ? article.tab === 'forYou' : article.tab === 'periods')),
      );
      return { category, items };
    }).filter((group) => group.items.length > 0);
  }, [segment, trackingMode]);

  // Full Article Reader Screen
  if (activeArticle) {
    return (
      <article
        key={activeArticle.id}
        className={`max-w-3xl mx-auto space-y-6 pb-8 ${
          closingArticle ? 'fc-page-exit-right' : 'fc-page-forward'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={triggerCloseArticle}
            className="min-h-[44px] px-3 -ml-2 inline-flex items-center gap-2 text-sm font-semibold text-[var(--fc-text)] hover:text-[#8357E8] rounded-xl cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Insights</span>
          </button>
          <span className="text-xs font-medium text-[var(--fc-text-secondary)] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {activeArticle.readMinutes} min read
          </span>
        </div>

        <div className="fc-card rounded-[24px] overflow-hidden">
          <ArticleCoverArt
            style={activeArticle.artStyle}
            palette={activeArticle.palette}
            className="w-full h-52 sm:h-68"
          />
          <div className="p-5 sm:p-7 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8357E8] dark:text-[#C4B5FD]">
                {activeArticle.category}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)] leading-tight">
                {activeArticle.title}
              </h1>
              <p className="text-sm sm:text-base text-[var(--fc-text-secondary)] leading-relaxed pt-1">
                {activeArticle.summary}
              </p>
            </div>

            <div className="space-y-6 pt-4 border-t border-[var(--fc-border)]">
              {activeArticle.sections.map((section) => (
                <section key={section.heading} className="space-y-2.5">
                  <h2 className="font-display text-lg sm:text-xl font-medium text-[var(--fc-text)]">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-sm text-[var(--fc-text-secondary)] leading-relaxed">
                      {p}
                    </p>
                  ))}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {section.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="text-sm text-[var(--fc-text)] leading-relaxed flex items-start gap-2.5"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8357E8] mt-2 shrink-0" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <div className="pt-5 border-t border-[var(--fc-border)] space-y-3">
              <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Personalize this for your journey
                  </div>
                  <p className="text-xs text-[var(--fc-text-secondary)]">
                    Ask Aria how this guidance applies to your current stage and symptoms.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAskLunaWithPrompt(activeArticle.lunaPrompt)}
                  className="fc-btn-primary min-h-[44px] px-5 py-2 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageCircleHeart className="w-4 h-4" />
                  Ask Aria
                </button>
              </div>
              <p className="text-[11px] text-[var(--fc-text-secondary)] leading-relaxed">
                Educational women’s wellness guidance only. Always consult a qualified healthcare professional for personal medical advice or diagnosis.
              </p>
            </div>
          </div>
        </div>
      </article>
    );
  }

  const segmentTabs: Array<{ id: 'forYou' | 'mode' | 'nutrition'; label: string }> = [
    { id: 'forYou', label: 'For You' },
    { id: 'mode', label: trackingMode === 'pregnancy' ? 'Pregnancy' : 'Periods' },
    { id: 'nutrition', label: 'Nutrition' },
  ];
  const activeSegmentIdx = Math.max(0, segmentTabs.findIndex((t) => t.id === segment));

  return (
    <div className="space-y-6 pb-4">
      {/* Segmented Switch: For You | Periods/Pregnancy | Nutrition */}
      <div className="max-w-md mx-auto">
        <div className="p-1 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] shadow-sm">
          <div className="relative grid grid-cols-3">
            {/* GPU-accelerated sliding highlight pill */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/3 rounded-full fc-gradient shadow-sm pointer-events-none will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translate3d(${activeSegmentIdx * 100}%, 0, 0)` }}
            />
            {segmentTabs.map((tab) => {
              const active = segment === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectSegment(tab.id)}
                  aria-pressed={active}
                  className={`relative z-10 min-h-[40px] rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 cursor-pointer select-none ${
                    active
                      ? 'text-white'
                      : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Carousels with directional transition */}
      <div
        key={segment}
        className={`space-y-7 ${
          segmentDir === 'forward'
            ? 'fc-page-forward'
            : segmentDir === 'backward'
              ? 'fc-page-backward'
              : 'fc-page-rise'
        }`}
      >
        {groupedCategories.map(({ category, items }) => (
          <section key={category} className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-base sm:text-lg font-bold text-[var(--fc-text)] tracking-tight">
                {category}
              </h2>
              <span className="text-xs font-medium text-[var(--fc-text-secondary)] tabular-nums">
                {items.length} {items.length === 1 ? 'guide' : 'guides'}
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 snap-x snap-mandatory">
              {items.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: 'auto' });
                    onSelectArticle(article.id);
                  }}
                  className="snap-start shrink-0 w-[170px] sm:w-auto text-left fc-card rounded-[20px] overflow-hidden hover:border-[#8357E8]/50 transition-all flex flex-col cursor-pointer group"
                >
                  <ArticleCoverArt
                    style={article.artStyle}
                    palette={article.palette}
                    className="w-full h-28 sm:h-36"
                  />
                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                    <h3 className="text-[13px] sm:text-sm font-semibold text-[var(--fc-text)] group-hover:text-[#8357E8] dark:group-hover:text-[#C4B5FD] leading-snug line-clamp-3 transition-colors">
                      {article.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--fc-text-secondary)]">
                      <BookOpen className="w-3 h-3 shrink-0" />
                      <span>{article.readMinutes} min read</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
