/**
 * components/chat/SourceList.jsx : ÉTAPE 10 côté interface : afficher les sources
 * ----------------------------------------------------------------------------
 * Chaque carte montre : numéro de citation [n], nom du fichier, numéro de page,
 * score de pertinence et extrait du passage. Un clic sur une citation dans la
 * réponse met en évidence la carte correspondante (prop `highlighted`).
 */
import { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';

export function SourceList({ sources, idPrefix, highlighted }) {
  const [open, setOpen] = useState(true);
  if (!sources?.length) return null;

  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase hover:text-slate-700"
      >
        <BookOpen className="h-3.5 w-3.5" aria-hidden />
        Sources ({sources.length})
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {sources.map((s) => (
            <li
              key={s.ref}
              id={`${idPrefix}-${s.ref}`}
              className={`rounded-xl border p-3 text-xs transition ${
                highlighted === s.ref ? 'border-indigo-400 bg-indigo-50 ring-2 ring-indigo-200' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-indigo-600 px-1 font-semibold text-white">{s.ref}</span>
                <span className="truncate font-medium text-slate-700" title={s.fileName}>
                  {s.fileName}
                </span>
                <span className="ml-auto shrink-0 rounded-md bg-white px-1.5 py-0.5 font-medium text-slate-600 ring-1 ring-slate-200">
                  p. {s.page}
                </span>
              </div>
              <p className="line-clamp-4 text-slate-600 italic">« {s.excerpt} »</p>
              <p className="mt-1.5 text-[11px] text-slate-400">Pertinence : {Math.round(s.similarity * 100)} %</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
