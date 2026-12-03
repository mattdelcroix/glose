/**
 * components/chat/ConversationSidebar.jsx : historique des conversations
 * ----------------------------------------------------------------------------
 * Liste des conversations passées (les plus récentes en haut), bouton
 * « Nouvelle conversation » et suppression. Sur mobile, elle s'affiche en
 * tiroir par-dessus le chat (prop `open`).
 */
import { MessageSquarePlus, Trash2, X } from 'lucide-react';
import { formatDate } from '../../utils/format.js';

export function ConversationSidebar({ conversations, activeId, onSelect, onNew, onDelete, open, onClose }) {
  return (
    <>
      {/* Fond assombri cliquable (mobile uniquement) */}
      {open && <div className="fixed inset-0 z-20 bg-slate-900/30 md:hidden" onClick={onClose} aria-hidden />}

      <aside
        aria-label="Historique des conversations"
        className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform md:static md:z-auto md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            onClick={onNew}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden />
            Nouvelle conversation
          </button>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100 md:hidden" aria-label="Fermer l'historique">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="px-4 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">Historique</p>
        <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
          {conversations.length === 0 && <li className="px-2 py-4 text-sm text-slate-400">Aucune conversation.</li>}
          {conversations.map((c) => (
            <li key={c.id} className="group relative">
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                aria-current={c.id === activeId ? 'true' : undefined}
                className={`w-full rounded-lg px-3 py-2 pr-9 text-left transition ${
                  c.id === activeId ? 'bg-indigo-50 text-indigo-800' : 'hover:bg-slate-50'
                }`}
              >
                <p className="truncate text-sm font-medium">{c.title}</p>
                <p className="text-xs text-slate-400">{formatDate(c.updatedAt)}</p>
              </button>
              <button
                type="button"
                onClick={() => onDelete(c.id)}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1.5 text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus:opacity-100"
                aria-label={`Supprimer la conversation ${c.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
