/**
 * routes/documents.js : API de gestion des documents
 * ----------------------------------------------------------------------------
 *   GET    /api/documents       liste des documents indexés
 *   POST   /api/documents       import d'un ou plusieurs PDF (champ "files")
 *   DELETE /api/documents/:id   suppression (registre + vecteurs ChromaDB)
 *
 * Les routes restent « minces » : elles valident l'entrée HTTP, appellent un
 * service, et formatent la réponse. Toute la logique est dans les services.
 */
import { Router } from 'express';
import { uploadPdfs } from '../middlewares/upload.js';
import { AppError } from '../utils/AppError.js';

export function documentsRouter({ ingestion, registry }) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json({ documents: await registry.list() });
  });

  router.post('/', uploadPdfs, async (req, res) => {
    if (!req.files || req.files.length === 0) {
      throw new AppError('Aucun fichier reçu. Envoyez au moins un PDF dans le champ "files".', 400, 'NO_FILE');
    }
    const results = await ingestion.ingestMany(req.files);
    const okCount = results.filter((r) => r.status === 'ok').length;
    // 201 si tout est indexé, 207 (Multi-Status) si succès partiel, 422 si tout a échoué
    const status = okCount === results.length ? 201 : okCount > 0 ? 207 : 422;
    res.status(status).json({ results });
  });

  router.delete('/:id', async (req, res) => {
    const document = await ingestion.deleteDocument(req.params.id);
    res.json({ deleted: document });
  });

  return router;
}
