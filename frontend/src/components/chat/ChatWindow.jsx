/**
 * components/chat/ChatWindow.jsx : zone de conversation
 * ----------------------------------------------------------------------------
 * Liste des messages + indicateur « rédaction en cours… » + défilement automatique
 * vers le bas à chaque nouveau message. Affiche un écran d'accueil avec des
 * exemples quand la conversation est vide.
 */
import { useEffect, useRef } from 'react';
import { Bot, FileQuestion } from 'lucide-react';
import { MessageBubble } from './MessageBubble.jsx';
import { Spinner } from '../common/Spinner.jsx';

const EXAMPLES = ['Résume les points clés de ce document', 'Quelles sont les dates importantes mentionnées ?', 'Quelles obligations sont décrites ?'];

export function ChatWindow({ messages, sending, loading, hasDocuments, onExample }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages, sending]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner label="Chargement de la conversation" className="h-6 w-6" />
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100">
          <FileQuestion className="h-7 w-7 text-indigo-600" aria-hidden />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Interrogez vos documents</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            {hasDocuments
              ? 'Les réponses sont générées uniquement à partir de vos PDF, avec les sources et numéros de page.'
              : "Commencez par importer des PDF dans l'onglet Documents."}
          </p>
        </div>
        {hasDocuments && (
          <div className="flex flex-wrap justify-center gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => onExample(ex)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
              >
                {ex}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-3 py-6 sm:px-6" aria-live="polite">
      {messages.map((m, i) => (
        <MessageBubble key={i} message={m} index={i} />
      ))}
      {sending && (
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100">
            <Bot className="h-4 w-4 text-indigo-700" aria-hidden />
          </div>
          <Spinner label="Recherche et rédaction en cours" className="h-4 w-4" />
          Recherche dans les documents et rédaction de la réponse…
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
