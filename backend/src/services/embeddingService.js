/**
 * services/embeddingService.js : ÉTAPE 4 : générer les embeddings
 * ----------------------------------------------------------------------------
 * Un embedding est un vecteur (ici 384 nombres) qui représente le SENS d'un
 * texte. Deux textes au sens proche ont des vecteurs proches, même s'ils
 * n'utilisent pas les mêmes mots, et même s'ils ne sont pas dans la même
 * langue : c'est l'intérêt d'un modèle multilingue.
 *
 * Modèle choisi : paraphrase-multilingual-MiniLM-L12-v2 (50+ langues dont le
 * français), exécuté LOCALEMENT grâce à Transformers.js (ONNX) :
 *  - aucune clé API ni coût par requête,
 *  - les documents ne quittent pas votre machine pour l'indexation,
 *  - le modèle (~470 Mo) est téléchargé une seule fois au premier lancement
 *    (1 à 3 minutes), puis mis en cache dans node_modules/@huggingface/transformers/.cache.
 *
 * La classe HuggingFaceTransformersEmbeddings (LangChain) implémente
 * l'interface `Embeddings` attendue par le vector store Chroma de LangChain.
 * Elle applique un mean pooling + normalisation : la similarité cosinus est
 * donc pertinente.
 */
import { HuggingFaceTransformersEmbeddings } from '@langchain/community/embeddings/huggingface_transformers';
import { config } from '../config/env.js';

let instance;

/**
 * Renvoie l'instance unique (singleton) du modèle d'embeddings.
 * Le chargement du modèle est coûteux : on ne le fait qu'une fois.
 */
export function getEmbeddings() {
  if (!instance) {
    instance = new HuggingFaceTransformersEmbeddings({
      model: config.embeddings.model,
      // Taille de lot : compromis vitesse / mémoire lors de l'indexation
      batchSize: 32,
      // Précision des poids : fp32 = qualité maximale sur CPU
      pretrainedOptions: { dtype: 'fp32' },
    });
  }
  return instance;
}

/**
 * Pré-charge le modèle au démarrage du serveur pour que la première requête
 * utilisateur ne subisse pas le temps de téléchargement / chargement.
 */
export async function warmUpEmbeddings() {
  await getEmbeddings().embedQuery('initialisation');
}
