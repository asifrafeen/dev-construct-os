import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SITE_NAMES } from '@/sites/site';

export const SIG_NAME = SITE_NAMES.sig;

/** Sig's mark: a single pen stroke on the brand square, drawn inline so it needs no asset. */
export function SigMark({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8', className)} aria-hidden focusable="false">
      <rect width="32" height="32" rx="7" className="fill-primary" />
      <path
        d="M7.5 20.5c2.6 0 3.6-9 6.6-9s1.6 9 4.8 9c2.1 0 2.4-3.2 4.6-3.2 1 0 1.5.6 1.5.6"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mark plus name, as the header and the landing page show it. */
export function SigWordmark({ className }: Readonly<{ className?: string }>) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <SigMark />
      <span className="text-lg font-bold tracking-tight">{SIG_NAME}</span>
    </span>
  );
}

/** The small monospaced caps label Sig puts above headings. */
export function Eyebrow({ children, className }: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <p className={cn('font-mono text-[11px] font-medium uppercase tracking-[0.28em] text-primary', className)}>
      {children}
    </p>
  );
}
