import { describe, it, expect } from 'vitest';
import { splitPagesIntoChunks } from '../src/services/chunkService.js';

const source = { documentId: 'doc-1', fileName: 'guide.pdf' };

describe('chunkService', () => {
  it('produit des chunks qui respectent la taille maximale', async () => {
    const longText = Array.from({ length: 60 }, (_, i) => `Phrase numéro ${i} du document.`).join(' ');
    const chunks = await splitPagesIntoChunks([{ pageNumber: 1, text: longText }], source, { chunkSize: 200, chunkOverlap: 40 });

    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => expect(c.pageContent.length).toBeLessThanOrEqual(200));
  });

  it('conserve le fichier et le numéro de page dans les métadonnées', async () => {
    const chunks = await splitPagesIntoChunks(
      [
        { pageNumber: 3, text: 'Texte de la page trois.' },
        { pageNumber: 7, text: 'Texte de la page sept.' },
      ],
      source,
      { chunkSize: 500, chunkOverlap: 50 },
    );

    expect(chunks.map((c) => c.metadata)).toEqual([
      { documentId: 'doc-1', fileName: 'guide.pdf', page: 3, chunkIndex: 0 },
      { documentId: 'doc-1', fileName: 'guide.pdf', page: 7, chunkIndex: 1 },
    ]);
  });
});
