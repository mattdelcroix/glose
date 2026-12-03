/**
 * routes/conversations.js : historique des conversations
 * ----------------------------------------------------------------------------
 *   GET    /api/conversations       liste (titre, dates, nombre de messages)
 *   GET    /api/conversations/:id   conversation complète avec ses messages
 *   DELETE /api/conversations/:id   suppression
 */
import { Router } from 'express';
import { AppError } from '../utils/AppError.js';

export function conversationsRouter({ conversations }) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json({ conversations: await conversations.list() });
  });

  router.get('/:id', async (req, res) => {
    const conversation = await conversations.get(req.params.id);
    if (!conversation) throw new AppError('Conversation introuvable.', 404, 'CONVERSATION_NOT_FOUND');
    res.json({ conversation });
  });

  router.delete('/:id', async (req, res) => {
    const removed = await conversations.remove(req.params.id);
    if (!removed) throw new AppError('Conversation introuvable.', 404, 'CONVERSATION_NOT_FOUND');
    res.status(204).end();
  });

  return router;
}
