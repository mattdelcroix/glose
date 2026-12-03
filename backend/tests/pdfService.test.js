import { describe, it, expect } from 'vitest';
import { extractPdfPages, cleanText } from '../src/services/pdfService.js';
import { makePdf } from './helpers/makePdf.js';

describe('pdfService', () => {
  it('extrait le texte page par page avec les numéros de page', async () => {
    const pdf = makePdf(['Bonjour page un', 'Contenu de la page deux']);
    const { pageCount, pages } = await extractPdfPages(pdf);

    expect(pageCount).toBe(2);
    expect(pages).toEqual([
      { pageNumber: 1, text: 'Bonjour page un' },
      { pageNumber: 2, text: 'Contenu de la page deux' },
    ]);
  });

  it('ignore les pages vides mais conserve la numérotation réelle', async () => {
    const { pages } = await extractPdfPages(makePdf(['Premiere', '', 'Troisieme']));
    expect(pages.map((p) => p.pageNumber)).toEqual([1, 3]);
  });

  it('rejette un fichier qui n\'est pas un PDF', async () => {
    await expect(extractPdfPages(Buffer.from('pas un pdf'))).rejects.toMatchObject({ status: 400, code: 'PDF_INVALID' });
  });

  it('rejette un PDF sans texte extractible (ex. scanné)', async () => {
    await expect(extractPdfPages(makePdf(['']))).rejects.toMatchObject({ status: 422, code: 'PDF_EMPTY' });
  });

  it('cleanText recolle les mots coupés et normalise les espaces', () => {
    expect(cleanText('infor-\nmation   très    utile\n\n\n\nfin')).toBe('information très utile\n\nfin');
  });
});
