# Glose

Application web **RAG** (Retrieval-Augmented Generation) : importez vos PDF puis posez-leur des questions en français. Les réponses sont rédigées par un **modèle de langage local (Ollama)** à partir de vos documents **uniquement**, avec les sources et les numéros de page. Si l'information n'est pas dans les documents, l'application le dit au lieu d'inventer.

| Couche | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, react-markdown |
| Backend | Node.js (≥ 20), Express 5, ES Modules |
| IA | Ollama (bibliothèque `ollama`, modèle par défaut `qwen2.5:7b`), LangChain.js |
| Embeddings | `paraphrase-multilingual-MiniLM-L12-v2` exécuté localement (Transformers.js) |
| Base vectorielle | ChromaDB |
| Tests | Vitest, Supertest, Testing Library |

---

## 1. Installation

### Prérequis
- **Node.js 20 ou plus récent** (`node -v`)
- **Ollama** : <https://ollama.com/download> (application macOS/Windows, ou `curl -fsSL https://ollama.com/install.sh | sh` sous Linux)
- Environ **8 Go de RAM libre** pour le modèle par défaut (`qwen2.5:7b`, ~4,7 Go sur disque)
- Aucune clé API, aucun Docker : ChromaDB est lancé par le paquet npm `chromadb`, et tout tourne en local.

### Étapes

```bash
cd glose

# 1. Installer toutes les dépendances (racine + backend + frontend)
npm run install:all

# 2. Télécharger le modèle de langage (une seule fois)
ollama pull qwen2.5:7b

# 3. Configurer le backend (les valeurs par défaut conviennent)
cp backend/.env.example backend/.env

# 4. Tout lancer (ChromaDB + API + interface) dans un seul terminal
npm run dev
```

Ouvrez ensuite <http://localhost:5173>.

> **Ollama doit tourner** : lancez l'application Ollama (icône dans la barre de menus), ou la commande `ollama serve`. Au démarrage, le backend affiche `✅ Ollama prêt`, ou un avertissement qui indique quoi faire (Ollama arrêté, modèle non téléchargé).

> **Premier lancement :** le modèle d'embeddings (~470 Mo) est téléchargé une seule fois, ce qui prend 1 à 3 minutes. Le backend affiche `✅ Modèle d'embeddings prêt` quand il est disponible.

### Lancer les services séparément (3 terminaux)

```bash
cd backend && npm run chroma   # ChromaDB sur http://localhost:8000 (données dans backend/data/chroma)
cd backend && npm run dev      # API Express sur http://localhost:3001
cd frontend && npm run dev     # Interface sur http://localhost:5173
```

### Tests

```bash
npm test                 # tout
cd backend && npm test   # 46 tests : PDF, découpage, prompt, RAG, LLM, stockage, API HTTP
cd frontend && npm test  # 16 tests : client API, composants, formatage
```

Les tests n'ont besoin ni de ChromaDB ni d'Ollama : ces dépendances sont remplacées par des doublures.

---

## 2. Comment fonctionne le RAG

Le modèle de langage ne connaît pas vos documents. Le RAG consiste à **retrouver** les passages pertinents, puis à les **fournir** au modèle avec la question.

### Phase 1 : indexation (à l'import d'un PDF)

```
PDF ──► 1. upload (multer)
    ──► 2. extraction du texte PAGE PAR PAGE (pdfjs-dist)
    ──► 3. découpage en chunks de ~1000 caractères, chevauchement 200 (LangChain RecursiveCharacterTextSplitter)
    ──► 4. embedding de chaque chunk : vecteur de 384 nombres qui encode le sens
    ──► 5. stockage dans ChromaDB : vecteur + texte + {fichier, page}
