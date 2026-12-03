/**
 * Tests de llmService avec une bibliothèque `ollama` simulée : aucun appel réseau,
 * Ollama n'a pas besoin d'être installé.
 * On vérifie la requête envoyée, l'interprétation de la réponse et la
 * traduction des erreurs (Ollama arrêté, modèle absent…).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const chat = vi.fn();
const list = vi.fn();

vi.mock('ollama', () => ({
  Ollama: class {
    chat = chat;
    list = list;
  },
}));

const { generateAnswer, toAppError, checkOllama } = await import('../src/services/llmService.js');
const { SYSTEM_PROMPT, ANSWER_SCHEMA } = await import('../src/services/promptBuilder.js');
// Les attentes suivent la configuration réelle : les tests passent quel que soit OLLAMA_MODEL
const { config } = await import('../src/config/env.js');
const MODEL = config.ollama.model;

const reply = (json, done_reason = 'stop') => ({
  done: true,
  done_reason,
  message: { role: 'assistant', content: typeof json === 'string' ? json : JSON.stringify(json) },
});

/** Reproduit l'erreur de la bibliothèque quand Ollama répond avec un code HTTP d'erreur. */
function responseError(message, status_code) {
  return Object.assign(new Error(message), { name: 'ResponseError', status_code });
}

/** Reproduit l'erreur de fetch quand rien n'écoute sur le port d'Ollama. */
const connectionRefused = () => new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } });

beforeEach(() => {
  chat.mockReset();
  list.mockReset();
});

describe('llmService.generateAnswer', () => {
  it('envoie le prompt système, le schéma JSON et les options, puis parse la réponse', async () => {
    chat.mockResolvedValue(reply({ found: true, answer: 'Réponse [1]', citations: [1] }));

    const result = await generateAnswer([{ role: 'user', content: 'Q' }]);

    expect(result).toEqual({ found: true, answer: 'Réponse [1]', citations: [1] });
    const params = chat.mock.calls[0][0];
    expect(params.model).toBe(MODEL);
    expect(params.messages[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(params.messages[1]).toEqual({ role: 'user', content: 'Q' });
    expect(params.format).toEqual(ANSWER_SCHEMA);
    expect(params.stream).toBe(false);
    expect(params.options).toMatchObject({ temperature: config.ollama.temperature, num_ctx: config.ollama.numCtx });
  });

  it('ignore le raisonnement des modèles qui réfléchissent et ne lit que content', async () => {
    chat.mockResolvedValue({
      done_reason: 'stop',
      message: { role: 'assistant', thinking: 'Je cherche…', content: '{"found":false,"answer":"","citations":[]}' },
    });
    await expect(generateAnswer([])).resolves.toEqual({ found: false, answer: '', citations: [] });
  });

  it('ne garde que les numéros de citation entiers', async () => {
    chat.mockResolvedValue(reply({ found: true, answer: 'x', citations: [1, 'deux', 2.5, 3] }));
    expect((await generateAnswer([])).citations).toEqual([1, 3]);
  });

  it('signale une réponse tronquée', async () => {
    chat.mockResolvedValue(reply('{"found": true, "answ', 'length'));
    await expect(generateAnswer([])).rejects.toMatchObject({ code: 'LLM_TRUNCATED' });
  });

  it('signale un JSON invalide', async () => {
    chat.mockResolvedValue(reply('pas du json'));
    await expect(generateAnswer([])).rejects.toMatchObject({ code: 'LLM_INVALID_JSON' });
  });

  it('signale clairement un Ollama arrêté', async () => {
    chat.mockRejectedValue(connectionRefused());
    await expect(generateAnswer([])).rejects.toMatchObject({ code: 'LLM_UNREACHABLE', status: 503 });
  });
});

describe('llmService.toAppError', () => {
  it.each([
    [connectionRefused(), 503, 'LLM_UNREACHABLE'],
    [responseError('model not found', 404), 503, 'LLM_MODEL_MISSING'],
    [responseError('internal error', 500), 502, 'LLM_ERROR'],
  ])('convertit %s', (err, status, code) => {
    expect(toAppError(err)).toMatchObject({ status, code });
  });

  it("indique la commande à lancer quand le modèle n'est pas installé", () => {
    expect(toAppError(responseError('not found', 404)).message).toContain(`ollama pull ${MODEL}`);
  });

  it('laisse passer les erreurs inconnues', () => {
    const err = new Error('autre');
    expect(toAppError(err)).toBe(err);
  });
});

describe('llmService.checkOllama', () => {
  it('ne signale rien si le modèle est installé', async () => {
    list.mockResolvedValue({ models: [{ name: MODEL, model: MODEL }] });
    await expect(checkOllama()).resolves.toBeNull();
  });

  it('signale un modèle manquant', async () => {
    list.mockResolvedValue({ models: [{ name: 'autre-modele:1b', model: 'autre-modele:1b' }] });
    await expect(checkOllama()).resolves.toContain(`ollama pull ${MODEL}`);
  });

  it('signale un Ollama injoignable sans lever d’erreur', async () => {
    list.mockRejectedValue(connectionRefused());
    await expect(checkOllama()).resolves.toContain('Impossible de joindre Ollama');
  });
});
