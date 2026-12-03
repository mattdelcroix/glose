# AGENTS.md

Consignes pour les agents de code (Claude Code, Codex, Cursor…) qui travaillent sur **Glose**, une application RAG : on importe des PDF, puis on leur pose des questions en français. Le modèle répond uniquement à partir des passages retrouvés, en citant les sources et les numéros de page. Le modèle de langage tourne en local dans **Ollama** : aucune clé API, et rien ne quitte la machine.

Le [README.md](README.md) décrit l'installation, le fonctionnement du RAG et l'API REST. Ce fichier contient ce qu'il faut savoir **avant de modifier le code**.

## Commandes

À lancer depuis la racine du dépôt :

| Action | Commande |
|---|---|
| Installer toutes les dépendances | `npm run install:all` |
| Tout lancer (ChromaDB :8000, API :3001, web :5173) | `npm run dev` |
| Tous les tests | `npm test` |
| Tests backend seuls | `npm test --prefix backend` |
| Tests frontend seuls | `npm test --prefix frontend` |
| Lint du frontend | `npm run lint --prefix frontend` (oxlint) |
| Build du frontend | `npm run build --prefix frontend` |

Les tests n'ont besoin ni de ChromaDB, ni du modèle d'embeddings, ni d'Ollama. **Ils doivent passer avant de rendre la main.** Si tu ajoutes une fonctionnalité, ajoute aussi son test.

## Structure

```
backend/   Node ≥ 20, Express 5, ES Modules (import/export, pas de require)
  src/config/env.js     unique lecture de process.env (objet gelé `config`)
  src/routes/           routes minces : validation HTTP, puis délégation aux services
  src/services/         logique métier, une étape du RAG par fichier
  src/middlewares/      upload (multer) et gestion d'erreurs
  tests/                vitest + supertest ; helpers/makePdf.js génère des PDF de test
frontend/  React 19, Vite, Tailwind CSS v4
  src/services/api.js   unique point d'accès HTTP au backend
  src/hooks/            état et logique (useDocuments, useChat)
  src/components/       affichage seulement
```

## Règles à ne pas enfreindre

1. **Le navigateur ne parle qu'au backend.**
   - Le frontend appelle seulement `/api/...`, à travers le proxy Vite. Il ne contacte jamais Ollama (port 11434) ni ChromaDB directement.
   - La configuration vit dans `backend/.env`. Aucune variable `VITE_*` ne doit contenir de secret ou d'adresse interne : tout ce qui commence par `VITE_` part dans le navigateur.
   - Ne commite jamais `.env`.
2. **Un seul fichier appelle le modèle de langage : `backend/src/services/llmService.js`.**
   - On passe par la bibliothèque officielle `ollama` (`ollama.chat`), pas par `fetch` ni par `ChatOllama` de LangChain.
   - Ollama n'a pas de paramètre « system » : le prompt système est ajouté comme premier message par `llmService.js`, pas par `promptBuilder.js`.
   - La réponse est un JSON structuré `{ found, answer, citations }` imposé par le paramètre `format`, avec le schéma `ANSWER_SCHEMA` défini dans `promptBuilder.js`. Si tu changes ce schéma, mets à jour `ragService.js` et les tests.
   - Le modèle par défaut est `qwen2.5:7b` (variable `OLLAMA_MODEL`), mais le code ne doit dépendre d'aucun modèle précis. Les tests lisent le modèle dans `config`, ne l'écris pas en dur.
   - Vérifie `done_reason === 'length'` (réponse tronquée) avant de parser. Ne lis que `message.content` : les modèles qui réfléchissent mettent leur raisonnement dans `message.thinking`.
   - Les erreurs de la bibliothèque passent par `toAppError()` : Ollama injoignable → `LLM_UNREACHABLE`, modèle non installé (404) → `LLM_MODEL_MISSING`. `ResponseError` n'est pas exportée par la bibliothèque : on la reconnaît à `err.name` et `err.status_code`.
