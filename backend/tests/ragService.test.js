import { describe, it, expect, vi } from 'vitest';
import { createRagService, resolveSources } from '../src/services/ragService.js';
import { NOT_FOUND_ANSWER } from '../src/services/promptBuilder.js';

const retrieval = { topK: 4, minSimilarity: 0.3 };

const passage = (content, page, similarity) => ({
  content,
  similarity,
  metadata: { documentId: 'doc-1', fileName: 'rapport.pdf', page },
});

describe('ragService', () => {
  it('refuse sans appeler le modèle si aucun passage ne dépasse le seuil', async () => {
    const generateAnswer = vi.fn();
    const rag = createRagService({
      searchSimilar: async () => [passage('hors sujet', 1, 0.1)],
      generateAnswer,
      retrieval,
    });

    const result = await rag.ask('Quelle est la capitale du Pérou ?');

    expect(result).toEqual({ found: false, answer: NOT_FOUND_ANSWER, sources: [], retrieved: 0 });
    expect(generateAnswer).not.toHaveBeenCalled();
  });

  it('refuse si le modèle indique found=false', async () => {
    const rag = createRagService({
      searchSimilar: async () => [passage('Le budget 2024 est de 2 M€.', 2, 0.6)],
      generateAnswer: async () => ({ found: false, answer: '', citations: [] }),
      retrieval,
    });

    const result = await rag.ask('Qui est le directeur ?');
    expect(result.found).toBe(false);
    expect(result.answer).toBe(NOT_FOUND_ANSWER);
  });

  it('renvoie la réponse et les sources citées (fichier + page)', async () => {
    const searchSimilar = vi.fn(async () => [
      passage('Le budget 2024 est de 2 M€.', 2, 0.72),
      passage('Le budget 2023 était de 1,5 M€.', 5, 0.55),
      passage('Trop éloigné', 9, 0.05),
    ]);
    const generateAnswer = vi.fn(async () => ({ found: true, answer: 'Le budget est de 2 M€ [1].', citations: [1] }));
    const rag = createRagService({ searchSimilar, generateAnswer, retrieval });

    const result = await rag.ask('Quel est le budget ?', { documentId: 'doc-1' });

    expect(searchSimilar).toHaveBeenCalledWith('Quel est le budget ?', 4, { documentId: 'doc-1' });
    // Seuls les 2 passages au-dessus du seuil sont envoyés au modèle
    expect(generateAnswer.mock.calls[0][0].at(-1).content).not.toContain('Trop éloigné');
    expect(result.found).toBe(true);
    expect(result.retrieved).toBe(2);
    expect(result.sources).toEqual([
      { ref: 1, documentId: 'doc-1', fileName: 'rapport.pdf', page: 2, similarity: 0.72, excerpt: 'Le budget 2024 est de 2 M€.' },
    ]);
  });

  it('resolveSources ignore les numéros invalides et les doublons', () => {
    const passages = [passage('a', 1, 0.5), passage('b', 2, 0.5)];
    expect(resolveSources(passages, [2, 2, 0, 7, 1]).map((s) => s.ref)).toEqual([1, 2]);
  });
});
