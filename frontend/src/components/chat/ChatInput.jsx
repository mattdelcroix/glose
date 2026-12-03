/**
 * components/chat/ChatInput.jsx : ÉTAPE 6 côté interface : poser une question
 * ----------------------------------------------------------------------------
 * - Entrée envoie, Maj+Entrée fait un retour à la ligne ;
 * - un sélecteur permet de limiter la recherche à un seul document ;
 * - le champ n'est vidé que si l'envoi a réussi (sinon la question est conservée).
 */
import { useState } from 'react';
import { SendHorizontal } from 'lucide-react';

const MAX_LENGTH = 2000;

export function ChatInput({ onSend, disabled, documents }) {
  const [text, setText] = useState('');
  const [documentId, setDocumentId] = useState('');

  async function submit(e) {
    e?.preventDefault();
    const question = text.trim();
    if (!question || disabled) return;
    const ok = await onSend(question, documentId);
    if (ok) setText('');
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
      <label htmlFor="question" className="sr-only">
        Votre question
      </label>
      <textarea
        id="question"
        rows={2}
        value={text}
        maxLength={MAX_LENGTH}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) submit(e);
        }}
        placeholder="Posez une question sur vos documents…"
        className="w-full resize-none border-0 bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-slate-400"
      />
      <div className="flex items-center justify-between gap-2 px-1">
        <select
          value={documentId}
          onChange={(e) => setDocumentId(e.target.value)}
          aria-label="Documents à interroger"
          className="max-w-[60%] truncate rounded-lg border-0 bg-slate-100 px-2 py-1 text-xs text-slate-600 outline-none"
        >
          <option value="">Tous les documents</option>
          {documents.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fileName}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <SendHorizontal className="h-4 w-4" aria-hidden />
          Envoyer
        </button>
      </div>
    </form>
  );
}
