/**
 * middlewares/errorHandler.js
 * ----------------------------------------------------------------------------
 * Dernier middleware de la chaîne Express : toute erreur levée dans une route
 * (y compris dans une fonction async, Express 5 les capture) arrive ici.
 *
 * Format de réponse uniforme : { error: { message, code } }
 * Le frontend n'a donc qu'un seul format d'erreur à gérer.
 */
import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: `Fichier trop volumineux (maximum ${config.upload.maxFileSizeMb} Mo).`,
  LIMIT_FILE_COUNT: `Trop de fichiers (maximum ${config.upload.maxFiles} par envoi).`,
  LIMIT_UNEXPECTED_FILE: 'Champ de fichier inattendu (utilisez le champ "files").',
};

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { message: `Route introuvable : ${req.method} ${req.originalUrl}`, code: 'ROUTE_NOT_FOUND' } });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { message: err.message, code: err.code } });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: { message: MULTER_MESSAGES[err.code] ?? err.message, code: err.code } });
  }
  // JSON mal formé dans le corps de la requête
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Corps de requête JSON invalide.', code: 'INVALID_JSON' } });
  }

  // Erreur inattendue : on la journalise côté serveur, mais on ne divulgue
  // aucun détail interne (stack, chemins, clés…) au client.
  console.error('[erreur inattendue]', err);
  return res.status(500).json({ error: { message: 'Erreur interne du serveur.', code: 'INTERNAL_ERROR' } });
}
