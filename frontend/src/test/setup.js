/**
 * test/setup.js : exécuté avant chaque fichier de test.
 * Ajoute les matchers DOM (toBeInTheDocument, toBeDisabled…) et nettoie le DOM.
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
