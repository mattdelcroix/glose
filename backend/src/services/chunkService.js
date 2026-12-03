/**
 * services/chunkService.js : ÉTAPE 3 : découper les documents en chunks
 * ----------------------------------------------------------------------------
 * Pourquoi découper ?
 *  - Un modèle d'embeddings encode mieux un passage court et cohérent qu'un
 *    document entier (au-delà de ~256 tokens, MiniLM tronque le texte).
 *  - On n'envoie au modèle que les passages utiles, pas tout le PDF.
 *
 * RecursiveCharacterTextSplitter (LangChain) essaie de couper d'abord sur les
 * paragraphes, puis les lignes, puis les phrases, puis les mots : les chunks
 * restent lisibles. Le chevauchement (overlap) évite qu'une idée à cheval sur
 * deux chunks soit perdue.
 *
 * On découpe PAGE PAR PAGE pour que chaque chunk garde son numéro de page.
 */
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Document } from '@langchain/core/documents';

/**
 * @param {{ pageNumber: number, text: string }[]} pages  Pages extraites du PDF
 * @param {{ documentId: string, fileName: string }} source  Identité du document
 * @param {{ chunkSize: number, chunkOverlap: number }} options
 * @returns {Promise<Document[]>} Documents LangChain avec métadonnées
 */
export async function splitPagesIntoChunks(pages, source, { chunkSize, chunkOverlap }) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: ['\n\n', '\n', '. ', '? ', '! ', '; ', ', ', ' ', ''],
  });

  const chunks = [];
  for (const page of pages) {
    const pieces = await splitter.splitText(page.text);
    pieces.forEach((pageContent) => {
      chunks.push(
        new Document({
          pageContent,
          // Les métadonnées sont stockées dans ChromaDB à côté du vecteur.
          // Chroma n'accepte que des valeurs simples (string, number, boolean).
          metadata: {
            documentId: source.documentId,
            fileName: source.fileName,
            page: page.pageNumber,
            chunkIndex: chunks.length,
          },
        }),
      );
    });
  }
  return chunks;
}
