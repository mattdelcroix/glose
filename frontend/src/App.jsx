/**
 * App.jsx : composant racine
 * ----------------------------------------------------------------------------
 * - Gère la page affichée (chat ou documents).
 * - Instancie useDocuments UNE fois : la liste est partagée entre la page
 *   Documents et le sélecteur de documents du chat.
 * - Les deux pages restent montées (masquées avec `hidden`) pour conserver
 *   l'état du chat quand on passe d'un onglet à l'autre.
 */
import { useState } from 'react';
import { Header } from './components/layout/Header.jsx';
import { ChatPage } from './pages/ChatPage.jsx';
import { DocumentsPage } from './pages/DocumentsPage.jsx';
import { useDocuments } from './hooks/useDocuments.js';

export default function App() {
  const docs = useDocuments();
  const [page, setPage] = useState('chat');

  return (
    <div className="flex h-full flex-col">
      <Header page={page} onNavigate={setPage} documentCount={docs.documents.length} />
      <main className="min-h-0 flex-1">
        <div className={page === 'chat' ? 'h-full' : 'hidden'}>
          <ChatPage documents={docs.documents} />
        </div>
        <div className={page === 'documents' ? 'h-full' : 'hidden'}>
          <DocumentsPage docs={docs} />
        </div>
      </main>
    </div>
  );
}
