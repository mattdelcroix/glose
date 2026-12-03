/**
 * components/documents/UploadReport.jsx
 * Rapport du dernier import : un statut par fichier (certains peuvent échouer,
 * ex. PDF scanné sans texte, sans bloquer les autres).
 */
import { CheckCircle2, XCircle } from 'lucide-react';

export function UploadReport({ results }) {
  if (!results?.length) return null;
  return (
    <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 text-sm">
      {results.map((r, i) => (
        <li key={`${r.fileName}-${i}`} className="flex items-start gap-2">
          {r.status === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Succès" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-label="Échec" />
          )}
          <span>
            <span className="font-medium">{r.fileName}</span>
            {r.status === 'ok' ? (
              <span className="text-slate-500"> : {r.document.chunkCount} chunks indexés</span>
            ) : (
              <span className="text-red-700"> : {r.error}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
