/**
 * routes/chat.js : poser une question sur les documents
 * ----------------------------------------------------------------------------
 *   POST /api/chat
 *   corps : { question: string, conversationId?: string, documentId?: string }
 *   réponse : { conversationId, message: { role, content, found, sources } }
 *
 * Si conversationId est absent, une nouvelle conversation est créée.
 * Les deux messages (question + réponse) ne sont enregistrés qu'après une
 * génération réussie : l'historique reste cohérent même en cas d'erreur.
 */
import { Router } from 'express';
import { AppError } from '../utils/AppError.js';

const MAX_QUESTION_LENGTH = 2000;

export function chatRouter({ rag, conversations }) {
  const router = Router();

  router.post('/', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const { conversationId, documentId } = req.body ?? {};

    if (!question) throw new AppError('La question est vide.', 400, 'EMPTY_QUESTION');
    if (question.length > MAX_QUESTION_LENGTH) {
      throw new AppError(`La question est trop longue (maximum ${MAX_QUESTION_LENGTH} caractères).`, 400, 'QUESTION_TOO_LONG');
    }

    // Récupère (ou crée) la conversation et son historique
    let conversation = conversationId ? await conversations.get(conversationId) : null;
    if (conversationId && !conversation) {
      throw new AppError('Conversation introuvable.', 404, 'CONVERSATION_NOT_FOUND');
    }

    const result = await rag.ask(question, {
      history: conversation?.messages ?? [],
      documentId: typeof documentId === 'string' && documentId ? documentId : undefined,
    });

    if (!conversation) conversation = await conversations.create(question);

    const assistantMessage = {
      role: 'assistant',
      content: result.answer,
      found: result.found,
      sources: result.sources,
    };
    await conversations.appendMessages(conversation.id, [{ role: 'user', content: question }, assistantMessage]);

    res.json({ conversationId: conversation.id, title: conversation.title, message: assistantMessage });
  });

  return router;
}
