import { describe, it, expect } from 'vitest';
import { buildMessages, formatPassages, SYSTEM_PROMPT } from '../src/services/promptBuilder.js';

const passages = [
  { content: 'Le délai de préavis est de 3 mois.', metadata: { fileName: 'contrat.pdf', page: 4 } },
  { content: 'Clause <spéciale> & annexes', metadata: { fileName: 'annexe.pdf', page: 1 } },
];

describe('promptBuilder', () => {
  it('numérote les passages et indique fichier et page', () => {
    const xml = formatPassages(passages);
    expect(xml).toContain('<passage id="1" document="contrat.pdf" page="4">');
    expect(xml).toContain('<passage id="2" document="annexe.pdf" page="1">');
  });

  it('échappe les caractères XML du contenu', () => {
    expect(formatPassages(passages)).toContain('Clause &lt;spéciale&gt; &amp; annexes');
  });

  it('place les passages avant la question dans le dernier message utilisateur', () => {
    const messages = buildMessages('Quel est le préavis ?', passages);
    const last = messages.at(-1);
    expect(last.role).toBe('user');
    expect(last.content.indexOf('<passages>')).toBeLessThan(last.content.indexOf('Question : Quel est le préavis ?'));
  });

  it("rejoue au plus les 6 derniers messages de l'historique", () => {
    const history = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}`, sources: [] }));
    const messages = buildMessages('Suite ?', passages, history);
    expect(messages).toHaveLength(7);
    expect(messages[0]).toEqual({ role: 'user', content: 'm4' }); // les sources ne sont pas renvoyées
  });

  it('le prompt système impose le français et le refus', () => {
    expect(SYSTEM_PROMPT).toMatch(/français/);
    expect(SYSTEM_PROMPT).toMatch(/"found" à false/);
  });
});