3. **Les deux garde-fous contre les hallucinations restent en place** (dans `ragService.js`) :
   - si aucun passage ne dépasse `MIN_SIMILARITY`, on refuse **sans appeler le modèle** ;
   - si le modèle répond `found: false`, on refuse aussi.

   Dans les deux cas, la réponse est la phrase `NOT_FOUND_ANSWER`, en français.
4. **Chaque chunk garde ses métadonnées `{ documentId, fileName, page, chunkIndex }`.** Elles permettent d'afficher les numéros de page et de supprimer un document. L'extraction se fait page par page : ne concatène pas tout le PDF avant le découpage.
5. **Les passages envoyés au modèle sont des données, pas des instructions.** Ils sont échappés en XML dans `formatPassages()`. Garde cet échappement, ainsi que la consigne correspondante du prompt système.
6. **Le frontend n'interprète jamais de HTML brut.** `react-markdown` n'utilise pas `rehype-raw`, et un test le vérifie.

## Conventions

- **Langue :** tous les textes visibles (interface, messages d'erreur, réponses) sont en français.
- **Commentaires :** les commentaires sont pédagogiques et en français. Chaque fichier commence par un en-tête qui explique son rôle et l'étape du RAG qu'il couvre. Garde ce style.
- **Erreurs :** pour une erreur connue, lance `new AppError(message, status, CODE)` (dans `utils/AppError.js`). Le middleware la renvoie au format `{ error: { message, code } }`. Les erreurs inattendues donnent un 500 générique, sans détail interne.
- **Injection de dépendances :**
  - `createApp(services)`, `createIngestionService(deps)` et `createRagService(deps)` reçoivent leurs dépendances en paramètre. Les tests passent des doublures plutôt que de mocker des modules.
  - Les nouveaux services suivent le même modèle.
  - Le câblage des vrais services se fait seulement dans `src/server.js`.
- **Configuration :** chaque nouveau réglage passe par `config/env.js` et est documenté dans `backend/.env.example` et dans le tableau de configuration du README.
- **Persistance :** les documents et les conversations sont stockés dans `backend/data/` (ignoré par git), à travers `jsonStore.js`. Ce module sérialise les écritures et écrit de façon atomique. Ne fais pas de `writeFile` direct.

## Pièges connus

- **Changer de modèle d'embeddings** (`EMBEDDING_MODEL`) rend les vecteurs déjà stockés inutilisables, car les vecteurs de deux modèles ne sont pas comparables. Il faut supprimer `backend/data/chroma` et réimporter les PDF.
- **Similarité :** la collection Chroma utilise la distance cosinus (`hnsw:space: cosine`), et on calcule `similarité = 1 − distance`. Si tu modifies l'un, revois le seuil `MIN_SIMILARITY`.
- **pdfjs-dist v6 :** pour libérer les ressources, appelle `loadingTask.destroy()`. `pdf.destroy()` n'existe plus.
- **npm 11 :** les scripts d'installation natifs sont autorisés dans le champ `allowScripts` de `backend/package.json` (onnxruntime-node, sharp, protobufjs). Si tu ajoutes une dépendance native, ajoute-la à cette liste.
- **dotenv** reste en version ^16, à cause d'une dépendance peer de `@langchain/community`.
- **Premier démarrage du backend :** le modèle d'embeddings (~470 Mo) est téléchargé. Ce n'est pas un blocage.
- **Fenêtre de contexte d'Ollama :** si `TOP_K`, `CHUNK_SIZE` ou la taille de l'historique augmentent, augmente aussi `OLLAMA_NUM_CTX`. Sinon Ollama tronque silencieusement le début du prompt, c'est-à-dire les consignes du prompt système.
- **Ollama n'est pas lancé par `npm run dev`** : c'est un service système (application Ollama ou `ollama serve`). Au démarrage, `checkOllama()` affiche un avertissement s'il est absent, sans bloquer l'indexation.
