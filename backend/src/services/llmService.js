/**
 * services/llmService.js : ÉTAPE 9 : génération de la réponse par Ollama
 * ----------------------------------------------------------------------------
 * Seul fichier qui parle au modèle de langage. Le modèle tourne LOCALEMENT
 * dans Ollama (https://ollama.com) : aucune clé API, aucun coût par requête,
 * et les passages des documents ne quittent pas la machine.
 *
 * On utilise la bibliothèque officielle `ollama`, qui appelle l'API HTTP
 * d'Ollama (par défaut http://127.0.0.1:11434).
 *
 * Fonctionnalités d'Ollama utilisées :
 *  - Sorties structurées (`format: <schéma JSON>`) : Ollama contraint la
 *    génération pour qu'elle respecte ANSWER_SCHEMA, donc
 *    { found, answer, citations }. Le refus « information absente » est un
 *    booléen fiable, pas une phrase à détecter.
 *  - `options.temperature` basse : on veut des réponses factuelles et stables.
 *  - `options.num_ctx` : taille de la fenêtre de contexte. La valeur par défaut
 *    d'Ollama est petite ; il faut assez de place pour le prompt système,
 *    les passages et l'historique, sinon le début du prompt est tronqué.
 */
import { Ollama } from 'ollama';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { SYSTEM_PROMPT, ANSWER_SCHEMA } from './promptBuilder.js';

let client;
function getClient() {
  if (!client) client = new Ollama({ host: config.ollama.host });
  return client;
}

/** Vrai si l'erreur vient d'une connexion impossible (Ollama arrêté, mauvais hôte…). */
function isConnectionError(err) {
  const code = err?.cause?.code ?? err?.code;
  return ['ECONNREFUSED', 'ENOTFOUND', 'EHOSTUNREACH', 'ECONNRESET'].includes(code) || (err instanceof TypeError && /fetch failed/i.test(err.message));
}

/** Convertit les erreurs de la bibliothèque `ollama` en AppError lisibles. */
export function toAppError(err) {
  if (err instanceof AppError) return err;

  if (isConnectionError(err)) {
    return new AppError(
      `Impossible de joindre Ollama (${config.ollama.host}). Lancez l'application Ollama ou la commande \`ollama serve\`.`,
      503,
      'LLM_UNREACHABLE',
    );
  }

  // ResponseError : Ollama a répondu avec un code HTTP d'erreur
  if (err?.name === 'ResponseError') {
    if (err.status_code === 404) {
      return new AppError(
        `Le modèle « ${config.ollama.model} » n'est pas installé dans Ollama. Exécutez : ollama pull ${config.ollama.model}`,
        503,
        'LLM_MODEL_MISSING',
      );
    }
    return new AppError(`Erreur d'Ollama (${err.status_code}) : ${err.message}`, 502, 'LLM_ERROR');
  }

  return err;
}

/**
 * Envoie les messages au modèle local et renvoie la réponse structurée.
 *
 * @param {{ role: 'user'|'assistant', content: string }[]} messages
 * @returns {Promise<{ found: boolean, answer: string, citations: number[] }>}
 */
export async function generateAnswer(messages) {
  let response;
  try {
    response = await getClient().chat({
      model: config.ollama.model,
      // Ollama n'a pas de paramètre « system » séparé : c'est le premier message
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      format: ANSWER_SCHEMA,
      stream: false,
      keep_alive: config.ollama.keepAlive,
      options: {
        temperature: config.ollama.temperature,
        num_ctx: config.ollama.numCtx,
        num_predict: config.ollama.maxTokens,
      },
    });
  } catch (err) {
    throw toAppError(err);
  }

  // done_reason "length" : limite num_predict atteinte, le JSON est incomplet
  if (response.done_reason === 'length') {
    throw new AppError('La réponse générée était trop longue et a été interrompue.', 502, 'LLM_TRUNCATED');
  }

  // Les modèles « qui réfléchissent » placent leur raisonnement dans
  // message.thinking : seul message.content contient le JSON de la réponse.
  try {
    const parsed = JSON.parse(response.message?.content ?? '');
    return {
      found: Boolean(parsed.found),
      answer: String(parsed.answer ?? ''),
      citations: Array.isArray(parsed.citations) ? parsed.citations.filter(Number.isInteger) : [],
    };
  } catch {
    throw new AppError('Réponse du modèle illisible (JSON invalide).', 502, 'LLM_INVALID_JSON');
  }
}

/**
 * Vérifie au démarrage qu'Ollama répond et que le modèle est installé.
 * Ne lève jamais d'erreur : renvoie un message d'avertissement, ou null si tout va bien.
 */
export async function checkOllama() {
  try {
    const { models } = await getClient().list();
    const wanted = config.ollama.model;
    const names = models.flatMap((m) => [m.name, m.model]);
    const installed = names.includes(wanted) || (!wanted.includes(':') && names.includes(`${wanted}:latest`));
    return installed ? null : `Le modèle « ${wanted} » n'est pas installé. Exécutez : ollama pull ${wanted}`;
  } catch (err) {
    return toAppError(err).message;
  }
}
