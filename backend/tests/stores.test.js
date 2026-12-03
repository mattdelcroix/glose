import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createConversationStore } from '../src/services/conversationStore.js';
import { createDocumentRegistry } from '../src/services/documentRegistry.js';

let dir;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'glose-test-'));
});

describe('conversationStore', () => {
  it('crée une conversation, ajoute des messages et la liste', async () => {
    const store = createConversationStore(dir);
    const conv = await store.create('Quelle est la durée du contrat de location ?');
    await store.appendMessages(conv.id, [
      { role: 'user', content: 'Quelle est la durée ?' },
      { role: 'assistant', content: '3 ans [1].', found: true, sources: [] },
    ]);

    const list = await store.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: conv.id, messageCount: 2 });
    expect(list[0].messages).toBeUndefined();
    expect((await store.get(conv.id)).messages[1].content).toBe('3 ans [1].');
  });

  it('tronque les titres longs', async () => {
    const conv = await createConversationStore(dir).create('x'.repeat(100));
    expect(conv.title.length).toBeLessThanOrEqual(60);
  });

  it('supporte des écritures concurrentes sans perte', async () => {
    const store = createConversationStore(dir);
    await Promise.all(Array.from({ length: 10 }, (_, i) => store.create(`Question ${i}`)));
    expect(await store.list()).toHaveLength(10);
  });
});

describe('documentRegistry', () => {
  it('ajoute, liste et supprime des documents', async () => {
    const registry = createDocumentRegistry(dir);
    await registry.add({ id: 'a', fileName: 'a.pdf', createdAt: '2026-01-01T00:00:00Z' });
    await registry.add({ id: 'b', fileName: 'b.pdf', createdAt: '2026-02-01T00:00:00Z' });

    expect((await registry.list()).map((d) => d.id)).toEqual(['b', 'a']); // plus récent d'abord
    expect(await registry.remove('a')).toBe(true);
    expect(await registry.remove('a')).toBe(false);
    expect(await registry.get('b')).toMatchObject({ fileName: 'b.pdf' });
  });
});
