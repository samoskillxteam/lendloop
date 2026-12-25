export function LendLoopLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="LendLoop logo"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="11" fill="#0F172A" />
      <path
        d="M12 20C12 15.5817 15.5817 12 20 12H24.5"
        stroke="#38BDF8"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M22.5 9.2L26 12L22.5 14.8"
        stroke="#38BDF8"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 20C28 24.4183 24.4183 28 20 28H15.5"
        stroke="#34D399"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M17.5 25.2L14 28L17.5 30.8"
        stroke="#34D399"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="2.6" fill="#F8FAFC" />
    </svg>
  );
}

export function N8nLogo({ className = "h-5" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold tracking-tight text-slate-900 ${className}`}>
      <svg
        viewBox="0 0 38 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-4 w-auto shrink-0"
        aria-label="n8n logo"
      >
        <path
          d="M6.5 10H13.5C15.5 10 16.5 5 19.5 5H22.5M13.5 10C15.5 10 16.5 15 19.5 15H22.5M26.5 5H31.5"
          stroke="#EA4B71"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="4.5" cy="10" r="3" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.3" />
        <circle cx="13.5" cy="10" r="3" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.3" />
        <circle cx="24.5" cy="5" r="3" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.3" />
        <circle cx="24.5" cy="15" r="3" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.3" />
        <circle cx="33.5" cy="5" r="3" fill="#FFFFFF" stroke="#EA4B71" strokeWidth="2.3" />
      </svg>
      <span className="text-sm font-extrabold text-[#EA4B71]">n8n</span>
    </span>
  );
}

export function NextLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-label="Next.js logo">
        <circle cx="12" cy="12" r="11" fill="#0F172A" />
        <path d="M8.2 16.5V7.5L17.4 18.8" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M15.8 7.5V13.2" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
      <span>Next.js</span>
    </span>
  );
}

export function ClerkLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-label="Clerk logo">
        <circle cx="12" cy="12" r="10.5" fill="#6C47FF" />
        <path
          d="M15.8 15.8A5.4 5.4 0 1 1 15.8 8.2"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.1" fill="#FFFFFF" />
      </svg>
      <span>Clerk</span>
    </span>
  );
}

export function ConvexLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-label="Convex logo">
        <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" fill="#EE342F" />
        <path d="M12 2L21 7L12 12L3 7L12 2Z" fill="#F3B01C" />
        <path d="M12 12L21 7V17L12 22V12Z" fill="#8D2676" />
      </svg>
      <span>Convex</span>
    </span>
  );
}
