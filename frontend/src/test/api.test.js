import { describe, it, expect, vi } from 'vitest';
import { api, ApiError } from '../services/api.js';

const mockFetch = (status, body) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }));

describe('services/api', () => {
  it('envoie la question en JSON sur /api/chat', async () => {
    const spy = mockFetch(200, { conversationId: 'c1', message: { content: 'ok' } });
    await api.ask({ question: 'Bonjour ?' });

    const [url, options] = spy.mock.calls[0];
    expect(url).toBe('/api/chat');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ question: 'Bonjour ?' });
  });

  it("transforme une réponse d'erreur en ApiError avec le message du serveur", async () => {
    mockFetch(429, { error: { message: 'Limite atteinte', code: 'LLM_RATE_LIMIT' } });
    const err = await api.ask({ question: 'x' }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ message: 'Limite atteinte', status: 429, code: 'LLM_RATE_LIMIT' });
  });

  it('signale clairement un backend injoignable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api.listDocuments()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it("considère un 207 (import partiel) comme un succès", async () => {
    mockFetch(207, { results: [{ status: 'ok' }, { status: 'error' }] });
    const results = await api.uploadDocuments([new File(['%PDF'], 'a.pdf', { type: 'application/pdf' })]);
    expect(results).toHaveLength(2);
  });

  it("ne contacte que le backend, jamais Ollama directement", async () => {
    const spy = mockFetch(200, { documents: [] });
    await api.listDocuments();
    const [url, options] = spy.mock.calls[0];
    expect(url).toMatch(/^\/api\//);
    expect(url).not.toMatch(/11434|ollama/i);
    expect(JSON.stringify(options ?? {})).not.toMatch(/authorization|api-key/i);
  });
});
