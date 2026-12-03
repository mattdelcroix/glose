/**
 * hooks/useChat.js : état du chat et de l'historique des conversations
 * ----------------------------------------------------------------------------
 * Gère :
 *  - la liste des conversations (barre latérale),
 *  - la conversation active et ses messages,
 *  - l'envoi d'une question (avec affichage « optimiste » immédiat),
 *  - les erreurs (le message de l'utilisateur est retiré si l'appel échoue,
 *    et sa question est rendue pour qu'il puisse la renvoyer).
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useChat() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [error, setError] = useState(null);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await api.listConversations());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const openConversation = useCallback(async (id) => {
    setLoadingConversation(true);
    setError(null);
    try {
      const conv = await api.getConversation(id);
      setActiveId(conv.id);
      setMessages(conv.messages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingConversation(false);
    }
  }, []);

  const newConversation = useCallback(() => {
    setActiveId(null);
    setMessages([]);
    setError(null);
  }, []);

  const deleteConversation = useCallback(
    async (id) => {
      try {
        await api.deleteConversation(id);
        setConversations((list) => list.filter((c) => c.id !== id));
        if (id === activeId) newConversation();
      } catch (err) {
        setError(err.message);
      }
    },
    [activeId, newConversation],
  );

  /**
   * Pose une question. Renvoie true si l'envoi a réussi (pour vider le champ).
   * @param {string} question
   * @param {string} [documentId]  Limiter la recherche à un document
   */
  const ask = useCallback(
    async (question, documentId) => {
      const userMessage = { role: 'user', content: question, pending: true };
      setMessages((m) => [...m, userMessage]);
      setSending(true);
      setError(null);
      try {
        const res = await api.ask({ question, conversationId: activeId ?? undefined, documentId: documentId || undefined });
        setMessages((m) => [...m.slice(0, -1), { role: 'user', content: question }, res.message]);
        if (!activeId) setActiveId(res.conversationId);
        refreshConversations();
        return true;
      } catch (err) {
        setMessages((m) => m.slice(0, -1)); // retire le message optimiste
        setError(err.message);
        return false;
      } finally {
        setSending(false);
      }
    },
    [activeId, refreshConversations],
  );

  return {
    conversations,
    activeId,
    messages,
    sending,
    loadingConversation,
    error,
    ask,
    openConversation,
    newConversation,
    deleteConversation,
    clearError: () => setError(null),
  };
}
