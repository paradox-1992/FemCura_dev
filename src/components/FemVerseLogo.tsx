interface FemVerseLogoProps {
  size?: number;
  className?: string;
}

/**
 * FemCura brand emblem: designer's Feather Crescent icon in a rounded squircle.
 */
export function FemVerseLogo({ size = 56, className = '' }: FemVerseLogoProps) {
  return (
    <img
      src="/assets/aistudio/ic_launcher-playstore_8771e0ca.png"
      alt="FemCura logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-[24%] object-cover shadow-md select-none shrink-0 ${className}`}
      draggable={false}
    />
  );
}
