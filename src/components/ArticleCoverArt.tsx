import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import type { InsightArticle } from '../types';

interface ArticleCoverArtProps {
  style: InsightArticle['artStyle'];
  palette: InsightArticle['palette'];
  className?: string;
}

const ART_STYLE_IMAGE_MAP: Record<InsightArticle['artStyle'], { src: string; position?: string }> = {
  lotus: { src: FEMCURA_MEDIA.mindfulnessCalm, position: 'object-center' },
  waves: { src: FEMCURA_MEDIA.sleepCalm, position: 'object-center' },
  botanical: { src: FEMCURA_MEDIA.nutritionBowl, position: 'object-center' },
  orbit: { src: FEMCURA_MEDIA.welcomeHero, position: 'object-top' },
  harmony: { src: FEMCURA_MEDIA.periodCare, position: 'object-center' },
  crest: { src: FEMCURA_MEDIA.pregnancyHero, position: 'object-top' },
  bloom: { src: FEMCURA_MEDIA.berryBreakfast, position: 'object-center' },
  pulse: { src: FEMCURA_MEDIA.ariaPortrait, position: 'object-center' },
};

export function ArticleCoverArt({ style, palette, className = '' }: ArticleCoverArtProps) {
  const media = ART_STYLE_IMAGE_MAP[style] ?? ART_STYLE_IMAGE_MAP.lotus;

  return (
    <div
      className={`relative overflow-hidden bg-[var(--fc-surface-muted)] ${className}`}
      style={{
        background: `linear-gradient(135deg, ${palette.bgFrom} 0%, ${palette.bgTo} 100%)`,
      }}
      aria-hidden="true"
    >
      <img
        src={media.src}
        alt=""
        loading="lazy"
        className={`w-full h-full object-cover ${media.position ?? 'object-center'} transition-transform duration-500`}
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#17102B]/35 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
