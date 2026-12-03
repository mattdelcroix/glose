/**
 * components/layout/Header.jsx
 * Barre supérieure : logo + navigation entre les deux pages (Chat / Documents).
 * La navigation est un simple état dans App (pas besoin de routeur pour 2 vues).
 */
import { FileText, MessageSquare, Sparkles } from 'lucide-react';

const TABS = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'documents', label: 'Documents', icon: FileText },
];

export function Header({ page, onNavigate, documentCount }) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
          <Sparkles className="h-5 w-5" aria-hidden />
        </div>
        <span className="text-lg font-semibold tracking-tight">
          Glose
        </span>
      </div>

      <nav aria-label="Navigation principale" className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={page === id ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              page === id ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{label}</span>
            {id === 'documents' && documentCount > 0 && (
              <span className="rounded-full bg-indigo-100 px-1.5 text-xs text-indigo-700">{documentCount}</span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}