```

### Phase 2 : question-réponse

```
Question ──► 7. embedding de la question, puis recherche des K chunks les plus proches (similarité cosinus)
         ──►    filtre : on ne garde que les passages au-dessus de MIN_SIMILARITY
         │       └─ aucun passage ? ─► 11. refus immédiat (le modèle n'est pas appelé)
         ──► 8. prompt : règles + passages numérotés <passage id="1" document="…" page="…">
         ──► 9. le modèle (Ollama) répond en JSON structuré : { found, answer, citations: [1, 3] }
         │       └─ found = false ? ─► 11. refus
         ──► 10. les numéros [n] sont reliés côté serveur à {fichier, page, extrait}
```

### Les deux garde-fous contre les hallucinations
1. **Seuil de similarité** : si rien dans la base ne ressemble à la question, on refuse sans appeler le modèle, ce qui est quasi instantané.
2. **Jugement du modèle** : le prompt système lui impose de répondre uniquement à partir des passages. Grâce aux **sorties structurées** d'Ollama (paramètre `format` avec un schéma JSON), le refus est un booléen `found` fiable, et non une phrase qu'il faudrait détecter.

### Pourquoi un modèle d'embeddings multilingue local ?
- Il gère bien le français, et une question en anglais retrouve aussi un passage en français.
- Il fonctionne sans clé et sans coût par requête.
- Avec Ollama pour la génération, **rien ne quitte votre machine** : ni les documents, ni les questions, ni les réponses.

---

## 3. Architecture

```
glose/
├── AGENTS.md                 consignes pour les agents de code
├── package.json              scripts racine : install:all, dev (concurrently), test
├── backend/                  API Express : seule partie qui contacte Ollama et ChromaDB
│   ├── .env.example          modèle de configuration
│   ├── src/
│   │   ├── server.js         point d'entrée : câble les services réels et démarre Express
│   │   ├── app.js            createApp(services) : middlewares + routes (injection de dépendances)
│   │   ├── config/env.js     lecture et validation des variables d'environnement
│   │   ├── utils/AppError.js erreur métier (message + code HTTP)
│   │   ├── middlewares/
│   │   │   ├── upload.js       multer : PDF uniquement, taille et nombre limités
│   │   │   └── errorHandler.js format d'erreur unique, aucun détail interne divulgué
│   │   ├── routes/
│   │   │   ├── documents.js     GET/POST/DELETE /api/documents
│   │   │   ├── chat.js          POST /api/chat
│   │   │   └── conversations.js GET/DELETE /api/conversations
│   │   └── services/
│   │       ├── pdfService.js         étape 2 : extraction page par page
│   │       ├── chunkService.js       étape 3 : découpage avec métadonnées
│   │       ├── embeddingService.js   étape 4 : modèle d'embeddings (singleton)
│   │       ├── vectorStoreService.js étapes 5 et 7 : ChromaDB (ajout, recherche, suppression)
│   │       ├── ingestionService.js   orchestration de l'indexation (étapes 1 à 5)
│   │       ├── promptBuilder.js      étape 8 : prompt système, passages, schéma JSON
│   │       ├── llmService.js         étape 9 : appel au modèle local (Ollama)
│   │       ├── ragService.js         étapes 6 à 11 : cœur du RAG
│   │       ├── jsonStore.js          persistance JSON atomique
│   │       ├── documentRegistry.js   catalogue des documents
│   │       └── conversationStore.js  historique des conversations
│   └── tests/                vitest + supertest (générateur de PDF inclus)
└── frontend/                 React : ne connaît que /api
    ├── vite.config.js        proxy /api → backend, config Tailwind et tests
    └── src/
        ├── main.jsx, App.jsx  racine : navigation Chat / Documents
        ├── services/api.js    unique point d'accès HTTP, erreurs normalisées
        ├── hooks/             useDocuments, useChat : logique d'état séparée de l'affichage
        ├── pages/             ChatPage, DocumentsPage
        ├── components/
        │   ├── layout/Header.jsx
        │   ├── documents/     UploadZone, UploadReport, DocumentList
        │   ├── chat/          ConversationSidebar, ChatWindow, MessageBubble, SourceList, ChatInput
        │   └── common/        ErrorBanner, Spinner
        ├── utils/format.js    tailles, dates, liens de citations
        └── test/              tests Vitest + Testing Library
```

### Principes
- **Services indépendants et injectés** : `ingestionService` et `ragService` reçoivent leurs dépendances (extracteur PDF, vector store, LLM). On peut donc remplacer ChromaDB, le modèle ou le stockage JSON sans toucher au reste, et tout tester sans réseau.
- **Routes minces** : elles valident l'entrée HTTP et délèguent aux services.
- **Isolation** : la configuration vit dans `backend/.env` (ignoré par git). Le navigateur appelle seulement `/api/...` via le proxy Vite ; il ne contacte jamais Ollama ni ChromaDB directement.
- **Erreurs** : chaque erreur connue devient une `AppError` (code HTTP + message en français). Les erreurs inattendues sont journalisées côté serveur et renvoyées comme un 500 générique.

---

## 4. API REST

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Vérifie que le backend tourne |
| `GET` | `/api/documents` | Liste des documents indexés |
| `POST` | `/api/documents` | Import multipart, champ `files` (plusieurs PDF). Renvoie 201, ou 207 en cas de succès partiel, ou 422 si tout a échoué |
| `DELETE` | `/api/documents/:id` | Supprime le document et ses vecteurs |
| `POST` | `/api/chat` | `{ question, conversationId?, documentId? }` → `{ conversationId, message: { content, found, sources[] } }` |
| `GET` | `/api/conversations` | Historique (sans les messages) |
| `GET` | `/api/conversations/:id` | Conversation complète |
| `DELETE` | `/api/conversations/:id` | Supprime une conversation |

Format d'erreur unique : `{ "error": { "message": "…", "code": "LLM_RATE_LIMIT" } }`

Exemple de source renvoyée : `{ "ref": 1, "fileName": "contrat.pdf", "page": 4, "similarity": 0.71, "excerpt": "…" }`

---

## 5. Configuration (`backend/.env`)

| Variable | Défaut | Rôle |
|---|---|---|
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Serveur Ollama |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Modèle de génération (à installer avec `ollama pull`) |
| `OLLAMA_TEMPERATURE` | `0.1` | Créativité (0 à 1) : basse pour des réponses factuelles |
| `OLLAMA_NUM_CTX` | `8192` | Fenêtre de contexte en tokens (prompt + passages + historique + réponse) |
| `OLLAMA_MAX_TOKENS` | `2048` | Longueur maximale d'une réponse, en tokens |
| `OLLAMA_KEEP_ALIVE` | `10m` | Durée pendant laquelle le modèle reste chargé en mémoire |
| `CHROMA_URL` | `http://localhost:8000` | Serveur ChromaDB |
| `CHROMA_COLLECTION` | `glose` | Nom de la collection |
| `EMBEDDING_MODEL` | `Xenova/paraphrase-multilingual-MiniLM-L12-v2` | Modèle d'embeddings |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | `1000` / `200` | Découpage, en caractères |
| `TOP_K` | `6` | Nombre de passages récupérés |
| `MIN_SIMILARITY` | `0.3` | Seuil de pertinence (0 à 1) sous lequel un passage est écarté |
| `MAX_FILE_SIZE_MB` / `MAX_FILES` | `20` / `10` | Limites d'upload |
| `PORT` / `CORS_ORIGIN` | `3001` / `http://localhost:5173` | Serveur HTTP |

**Choix du modèle :** tout modèle Ollama fonctionne, puisque les sorties structurées sont imposées par Ollama lui-même. Plus le modèle est gros, meilleures sont les réponses, mais plus il faut de mémoire et de temps. Par exemple : `llama3.2:3b` (léger, ~2 Go), `qwen2.5:7b` (par défaut), `mistral-small` (~14 Go, meilleure qualité). Changez `OLLAMA_MODEL` puis lancez `ollama pull <modèle>`. Si vous augmentez `TOP_K` ou `CHUNK_SIZE`, augmentez aussi `OLLAMA_NUM_CTX`, sinon Ollama tronque le début du prompt.

**Réglage du seuil :** si l'application refuse trop souvent alors que l'information existe, baissez `MIN_SIMILARITY` (par exemple 0.25). Si elle envoie trop de passages hors sujet au modèle, montez-le. Si vous changez `EMBEDDING_MODEL`, supprimez `backend/data/chroma` et réimportez les documents, car les vecteurs de deux modèles ne sont pas comparables.

---

## 6. Limites et pistes d'évolution
- **PDF scannés** : sans couche texte, ils sont refusés avec un message explicite. Il faudrait ajouter un OCR (par exemple Tesseract).
- **Stockage JSON** : adapté à un usage local et mono-utilisateur. En production, passer à SQLite ou PostgreSQL et ajouter une authentification.
- **Streaming** : la réponse arrive en une fois, ce qui peut prendre plusieurs secondes avec un modèle local. On pourrait la diffuser au fil de l'eau en SSE avec `stream: true` dans `ollama.chat()`.
- **Recherche hybride** : combiner la recherche vectorielle avec BM25 (mots-clés) et un re-ranking améliorerait la précision sur les références exactes (numéros d'article, codes).
- **Questions de suivi** : la recherche utilise la question telle quelle. Reformuler d'abord la question avec l'historique (*query rewriting*) améliorerait des questions comme « Et le deuxième ? ».
