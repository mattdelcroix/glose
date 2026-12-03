/**
 * services/api.js : client HTTP du frontend
 * ----------------------------------------------------------------------------
 * Toutes les communications avec le backend passent par ce module :
 *  - les composants n'appellent jamais fetch() directement ;
 *  - les erreurs sont normalisées en ApiError (message lisible en français) ;
 *  - le frontend ne parle qu'à notre backend (/api) : c'est le backend, et lui
 *    seul, qui contacte Ollama et ChromaDB. Aucun secret ni configuration du
 *    modèle n'est exposé au navigateur.
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Enveloppe fetch : JSON, gestion des erreurs réseau et HTTP. */
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, options);
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Le backend est-il démarré ?', 0, 'NETWORK_ERROR');
  }

  if (response.status === 204) return null;

  const body = await response.json().catch(() => null);
  // 207 (succès partiel d'un upload) n'est pas une erreur : le détail est dans le corps
  if (!response.ok && response.status !== 207) {
    throw new ApiError(body?.error?.message ?? `Erreur serveur (${response.status})`, response.status, body?.error?.code);
  }
  return body;
}

const json = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

export const api = {
  // ── Documents ────────────────────────────────────────────
  listDocuments: () => request('/documents').then((b) => b.documents),

  /** @param {File[]} files */
  uploadDocuments(files) {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    // Pas de Content-Type manuel : le navigateur ajoute la frontière multipart
    return request('/documents', { method: 'POST', body: form }).then((b) => b.results);
  },

  deleteDocument: (id) => request(`/documents/${id}`, { method: 'DELETE' }),

  // ── Chat ─────────────────────────────────────────────────
  /** @param {{ question: string, conversationId?: string, documentId?: string }} payload */
  ask: (payload) => request('/chat', json('POST', payload)),

  // ── Conversations ────────────────────────────────────────
  listConversations: () => request('/conversations').then((b) => b.conversations),
  getConversation: (id) => request(`/conversations/${id}`).then((b) => b.conversation),
  deleteConversation: (id) => request(`/conversations/${id}`, { method: 'DELETE' }),
};
