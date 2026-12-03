/**
 * services/jsonStore.js
 * ----------------------------------------------------------------------------
 * Persistance minimaliste dans un fichier JSON (registre des documents,
 * historique des conversations).
 *
 * Choix pédagogique : pas de base SQL à installer. Pour un usage multi-
 * utilisateurs en production, on remplacerait ce module par SQLite/PostgreSQL
 * SANS toucher au reste du code, car l'interface (read/update) reste la même.
 *
 * Les écritures passent par une file (promise chain) pour éviter que deux
 * requêtes simultanées n'écrasent mutuellement leurs modifications, et par
 * un fichier temporaire + rename pour ne jamais laisser un JSON à moitié écrit.
 */
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';

export function createJsonStore(filePath, defaultValue) {
  let queue = Promise.resolve();

  async function read() {
    try {
      return JSON.parse(await readFile(filePath, 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return structuredClone(defaultValue);
      throw err;
    }
  }

  async function write(data) {
    await mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    await writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
    await rename(tmp, filePath);
  }

  /**
   * Applique une modification de façon atomique.
   * @param {(data: any) => any} mutator  Reçoit les données, renvoie un résultat
   */
  function update(mutator) {
    const run = queue.then(async () => {
      const data = await read();
      const result = await mutator(data);
      await write(data);
      return result;
    });
    // La file continue même si une mise à jour échoue
    queue = run.catch(() => {});
    return run;
  }

  return { read, update };
}
