import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Maximize2, Smartphone } from 'lucide-react';
import { applyThemeMode, getStoredThemeMode, resolveIsDark, type ThemeMode } from '../lib/themeMode';

type PreviewPreset = '9:20' | '9:20-compact' | 'full';

const PRESET_CONFIG: Record<
  Exclude<PreviewPreset, 'full'>,
  { width: number; height: number; label: string; sub: string }
> = {
  '9:20': { width: 412, height: 915, label: '9:20', sub: '412×915' },
  '9:20-compact': { width: 360, height: 800, label: '9:20 Small', sub: '360×800' },
};

const STORAGE_PRESET_KEY = 'femcura_preview_preset';

interface DevicePreviewWrapperProps {
  children: ReactNode;
}

export function DevicePreviewWrapper({ children }: DevicePreviewWrapperProps) {
  const isEmbeddedFrame = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.()) return true;
    return new URLSearchParams(window.location.search).get('previewFrame') === '1';
  }, []);

  const [windowSize, setWindowSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [preset, setPreset] = useState<PreviewPreset>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_PRESET_KEY);
      if (saved === '9:20' || saved === '9:20-compact' || saved === 'full') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return '9:20';
  });

  const [isDarkBackdrop, setIsDarkBackdrop] = useState<boolean>(() =>
    resolveIsDark(getStoredThemeMode()),
  );

  useEffect(() => {
    if (isEmbeddedFrame) return;
    const onResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isEmbeddedFrame]);

  useEffect(() => {
    if (isEmbeddedFrame) return;

    const syncTheme = (mode?: ThemeMode) => {
      const resolvedMode = mode ?? getStoredThemeMode();
      setIsDarkBackdrop(applyThemeMode(resolvedMode));
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'femcura_theme_mode') {
        syncTheme();
      }
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data && e.data.type === 'femcura-theme-change') {
        syncTheme(e.data.mode as ThemeMode);
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('message', onMessage);
    };
  }, [isEmbeddedFrame]);

  function selectPreset(next: PreviewPreset) {
    setPreset(next);
    try {
      sessionStorage.setItem(STORAGE_PRESET_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  // Inside the 9:20 iframe OR on an actual mobile viewport, render the app directly.
  if (isEmbeddedFrame || windowSize.width < 640) {
    return <>{children}</>;
  }

  // Full responsive desktop mode with a discreet floating pill to jump back to 9:20
  if (preset === 'full') {
    return (
      <>
        {children}
        <button
          type="button"
          onClick={() => selectPreset('9:20')}
          aria-label="Switch to 9:20 phone preview"
          className="fixed bottom-4 left-4 z-40 hidden sm:inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-full bg-[var(--fc-surface)]/95 backdrop-blur-md border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] shadow-lg hover:border-[#8357E8] transition-colors cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#8357E8]" />
          <span>9:20 View</span>
        </button>
      </>
    );
  }

  const spec = PRESET_CONFIG[preset];
  const bezelPadX = 24;
  const bezelPadY = 24;
  const toolbarAllowance = 72;
  const availW = Math.max(280, windowSize.width - 32);
  const availH = Math.max(360, windowSize.height - toolbarAllowance);
  const scale = Math.min(
    1,
    availW / (spec.width + bezelPadX),
    availH / (spec.height + bezelPadY),
  );

  const iframeSrc = (() => {
    const url = new URL(window.location.href);
    url.searchParams.set('previewFrame', '1');
    return url.toString();
  })();

  const scaledOuterW = Math.round((spec.width + bezelPadX) * scale);
  const scaledOuterH = Math.round((spec.height + bezelPadY) * scale);

  return (
    <div
      className={`min-h-dvh w-full flex flex-col items-center justify-between py-3 px-4 overflow-hidden select-none transition-colors ${
        isDarkBackdrop ? 'bg-[#0F0A1E] text-white' : 'bg-[#EFEAF9] text-[#2A1745]'
      }`}
    >
      {/* Minimal Aspect Ratio Control Bar */}
      <div className="flex items-center gap-1.5 p-1 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] shadow-sm shrink-0">
        {(['9:20', '9:20-compact'] as const).map((id) => {
          const item = PRESET_CONFIG[id];
          const active = preset === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectPreset(id)}
              className={`min-h-[32px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'fc-gradient text-white shadow-xs'
                  : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              <span className={`font-mono text-[10px] ${active ? 'text-white/85' : 'opacity-70'}`}>
                {item.sub}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => selectPreset('full')}
          className="min-h-[32px] px-3 rounded-full text-xs font-semibold text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Full View</span>
        </button>
      </div>

      {/* Centered Scaled 9:20 Phone Shell */}
      <div className="flex-1 flex items-center justify-center w-full min-h-0">
        <div
          style={{
            width: `${scaledOuterW}px`,
            height: `${scaledOuterH}px`,
          }}
          className="relative shrink-0"
        >
          <div
            style={{
              width: `${spec.width + bezelPadX}px`,
              height: `${spec.height + bezelPadY}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="rounded-[48px] bg-[#161224] p-[12px] shadow-[0_24px_64px_rgba(23,16,43,0.45)] ring-1 ring-white/15 relative"
          >
            {/* Subtle top punch-hole indicator */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[18px] left-1/2 -translate-x-1/2 z-20 w-3 h-3 rounded-full bg-[#161224] ring-1 ring-white/10"
            />

            <div
              style={{ width: `${spec.width}px`, height: `${spec.height}px` }}
              className="rounded-[38px] overflow-hidden bg-[var(--fc-bg)] relative"
            >
              <iframe
                key={preset}
                src={iframeSrc}
                title={`FemCura ${spec.label} (${spec.sub}) preview`}
                style={{ width: `${spec.width}px`, height: `${spec.height}px` }}
                className="border-0 block bg-[var(--fc-bg)]"
                allow="microphone; camera; clipboard-write"
              />
            </div>

            {/* Subtle bottom gesture pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[18px] left-1/2 -translate-x-1/2 z-20 w-28 h-1 rounded-full bg-[#8357E8]/35"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
