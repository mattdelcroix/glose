/**
 * services/vectorStoreService.js : ÉTAPES 5 et 7 : ChromaDB
 * ----------------------------------------------------------------------------
 * ChromaDB est une base de données VECTORIELLE : elle stocke pour chaque chunk
 *   - son vecteur d'embedding,
 *   - son texte,
 *   - ses métadonnées (documentId, fileName, page…),
 * et sait retrouver très vite les vecteurs les plus proches d'un vecteur donné
 * (index HNSW = recherche approximative des plus proches voisins).
 *
 * On passe par le wrapper LangChain `Chroma` : il appelle automatiquement le
 * modèle d'embeddings lors de l'ajout (addDocuments) et de la recherche
 * (similaritySearchWithScore).
 *
 * Distance utilisée : cosinus. Chroma renvoie une DISTANCE (0 = identique,
 * 2 = opposé) ; on la convertit en SIMILARITÉ (1 - distance) plus intuitive.
 */
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { config } from '../config/env.js';
import { getEmbeddings } from './embeddingService.js';
import { AppError } from '../utils/AppError.js';

let store;

function getStore() {
  if (!store) {
    store = new Chroma(getEmbeddings(), {
      url: config.chroma.url,
      collectionName: config.chroma.collection,
      // "hnsw:space" fixe la métrique de distance à la création de la collection
      collectionMetadata: { 'hnsw:space': 'cosine' },
    });
  }
  return store;
}

/** Transforme une erreur réseau Chroma en message compréhensible. */
function wrapChromaError(err) {
  if (err instanceof AppError) return err;
  return new AppError(
    `Base vectorielle ChromaDB indisponible (${config.chroma.url}). Lancez-la avec "npm run chroma". Détail : ${err.message}`,
    503,
    'CHROMA_UNAVAILABLE',
  );
}

/**
 * Ajoute des chunks (Documents LangChain) dans la collection.
 * Les ids sont déterministes ("<documentId>:<index>") ce qui facilite le debug.
 */
export async function addChunks(chunks) {
  if (chunks.length === 0) return;
  const ids = chunks.map((c) => `${c.metadata.documentId}:${c.metadata.chunkIndex}`);
  try {
    await getStore().addDocuments(chunks, { ids });
  } catch (err) {
    throw wrapChromaError(err);
  }
}

/**
 * Recherche sémantique : renvoie les k chunks les plus proches de la question.
 *
 * @param {string} query  Question de l'utilisateur
 * @param {number} k      Nombre de résultats
 * @param {object} [filter] Filtre Chroma sur les métadonnées, ex. { documentId: "..." }
 * @returns {Promise<{ content: string, metadata: object, similarity: number }[]>}
 */
export async function searchSimilar(query, k, filter) {
  try {
    const results = await getStore().similaritySearchWithScore(query, k, filter);
    return results.map(([doc, distance]) => ({
      content: doc.pageContent,
      metadata: doc.metadata,
      similarity: Number((1 - distance).toFixed(4)),
    }));
  } catch (err) {
    throw wrapChromaError(err);
  }
}

/** Supprime tous les chunks d'un document (via filtre sur les métadonnées). */
export async function deleteDocumentChunks(documentId) {
  try {
    await getStore().delete({ filter: { documentId } });
  } catch (err) {
    throw wrapChromaError(err);
  }
}
