/**
 * Tests d'intégration de l'API HTTP (supertest).
 * Les vrais services PDF + découpage + stockage JSON sont utilisés ;
 * seuls ChromaDB et le modèle (Ollama) sont remplacés par des doublures en mémoire.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { extractPdfPages } from '../src/services/pdfService.js';
import { splitPagesIntoChunks } from '../src/services/chunkService.js';
import { createDocumentRegistry } from '../src/services/documentRegistry.js';
import { createConversationStore } from '../src/services/conversationStore.js';
import { createIngestionService } from '../src/services/ingestionService.js';
import { createRagService } from '../src/services/ragService.js';
import { AppError } from '../src/utils/AppError.js';
import { makePdf } from './helpers/makePdf.js';

/** Faux vector store : stocke les chunks en mémoire, « similarité » = mot commun. */
function createFakeVectorStore() {
  let chunks = [];
  return {
    chunks: () => chunks,
    addChunks: async (docs) => {
      chunks.push(...docs);
    },
    deleteDocumentChunks: async (id) => {
      chunks = chunks.filter((c) => c.metadata.documentId !== id);
    },
    searchSimilar: async (query, k) => {
      const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      return chunks
        .map((c) => ({
          content: c.pageContent,
          metadata: c.metadata,
          similarity: words.some((w) => c.pageContent.toLowerCase().includes(w)) ? 0.8 : 0.1,
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, k);
    },
  };
}

let app;
let vectorStore;
let generateAnswer;

beforeEach(async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'glose-api-'));
  vectorStore = createFakeVectorStore();
  generateAnswer = vi.fn(async () => ({ found: true, answer: 'La garantie dure deux ans [1].', citations: [1] }));

  const registry = createDocumentRegistry(dir);
  const conversations = createConversationStore(dir);
  const ingestion = createIngestionService({
    extractPdfPages,
    splitPagesIntoChunks,
    vectorStore,
    registry,
    chunking: { chunkSize: 500, chunkOverlap: 50 },
  });
  const rag = createRagService({ searchSimilar: vectorStore.searchSimilar, generateAnswer, retrieval: { topK: 4, minSimilarity: 0.3 } });
  app = createApp({ ingestion, registry, rag, conversations });
});

async function uploadSample() {
  return request(app)
    .post('/api/documents')
    .attach('files', makePdf(['Introduction du manuel', 'La garantie du produit dure deux ans']), 'manuel.pdf');
}

describe('API /api/documents', () => {
  it('importe un PDF, puis le liste', async () => {
    const res = await uploadSample();
    expect(res.status).toBe(201);
    expect(res.body.results[0]).toMatchObject({ status: 'ok', document: { fileName: 'manuel.pdf', pageCount: 2, chunkCount: 2 } });

    const list = await request(app).get('/api/documents');
    expect(list.body.documents).toHaveLength(1);
  });

  it('renvoie 207 quand un fichier sur deux échoue', async () => {
    const res = await request(app)
      .post('/api/documents')
      .attach('files', makePdf(['Texte valide']), 'ok.pdf')
      .attach('files', Buffer.from('corrompu'), 'ko.pdf');
    expect(res.status).toBe(207);
    expect(res.body.results.map((r) => r.status)).toEqual(['ok', 'error']);
  });

  it('refuse un fichier non PDF', async () => {
    const res = await request(app).post('/api/documents').attach('files', Buffer.from('hello'), 'notes.txt');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NOT_PDF');
  });

  it('renvoie 400 sans fichier', async () => {
    const res = await request(app).post('/api/documents');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NO_FILE');
  });

  it('supprime un document et ses vecteurs', async () => {
    const { body } = await uploadSample();
    const id = body.results[0].document.id;

    expect((await request(app).delete(`/api/documents/${id}`)).status).toBe(200);
    expect(vectorStore.chunks()).toHaveLength(0);
    expect((await request(app).delete(`/api/documents/${id}`)).status).toBe(404);
  });
});

describe('API /api/chat et /api/conversations', () => {
  it('répond avec les sources (fichier + page) et enregistre la conversation', async () => {
    await uploadSample();
    const res = await request(app).post('/api/chat').send({ question: 'Combien de temps dure la garantie ?' });

    expect(res.status).toBe(200);
    expect(res.body.message).toMatchObject({ role: 'assistant', found: true });
    expect(res.body.message.sources[0]).toMatchObject({ fileName: 'manuel.pdf', page: 2 });

    const conv = await request(app).get(`/api/conversations/${res.body.conversationId}`);
    expect(conv.body.conversation.messages.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it("refuse de répondre quand l'information est absente", async () => {
    await uploadSample();
    const res = await request(app).post('/api/chat').send({ question: 'Quel temps fera-t-il demain ?' });
    expect(res.body.message.found).toBe(false);
    expect(generateAnswer).not.toHaveBeenCalled();
  });

  it("transmet l'historique pour les questions de suivi", async () => {
    await uploadSample();
    const first = await request(app).post('/api/chat').send({ question: 'Durée de la garantie ?' });
    await request(app).post('/api/chat').send({ question: 'Et la garantie est-elle prolongeable ?', conversationId: first.body.conversationId });

    const messages = generateAnswer.mock.calls[1][0];
    expect(messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
  });

  it('valide la question', async () => {
    expect((await request(app).post('/api/chat').send({ question: '   ' })).status).toBe(400);
    expect((await request(app).post('/api/chat').send({ question: 'x'.repeat(2001) })).status).toBe(400);
    expect((await request(app).post('/api/chat').send({ question: 'ok garantie', conversationId: 'inconnu' })).status).toBe(404);
  });

  it("propage proprement une erreur métier du LLM", async () => {
    await uploadSample();
    generateAnswer.mockRejectedValueOnce(new AppError('Limite atteinte', 429, 'LLM_RATE_LIMIT'));
    const res = await request(app).post('/api/chat').send({ question: 'garantie ?' });
    expect(res.status).toBe(429);
    expect(res.body.error).toEqual({ message: 'Limite atteinte', code: 'LLM_RATE_LIMIT' });
  });

  it('masque les détails des erreurs inattendues', async () => {
    await uploadSample();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    generateAnswer.mockRejectedValueOnce(new Error('secret interne'));
    const res = await request(app).post('/api/chat').send({ question: 'garantie ?' });
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('liste et supprime les conversations', async () => {
    await uploadSample();
    const { body } = await request(app).post('/api/chat').send({ question: 'garantie ?' });
    expect((await request(app).get('/api/conversations')).body.conversations).toHaveLength(1);
    expect((await request(app).delete(`/api/conversations/${body.conversationId}`)).status).toBe(204);
    expect((await request(app).get('/api/conversations')).body.conversations).toHaveLength(0);
  });
});
