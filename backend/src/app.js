/**
 * app.js : assemblage de l'application Express
 * ----------------------------------------------------------------------------
 * `createApp(services)` reçoit les services déjà construits (injection de
 * dépendances). Avantages :
 *  - server.js branche les vraies implémentations (ChromaDB, Ollama…) ;
 *  - les tests branchent des doublures et testent l'API HTTP en isolation,
 *    sans réseau ni clé API.
 */
import express from 'express';
import cors from 'cors';
import { documentsRouter } from './routes/documents.js';
import { chatRouter } from './routes/chat.js';
import { conversationsRouter } from './routes/conversations.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';

/**
 * @param {{ ingestion, registry, rag, conversations, corsOrigin?: string }} services
 */
export function createApp({ ingestion, registry, rag, conversations, corsOrigin }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: corsOrigin ?? true }));
  app.use(express.json({ limit: '100kb' }));

  // Sonde de santé (utile pour vérifier que le backend tourne)
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api/documents', documentsRouter({ ingestion, registry }));
  app.use('/api/chat', chatRouter({ rag, conversations }));
  app.use('/api/conversations', conversationsRouter({ conversations }));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
