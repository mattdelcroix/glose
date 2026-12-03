/**
 * components/common/ErrorBanner.jsx
 * Bandeau d'erreur réutilisable, avec bouton de fermeture.
 * role="alert" : les lecteurs d'écran annoncent l'erreur immédiatement.
 */
import { AlertTriangle, X } from 'lucide-react';

export function ErrorBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p className="flex-1">{message}</p>
      {onClose && (
        <button type="button" onClick={onClose} className="rounded p-0.5 hover:bg-red-100" aria-label="Fermer le message d'erreur">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
