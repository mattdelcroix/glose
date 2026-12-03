/**
 * services/ingestionService.js : orchestration de l'INDEXATION (étapes 1 à 5)
 * ----------------------------------------------------------------------------
 *   PDF (buffer) ─► extraction par page ─► chunks ─► embeddings ─► ChromaDB
 *                                                              └─► registre
 *
 * Les dépendances (extracteur, vector store, registre) sont injectées : en
 * test, on peut les remplacer par des fausses implémentations rapides.
 */
import { randomUUID } from 'node:crypto';
import { AppError } from '../utils/AppError.js';

export function createIngestionService({ extractPdfPages, splitPagesIntoChunks, vectorStore, registry, chunking }) {
  /**
   * Indexe un fichier PDF.
   * @param {{ originalname: string, buffer: Buffer, size: number }} file  Fichier multer
   */
  async function ingestPdf(file) {
    const documentId = randomUUID();

    // Étape 2 : texte page par page
    const { pageCount, pages } = await extractPdfPages(file.buffer);

    // Étape 3 : découpage en chunks avec métadonnées (fichier + page)
    const chunks = await splitPagesIntoChunks(
      pages,
      { documentId, fileName: file.originalname },
      chunking,
    );

    // Étapes 4 et 5 : embeddings + stockage (faits ensemble par LangChain/Chroma)
    await vectorStore.addChunks(chunks);

    // Catalogue pour la page « Documents »
    return registry.add({
      id: documentId,
      fileName: file.originalname,
      size: file.size,
      pageCount,
      chunkCount: chunks.length,
      createdAt: new Date().toISOString(),
    });
  }

  /**
   * Indexe plusieurs fichiers. Un fichier en échec n'empêche pas les autres
   * d'être traités : on renvoie un rapport par fichier.
   */
  async function ingestMany(files) {
    const results = [];
    // Séquentiel volontairement : le modèle d'embeddings local utilise déjà
    // tous les cœurs CPU, paralléliser n'apporterait rien.
    for (const file of files) {
      try {
        results.push({ fileName: file.originalname, status: 'ok', document: await ingestPdf(file) });
      } catch (err) {
        const message = err instanceof AppError ? err.message : `Erreur inattendue : ${err.message}`;
        if (!(err instanceof AppError)) console.error('[ingestion]', err);
        results.push({ fileName: file.originalname, status: 'error', error: message });
      }
    }
    return results;
  }

  async function deleteDocument(id) {
    const doc = await registry.get(id);
    if (!doc) throw new AppError('Document introuvable', 404, 'DOCUMENT_NOT_FOUND');
    await vectorStore.deleteDocumentChunks(id);
    await registry.remove(id);
    return doc;
  }

  return { ingestPdf, ingestMany, deleteDocument };
}
