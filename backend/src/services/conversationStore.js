/**
 * services/conversationStore.js
 * ----------------------------------------------------------------------------
 * Historique des conversations : chaque conversation contient une liste de
 * messages { role: "user" | "assistant", content, sources?, found?, createdAt }.
 *
 * L'historique sert à deux choses :
 *  1. l'afficher dans la barre latérale du frontend,
 *  2. donner au modèle les derniers échanges pour comprendre les questions de
 *     suivi (« Et pour le deuxième point ? »).
 */
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createJsonStore } from './jsonStore.js';

/** Titre automatique : la première question, tronquée. */
function makeTitle(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 60 ? `${clean.slice(0, 57)}…` : clean;
}

export function createConversationStore(dataDir) {
  const store = createJsonStore(path.join(dataDir, 'conversations.json'), { conversations: [] });

  return {
    /** Liste légère (sans les messages) pour la barre latérale. */
    async list() {
      const { conversations } = await store.read();
      return conversations
        .map(({ messages, ...meta }) => ({ ...meta, messageCount: messages.length }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async get(id) {
      const { conversations } = await store.read();
      return conversations.find((c) => c.id === id) ?? null;
    },

    async create(firstQuestion) {
      const now = new Date().toISOString();
      const conversation = {
        id: randomUUID(),
        title: makeTitle(firstQuestion),
        createdAt: now,
        updatedAt: now,
        messages: [],
      };
      return store.update((data) => {
        data.conversations.push(conversation);
        return conversation;
      });
    },

    /** Ajoute un ou plusieurs messages à une conversation existante. */
    async appendMessages(id, messages) {
      return store.update((data) => {
        const conv = data.conversations.find((c) => c.id === id);
        if (!conv) return null;
        const now = new Date().toISOString();
        conv.messages.push(...messages.map((m) => ({ ...m, createdAt: now })));
        conv.updatedAt = now;
        return conv;
      });
    },

    async remove(id) {
      return store.update((data) => {
        const before = data.conversations.length;
        data.conversations = data.conversations.filter((c) => c.id !== id);
        return data.conversations.length < before;
      });
    },
  };
}
