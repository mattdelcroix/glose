import { describe, it, expect } from 'vitest';
import { formatBytes, linkCitations } from '../utils/format.js';

describe('format', () => {
  it('formatBytes', () => {
    expect(formatBytes(0)).toBe('0 o');
    expect(formatBytes(512)).toBe('512 o');
    expect(formatBytes(1536)).toBe('1,5 Ko');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 Mo');
  });

  it('linkCitations transforme [n] en liens sans toucher aux liens Markdown', () => {
    expect(linkCitations('Durée de 3 ans [1][2].')).toBe('Durée de 3 ans [1](#source-1)[2](#source-2).');
    expect(linkCitations('voir [3](https://x.fr)')).toBe('voir [3](https://x.fr)');
  });
});
