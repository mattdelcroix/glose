/**
 * pages/ChatPage.jsx : page de chat
 * ----------------------------------------------------------------------------
 * Disposition : barre latérale (historique) | zone de conversation + saisie.
 * Responsive : sous 768 px, l'historique devient un tiroir ouvert par un bouton.
 */
import { useState } from 'react';
import { PanelLeft } from 'lucide-react';
import { useChat } from '../hooks/useChat.js';
import { ConversationSidebar } from '../components/chat/ConversationSidebar.jsx';
import { ChatWindow } from '../components/chat/ChatWindow.jsx';
import { ChatInput } from '../components/chat/ChatInput.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';

export function ChatPage({ documents }) {
  const chat = useChat();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeAnd = (fn) => (...args) => {
    setSidebarOpen(false);
    return fn(...args);
  };

  return (
    <div className="flex h-full">
      <ConversationSidebar
        conversations={chat.conversations}
        activeId={chat.activeId}
        onSelect={closeAnd(chat.openConversation)}
        onNew={closeAnd(chat.newConversation)}
        onDelete={chat.deleteConversation}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 md:hidden">
          <button type="button" onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Ouvrir l'historique">
            <PanelLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium">Conversations</span>
        </div>

        <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
          <ChatWindow
            messages={chat.messages}
            sending={chat.sending}
            loading={chat.loadingConversation}
            hasDocuments={documents.length > 0}
            onExample={(q) => chat.ask(q)}
          />
          <div className="space-y-2 p-3 sm:p-4">
            <ErrorBanner message={chat.error} onClose={chat.clearError} />
            <ChatInput onSend={chat.ask} disabled={chat.sending || documents.length === 0} documents={documents} />
            <p className="text-center text-[11px] text-slate-400">
              Les réponses sont générées par un modèle local (Ollama) à partir de vos documents uniquement. Vérifiez les sources citées.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
