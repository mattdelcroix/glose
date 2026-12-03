/**
 * components/common/Spinner.jsx
 * Indicateur de chargement accessible (role="status" + texte masqué).
 */
import { Loader2 } from 'lucide-react';

export function Spinner({ label = 'Chargement…', className = 'h-5 w-5' }) {
  return (
    <span role="status" className="inline-flex items-center">
      <Loader2 className={`animate-spin text-indigo-600 ${className}`} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}
