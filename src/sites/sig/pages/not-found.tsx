import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Eyebrow } from '../brand';

export function SigNotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <Eyebrow>Error 404</Eyebrow>
      <p className="mt-4 bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-8xl font-black tracking-tighter text-transparent">
        404
      </p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">There&apos;s nothing at this address.</h1>
      <p className="mt-2 text-muted-foreground">The page may have moved, or the link may be wrong.</p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>
    </div>
  );
}
