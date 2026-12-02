'use client';
/**
 * FINEXPERT LOGOTIPI
 *
 * Belgida — robot avatarining soddalashtirilgan shakli: yumaloq kumush bosh,
 * qoramtir ekran va to‘q sariq ko‘zlar. Shu tufayli logotip AI CFO avatari
 * bilan bir xil oilaga mansub ko‘rinadi (brend birligi).
 */
export function LogoMark({ size = 34 }: { size?: number }) {
  const id = `fx${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <defs>
        <linearGradient id={`${id}-acc`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff9a3c" />
          <stop offset="1" stopColor="#e2620f" />
        </linearGradient>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset="1" stopColor="#d6d9e0" stopOpacity=".85" />
        </linearGradient>
      </defs>
      {/* fon */}
      <rect x="1" y="1" width="38" height="38" rx="11" fill="#111214" />
      <rect x="1" y="1" width="38" height="38" rx="11" fill="none" stroke={`url(#${id}-acc)`} strokeOpacity=".55" />
      {/* quloqchin yoylari */}
      <path d="M9 19a11 11 0 0 1 22 0" fill="none" stroke={`url(#${id}-acc)`} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="9" cy="21.5" r="3.1" fill={`url(#${id}-acc)`} />
      <circle cx="31" cy="21.5" r="3.1" fill={`url(#${id}-acc)`} />
      {/* bosh va ekran */}
      <ellipse cx="20" cy="21" rx="9.6" ry="9" fill={`url(#${id}-shell)`} />
      <ellipse cx="20" cy="21.4" rx="7.6" ry="6.6" fill="#0b0c0e" />
      {/* ko‘zlar */}
      <rect x="16.2" y="19.2" width="2.4" height="4.2" rx="1.2" fill={`url(#${id}-acc)`} />
      <rect x="21.4" y="19.2" width="2.4" height="4.2" rx="1.2" fill={`url(#${id}-acc)`} />
      {/* og‘iz */}
      <path d="M18.4 25.4h3.2" stroke={`url(#${id}-acc)`} strokeWidth="1.2" strokeLinecap="round" opacity=".85" />
    </svg>
  );
}

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed && (
        <div className="leading-none">
          <div className="text-[15px] font-bold tracking-[0.04em] text-t1">
            FINEX<span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">PERT</span>
          </div>
          <div className="mt-1 text-[10px] font-medium tracking-[0.01em] text-t3">Smart Finance. Intelligent Business.</div>
        </div>
      )}
    </div>
  );
}
