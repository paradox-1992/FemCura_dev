import { Loader2 } from 'lucide-react';

interface GoogleSignInButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
  variant?: 'surface' | 'glass' | 'compact';
  className?: string;
}

function GoogleLogoSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28a12 12 0 0 0 0 10.76l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  onClick,
  loading = false,
  label = 'Continue with Google',
  variant = 'surface',
  className = '',
}: GoogleSignInButtonProps) {
  const styles =
    variant === 'glass'
      ? 'w-full min-h-[50px] px-5 rounded-full bg-white text-[#2A1745] hover:bg-white/95 shadow-md text-sm font-semibold'
      : variant === 'compact'
        ? 'w-full min-h-[44px] px-4 rounded-full bg-[var(--fc-surface-muted)] hover:bg-[var(--fc-border)]/70 border border-[var(--fc-border)] text-[var(--fc-text)] text-xs font-semibold'
        : 'w-full min-h-[48px] px-5 rounded-full bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-[var(--fc-text)] shadow-xs text-sm font-semibold';

  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer ${styles} ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#8357E8]" />
      ) : (
        <GoogleLogoSvg className="w-[18px] h-[18px] shrink-0" />
      )}
      <span>{loading ? 'Signing in...' : label}</span>
    </button>
  );
}
