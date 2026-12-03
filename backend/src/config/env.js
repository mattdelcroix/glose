/**
 * config/env.js
 * ----------------------------------------------------------------------------
 * Point d'entrée UNIQUE pour la configuration de l'application.
 *
 * Pourquoi centraliser ?
 *  - Le reste du code n'accède jamais directement à `process.env` : on évite
 *    les fautes de frappe et les valeurs non converties (tout est string dans env).
 *  - Les valeurs par défaut sont documentées en un seul endroit.
 *  - Le frontend n'importe jamais ce fichier : la configuration reste côté serveur.
 */
import 'dotenv/config';
import { fileURLToPath } from 'node:url';

/** Lit une variable numérique avec une valeur par défaut. */
function number(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (Number.isNaN(value)) {
    throw new Error(`La variable d'environnement ${name} doit être un nombre (reçu "${raw}")`);
  }
  return value;
}

export const config = Object.freeze({
  port: number('PORT', 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',

  ollama: {
    // Adresse du serveur Ollama (l'application Ollama l'écoute par défaut)
    host: process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434',
    // Modèle de génération, à installer avec `ollama pull <modèle>`
    model: process.env.OLLAMA_MODEL ?? 'qwen2.5:7b',
    // Basse température = réponses factuelles et reproductibles
    temperature: number('OLLAMA_TEMPERATURE', 0.1),
    // Fenêtre de contexte en tokens (prompt + passages + historique + réponse)
    numCtx: number('OLLAMA_NUM_CTX', 8192),
    // Nombre maximal de tokens générés pour une réponse
    maxTokens: number('OLLAMA_MAX_TOKENS', 2048),
    // Durée pendant laquelle le modèle reste chargé en mémoire après un appel
    keepAlive: process.env.OLLAMA_KEEP_ALIVE ?? '10m',
  },

  chroma: {
    url: process.env.CHROMA_URL ?? 'http://localhost:8000',
    collection: process.env.CHROMA_COLLECTION ?? 'glose',
  },

  embeddings: {
    model: process.env.EMBEDDING_MODEL ?? 'Xenova/paraphrase-multilingual-MiniLM-L12-v2',
  },

  chunking: {
    chunkSize: number('CHUNK_SIZE', 1000),
    chunkOverlap: number('CHUNK_OVERLAP', 200),
  },

  retrieval: {
    topK: number('TOP_K', 6),
    minSimilarity: number('MIN_SIMILARITY', 0.3),
  },

  upload: {
    maxFileSizeMb: number('MAX_FILE_SIZE_MB', 20),
    maxFiles: number('MAX_FILES', 10),
  },

  // Dossier où l'on persiste le registre des documents et les conversations
  dataDir: process.env.DATA_DIR ?? fileURLToPath(new URL('../../data/', import.meta.url)),
});
