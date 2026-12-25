export function LendLoopLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="LendLoop"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="8" fill="#0052CC" />
      <circle cx="14.5" cy="18" r="6" stroke="#FFFFFF" strokeWidth="2.8" />
      <circle cx="21.5" cy="18" r="6" stroke="#FFFFFF" strokeWidth="2.8" strokeOpacity="0.55" />
    </svg>
  );
}

export function N8nLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight text-zinc-900">
      <svg
        viewBox="0 0 38 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-4 w-auto shrink-0"
        aria-hidden="true"
      >
        <path
          d="M6.5 10H13.5C15.5 10 16.5 5 19.5 5H22.5M13.5 10C15.5 10 16.5 15 19.5 15H22.5M26.5 5H31.5"
          stroke="#EA4B71"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="4.5" cy="10" r="2.8" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.2" />
        <circle cx="13.5" cy="10" r="2.8" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.2" />
        <circle cx="24.5" cy="5" r="2.8" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.2" />
        <circle cx="24.5" cy="15" r="2.8" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.2" />
        <circle cx="33.5" cy="5" r="2.8" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.2" />
      </svg>
      <span>n8n</span>
    </span>
  );
}

export function NextLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="#18181B" />
        <path d="M8.2 16.5V7.5L17.4 18.8" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M15.8 7.5V13.2" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
      <span>Next.js</span>
    </span>
  );
}

export function ClerkLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="10.5" fill="#6C47FF" />
        <path
          d="M15.8 15.8A5.4 5.4 0 1 1 15.8 8.2"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2" fill="#FFFFFF" />
      </svg>
      <span>Clerk</span>
    </span>
  );
}

export function ConvexLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" fill="#EE342F" />
        <path d="M12 2L21 7L12 12L3 7L12 2Z" fill="#F3B01C" />
        <path d="M12 12L21 7V17L12 22V12Z" fill="#8D2676" />
      </svg>
      <span>Convex</span>
    </span>
  );
}
