/**
 * services/documentRegistry.js
 * ----------------------------------------------------------------------------
 * Registre des documents importés (nom, taille, nombre de pages / chunks…).
 *
 * ChromaDB stocke les chunks, mais n'est pas fait pour lister « les fichiers »
 * de manière efficace. On garde donc un petit catalogue à côté, utilisé par la
 * page de gestion des documents.
 */
import path from 'node:path';
import { createJsonStore } from './jsonStore.js';

export function createDocumentRegistry(dataDir) {
  const store = createJsonStore(path.join(dataDir, 'documents.json'), { documents: [] });

  return {
    async list() {
      const { documents } = await store.read();
      return documents.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async get(id) {
      const { documents } = await store.read();
      return documents.find((d) => d.id === id) ?? null;
    },

    async add(doc) {
      return store.update((data) => {
        data.documents.push(doc);
        return doc;
      });
    },

    async remove(id) {
      return store.update((data) => {
        const before = data.documents.length;
        data.documents = data.documents.filter((d) => d.id !== id);
        return data.documents.length < before;
      });
    },
  };
}
