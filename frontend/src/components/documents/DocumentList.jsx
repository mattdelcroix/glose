/**
 * components/documents/DocumentList.jsx
 * Liste des documents indexés avec leurs statistiques (pages, chunks, taille)
 * et un bouton de suppression (avec confirmation).
 */
import { FileText, Trash2 } from 'lucide-react';
import { formatBytes, formatDate } from '../../utils/format.js';

export function DocumentList({ documents, onDelete }) {
  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Aucun document pour l'instant. Importez un premier PDF pour commencer.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {documents.map((doc) => (
        <li key={doc.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <FileText className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium" title={doc.fileName}>
              {doc.fileName}
            </p>
            <p className="text-xs text-slate-500">
              {doc.pageCount} page{doc.pageCount > 1 ? 's' : ''} · {doc.chunkCount} chunks · {formatBytes(doc.size)}
              <span className="hidden sm:inline"> · importé le {formatDate(doc.createdAt)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Supprimer « ${doc.fileName} » et ses vecteurs ?`)) onDelete(doc.id);
            }}
            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
            aria-label={`Supprimer ${doc.fileName}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}
