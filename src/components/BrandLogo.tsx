export function BrandLogo({
  theme = 'light',
  size = 'md',
}: {
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md';
}) {
  const textColor = theme === 'dark' ? 'text-white' : 'text-slate-900';
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        className={`${iconSize} shrink-0`}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="8" fill="#0F172A" />
        <path
          d="M9 24.5L15.2 17.8L19.8 21.2L27 11.5"
          stroke="#60A5FA"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="24.5" r="2.1" fill="#FFFFFF" />
        <circle cx="15.2" cy="17.8" r="2.1" fill="#93C5FD" />
        <circle cx="19.8" cy="21.2" r="2.1" fill="#818CF8" />
        <circle cx="27" cy="11.5" r="2.4" fill="#FFFFFF" />
      </svg>
      <span className={`font-display font-bold tracking-tight ${textSize} ${textColor}`}>
        DataMind AI
      </span>
    </span>
  );
}
