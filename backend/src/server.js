/**
 * server.js : point d'entrée : construit les services réels et démarre Express
 * ----------------------------------------------------------------------------
 * C'est le SEUL endroit où l'on « câble » les implémentations concrètes :
 *   pdfService + chunkService + vectorStoreService + registre → ingestion
 *   vectorStoreService + llmService                            → RAG
 */
import { config } from './config/env.js';
import { createApp } from './app.js';
import { extractPdfPages } from './services/pdfService.js';
import { splitPagesIntoChunks } from './services/chunkService.js';
import * as vectorStore from './services/vectorStoreService.js';
import { generateAnswer, checkOllama } from './services/llmService.js';
import { warmUpEmbeddings } from './services/embeddingService.js';
import { createDocumentRegistry } from './services/documentRegistry.js';
import { createConversationStore } from './services/conversationStore.js';
import { createIngestionService } from './services/ingestionService.js';
import { createRagService } from './services/ragService.js';

const registry = createDocumentRegistry(config.dataDir);
const conversations = createConversationStore(config.dataDir);

const ingestion = createIngestionService({
  extractPdfPages,
  splitPagesIntoChunks,
  vectorStore,
  registry,
  chunking: config.chunking,
});

const rag = createRagService({
  searchSimilar: vectorStore.searchSimilar,
  generateAnswer,
  retrieval: config.retrieval,
});

const app = createApp({ ingestion, registry, rag, conversations, corsOrigin: config.corsOrigin });

app.listen(config.port, () => {
  console.log(`✅ Glose backend : http://localhost:${config.port}`);
  console.log(`   ChromaDB : ${config.chroma.url}, Ollama : ${config.ollama.host} (modèle ${config.ollama.model})`);
  // Vérifie Ollama sans bloquer le démarrage : l'indexation fonctionne sans lui
  checkOllama().then((warning) => {
    if (warning) console.warn(`⚠️  ${warning} L'indexation fonctionnera, mais pas les réponses.`);
    else console.log('✅ Ollama prêt');
  });
  console.log(`⏳ Chargement du modèle d'embeddings ${config.embeddings.model}…`);
  warmUpEmbeddings()
    .then(() => console.log('✅ Modèle d\'embeddings prêt'))
    .catch((err) => console.error('❌ Échec du chargement du modèle d\'embeddings :', err.message));
});
