/**
 * services/ragService.js : le CŒUR du RAG (étapes 6 à 11)
 * ----------------------------------------------------------------------------
 *   question
 *     │
 *     ├─ 7. recherche sémantique dans ChromaDB (top K)
 *     ├─    filtre par seuil de similarité
 *     │      └─ aucun passage pertinent ? ─► 11. refus immédiat (pas d'appel au modèle)
 *     ├─ 8. construction du prompt (passages numérotés + historique)
 *     ├─ 9. génération par le modèle local (Ollama) (JSON { found, answer, citations })
 *     │      └─ found = false ? ─► 11. refus
 *     └─ 10. résolution des citations [n] → { fichier, page, extrait }
 *
 * Dépendances injectées → testable sans ChromaDB ni Ollama.
 */
import { buildMessages, NOT_FOUND_ANSWER } from './promptBuilder.js';

/**
 * Ne garde que les sources réellement citées, dédoublonnées, dans l'ordre
 * des numéros de passage. Chaque source conserve son numéro [n] pour que le
 * frontend puisse relier la citation dans le texte à la carte « source ».
 */
export function resolveSources(passages, citations) {
  const unique = [...new Set(citations)].filter((n) => n >= 1 && n <= passages.length).sort((a, b) => a - b);
  return unique.map((n) => {
    const p = passages[n - 1];
    return {
      ref: n,
      documentId: p.metadata.documentId,
      fileName: p.metadata.fileName,
      page: p.metadata.page,
      similarity: p.similarity,
      excerpt: p.content.length > 400 ? `${p.content.slice(0, 400)}…` : p.content,
    };
  });
}

export function createRagService({ searchSimilar, generateAnswer, retrieval }) {
  /**
   * @param {string} question
   * @param {{ history?: Array, documentId?: string }} [options]
   * @returns {Promise<{ found: boolean, answer: string, sources: Array, retrieved: number }>}
   */
  async function ask(question, { history = [], documentId } = {}) {
    // 6-7. Recherche sémantique (optionnellement limitée à un document)
    const filter = documentId ? { documentId } : undefined;
    const candidates = await searchSimilar(question, retrieval.topK, filter);

    // Les passages trop éloignés du sens de la question sont écartés
    const passages = candidates.filter((c) => c.similarity >= retrieval.minSimilarity);

    // 11. Garde-fou n°1 : rien de pertinent → on refuse sans solliciter le modèle
    if (passages.length === 0) {
      return { found: false, answer: NOT_FOUND_ANSWER, sources: [], retrieved: 0 };
    }

    // 8-9. Prompt + génération
    const result = await generateAnswer(buildMessages(question, passages, history));

    // 11. Garde-fou n°2 : le modèle juge que les passages ne répondent pas
    if (!result.found || result.answer.trim() === '') {
      return { found: false, answer: NOT_FOUND_ANSWER, sources: [], retrieved: passages.length };
    }

    // 10. Sources affichables (fichier + page)
    return {
      found: true,
      answer: result.answer,
      sources: resolveSources(passages, result.citations),
      retrieved: passages.length,
    };
  }

  return { ask };
}
