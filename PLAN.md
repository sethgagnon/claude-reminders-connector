# Sammells Notes App — Implementation Plan

> Self-hosted, AI-powered notes app with semantic search, voice transcription, AI summaries, Q&A, and related note linking. Privacy-first, runs locally, accessible from phone via PWA.

## Context

Build a self-hosted alternative to [Sammells](https://sammells.com/) — an AI-powered notes app with semantic search, voice transcription, AI summaries, Q&A over notes, and related note auto-linking. Everything runs locally by default (privacy-first), accessible from phone via PWA + Tailscale, and integrates with Claude via MCP.

### Design Decisions

- **Standalone web app** + **MCP server** for Claude integration
- **Local embeddings** via transformers.js (fully offline, privacy-first)
- **Markdown files** on disk with a separate vector index
- **LLM**: Claude API (primary, recommended) + Ollama (optional local fallback)
- **Voice**: Whisper via transformers.js (local)
- **Mobile**: PWA with Tailscale for remote access

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Shared Services Layer                      │
│  src/services/                                               │
│  ├─ notes.ts         (Markdown file CRUD w/ frontmatter)     │
│  ├─ embeddings.ts    (transformers.js, all-MiniLM-L6-v2)     │
│  ├─ vector-index.ts  (cosine similarity + JSON persistence)  │
│  ├─ llm.ts           (Claude API primary, Ollama fallback)   │
│  └─ transcription.ts (Whisper via transformers.js)           │
└────────────────┬─────────────────────┬───────────────────────┘
                 │                     │
    ┌────────────▼────────┐  ┌────────▼────────────────┐
    │  Web App (Fastify)  │  │  MCP Server (stdio)     │
    │  src/web/           │  │  src/mcp-notes.ts        │
    │  Port 3377          │  │                          │
    │  PWA + REST API     │  │  10 tools for Claude     │
    │  Full AI features   │  │  Returns raw data        │
    │  (LLM summaries,    │  │  (Claude reasons over    │
    │   Q&A, voice)       │  │   results itself)        │
    └─────────────────────┘  └─────────────────────────┘
              │                        │
    ┌─────────▼─────────┐    ┌────────▼──────────┐
    │  Browser (PWA)    │    │  Claude Desktop /  │
    │  Vanilla JS SPA   │    │  Claude Code       │
    │  Mobile-first     │    │  via MCP protocol  │
    └───────────────────┘    └───────────────────┘
```

---

## Project Structure

```
src/
  index.ts                   -- EXISTING: Apple Reminders MCP (unchanged)
  reminders.ts               -- EXISTING: Reminders service (unchanged)
  types.ts                   -- EXISTING: Reminders types (unchanged)
  jxa/                       -- EXISTING: JXA scripts (unchanged)

  mcp-notes.ts               -- NEW: Notes MCP server entry point

  services/                  -- NEW: Shared service layer
    notes.ts                 -- Markdown file CRUD with frontmatter
    embeddings.ts            -- Local embeddings (transformers.js)
    vector-index.ts          -- In-memory vectors + JSON persistence
    llm.ts                   -- Claude API + Ollama provider
    transcription.ts         -- Whisper speech-to-text
    types.ts                 -- Notes-specific type definitions

  web/                       -- NEW: Web application
    server.ts                -- Fastify entry point
    routes/
      notes.ts               -- CRUD API routes
      search.ts              -- Semantic search route
      ai.ts                  -- Summarize, Q&A, related notes, transcribe

  public/                    -- NEW: Static SPA files (no build step)
    index.html               -- SPA shell
    manifest.json            -- PWA manifest
    sw.js                    -- Service worker (offline support)
    app.js                   -- Vanilla JS SPA logic
    style.css                -- Mobile-first responsive design

data/                        -- GITIGNORED: Runtime data
  notes/                     -- Markdown files on disk
  index.json                 -- Vector index
```

---

## New Dependencies

| Package | Purpose |
|---------|---------|
| `@huggingface/transformers` ^3 | Local embeddings (all-MiniLM-L6-v2) + Whisper transcription |
| `fastify` ^5 | HTTP server |
| `@fastify/static` ^8 | Static file serving |
| `@fastify/multipart` ^9 | Audio file upload for voice transcription |
| `@anthropic-ai/sdk` ^0.39 | Claude API (primary LLM for summaries + Q&A) |
| `ollama` ^0.5 | Ollama client (optional local LLM fallback) |
| `gray-matter` ^4 | YAML frontmatter parsing |

Reuse existing: `zod` (validation), `@modelcontextprotocol/sdk` (MCP). Use `marked` via CDN client-side.

---

## MCP Notes Server (`src/mcp-notes.ts`)

Follows the exact pattern of existing `src/index.ts`. 10 tools:

| Tool | Parameters | Returns |
|------|-----------|---------|
| `list_notes` | `limit?` | Note titles, dates, snippets |
| `get_note` | `id` | Full note content |
| `create_note` | `title, content` | Created note |
| `update_note` | `id, title?, content?` | Updated note |
| `delete_note` | `id` | Confirmation |
| `search_notes` | `query, limit?` | Ranked results (raw, no LLM processing) |
| `get_related_notes` | `id, limit?` | Similar notes by vector similarity |
| `summarize_note` | `id` | Full note content (Claude summarizes it directly) |
| `ask_notes` | `question` | Relevant note excerpts (Claude synthesizes directly) |
| `transcribe_audio` | `audio_path` | Transcribed text |

**Key design**: MCP tools return raw data. When Claude calls `search_notes`, it gets ranked results and reasons over them directly. When Claude calls `summarize_note`, it gets the full note and summarizes it itself. This avoids Claude-calling-Claude recursion and produces better results since Claude has full conversation context.

Claude config addition:
```json
{
  "mcpServers": {
    "sammells-notes": {
      "command": "node",
      "args": ["/path/to/build/mcp-notes.js"]
    }
  }
}
```

---

## Web API Endpoints

### Core CRUD
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/notes` | List all notes (sorted by updatedAt desc) |
| `GET` | `/api/notes/:id` | Get full note content |
| `POST` | `/api/notes` | Create note (triggers background embedding) |
| `PUT` | `/api/notes/:id` | Update note (triggers re-embedding) |
| `DELETE` | `/api/notes/:id` | Delete note + remove from index |

### Search & AI
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/search?q=...&limit=20` | Semantic search |
| `GET` | `/api/notes/:id/related?limit=5` | Related notes by vector similarity |
| `POST` | `/api/notes/:id/summary` | AI summary via Claude/Ollama |
| `POST` | `/api/ask` | RAG Q&A: `{ question }` -> answer + sources |
| `POST` | `/api/transcribe` | Upload audio -> Whisper -> text |
| `GET` | `/api/llm/status` | Current LLM provider status |

---

## Services Detail

### `services/notes.ts` — Markdown CRUD
- Files stored as `data/notes/{uuid}.md` with YAML frontmatter (id, title, createdAt, updatedAt)
- Uses `gray-matter` for frontmatter parsing, `node:crypto` for UUIDs and content hashes
- Functions: `listNotes()`, `getNote(id)`, `createNote(data)`, `updateNote(id, data)`, `deleteNote(id)`, `getAllNoteHashes()`

### `services/embeddings.ts` — Local Embeddings
- `@huggingface/transformers` with `Xenova/all-MiniLM-L6-v2` (384-dim, q8 quantized)
- Lazy model init on first use (~2-3s load from cache, then instant)
- `embed(text): Promise<number[]>` — returns normalized 384-dim vector
- Input: title + content concatenated, truncated to model's effective limit

### `services/vector-index.ts` — Vector Index
- In-memory index loaded from `data/index.json`
- Brute-force cosine similarity (dot product on pre-normalized vectors — fast for <10K notes)
- `contentHash` per entry for stale detection; self-heals on startup
- Atomic writes (temp file + rename) for crash safety
- Functions: `loadIndex()`, `saveIndex()`, `upsertEntry()`, `removeEntry()`, `search(queryVector, topK)`, `getRelated(id, topK)`, `syncIndex()`

### `services/llm.ts` — LLM Provider
- **Claude API** (primary): uses `@anthropic-ai/sdk`, model configurable via `CLAUDE_MODEL` env var
- **Ollama** (fallback): uses `ollama` package, model configurable via `OLLAMA_MODEL` env var
- Auto-detects: checks for `ANTHROPIC_API_KEY` first, then probes Ollama availability
- Functions: `initLLM()`, `summarize(content)`, `ask(question, contextNotes[])`, `getLLMStatus()`

### `services/transcription.ts` — Voice-to-Text
- `@huggingface/transformers` with `Xenova/whisper-tiny` (fully local, no API)
- Accepts WAV/WebM audio buffers from browser MediaRecorder
- Lazy model loading (separate from embeddings model)
- `transcribe(audioBuffer): Promise<string>`

---

## Frontend (PWA)

### PWA Setup
- `manifest.json` — app name, icons, standalone display mode, theme color
- `sw.js` — service worker: cache-first for static assets, network-first for API calls
- Installable on iOS/Android home screen (no app store needed)

### UI Design (Mobile-First)

```
MOBILE (< 768px):                    DESKTOP (>= 768px):
┌──────────────────────┐             ┌────────────┬─────────────────┐
│ ┌──────────────────┐ │             │ Note List  │ Note Editor     │
│ │ Search...  [mic][+]│ │            │            │                 │
│ └──────────────────┘ │             │ Search...  │ Title: [...]    │
│                      │             │            │                 │
│ Note Title   Feb 17  │             │ Note 1     │ [Markdown]      │
│ Preview text...      │             │ Note 2     │                 │
│──────────────────────│             │ Note 3     │ [Save][Summary] │
│ Another Note Feb 16  │             │            │                 │
│ Preview text...      │             │            │ Related Notes:  │
│──────────────────────│             │            │ - Similar 1     │
│                      │             │            │ - Similar 2     │
│ ┌──────────────────┐ │             └────────────┴─────────────────┘
│ │[Search][Ask][New] │ │
│ └──────────────────┘ │
└──────────────────────┘
```

- **Mobile**: Single-column, bottom nav bar with primary actions, 44px min touch targets
- **Desktop**: Two-panel layout (list + editor side by side)
- **Search**: Debounced (300ms, 2+ chars), results ranked by similarity score
- **Voice**: Large record button, tap-to-toggle, visual waveform/timer, auto-transcribe on stop
- **Q&A panel**: Expandable from nav, shows answer with clickable source note links
- **Related notes**: Auto-loaded when viewing a note, shown at bottom of editor
- **Auto-save**: Debounced 1.5s with save state indicator (saved/saving/unsaved)
- **Keyboard shortcuts** (desktop): Ctrl+N (new note), Ctrl+S (save), Esc (close editor)
- **CSS**: `env(safe-area-inset-bottom)` for iPhone, viewport meta tag, system font stack

### Mobile Access via Tailscale

[Tailscale](https://tailscale.com/) provides private, zero-config networking between your devices:
1. Install Tailscale on your Mac (server) and phone
2. The server is reachable at `your-machine.your-tailnet.ts.net:3377`
3. Automatic HTTPS via `.ts.net` certificates (required for PWA service workers)
4. Only your devices can reach it — no public exposure

---

## Configuration (Environment Variables)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3377` | HTTP server port |
| `HOST` | `0.0.0.0` | Bind address (0.0.0.0 for Tailscale access) |
| `NOTES_DIR` | `./data/notes` | Markdown notes directory |
| `INDEX_PATH` | `./data/index.json` | Vector index file |
| `EMBEDDING_MODEL` | `Xenova/all-MiniLM-L6-v2` | HuggingFace embedding model |
| `WHISPER_MODEL` | `Xenova/whisper-tiny` | HuggingFace Whisper model |
| `ANTHROPIC_API_KEY` | (none) | Claude API key (recommended for AI features) |
| `CLAUDE_MODEL` | `claude-sonnet-4-5-20250929` | Claude model for summaries/Q&A |
| `OLLAMA_MODEL` | `llama3.2` | Ollama model (optional fallback) |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |

---

## Files to Modify

- `package.json` — Add dependencies, scripts (`notes`, `notes:build`, `notes:mcp`), second bin entry (`sammells-notes-mcp`)
- `.gitignore` — Add `data/`
- `tsconfig.json` — No changes needed (`src/**/*.ts` already covers new files)

---

## Implementation Order

### Phase 1: Foundation (Core CRUD)
1. Install dependencies + update package.json/scripts/.gitignore
2. Define types (`src/services/types.ts`)
3. Implement note store (`src/services/notes.ts`) — markdown CRUD with frontmatter
4. Set up Fastify server + CRUD routes (`src/web/server.ts`, `src/web/routes/notes.ts`)
5. Build minimal frontend (`src/public/index.html`, `app.js`, `style.css`) — mobile-first CRUD UI

### Phase 2: Semantic Search
6. Implement embeddings service (`src/services/embeddings.ts`)
7. Implement vector index (`src/services/vector-index.ts`) — cosine similarity + JSON persistence
8. Wire indexing into CRUD routes (embed on create/update, remove on delete)
9. Add search endpoint + frontend search UI (`src/web/routes/search.ts`)
10. Add startup index sync (re-embed notes changed while server was offline)

### Phase 3: MCP Server
11. Create `src/mcp-notes.ts` — register 10 tools following existing `src/index.ts` pattern
12. Test with Claude Code / Claude Desktop

### Phase 4: AI Features
13. Implement LLM service (`src/services/llm.ts`) — Claude API + Ollama fallback
14. Add related notes (`getRelated()` in vector-index + route + frontend section)
15. Add AI summaries (route + frontend "Summarize" button)
16. Add Q&A over notes (RAG pipeline: semantic search for context -> LLM answer + source references)

### Phase 5: Voice Transcription
17. Implement transcription service (`src/services/transcription.ts`) — Whisper via transformers.js
18. Add audio upload route (`POST /api/transcribe`) + frontend mic recording UI (MediaRecorder API)

### Phase 6: PWA + Mobile Polish
19. Add `manifest.json`, service worker (`sw.js`), PWA icons
20. Mobile-responsive CSS (bottom nav, touch targets, safe areas)
21. Auto-save with state indicator
22. Keyboard shortcuts (desktop)
23. LLM status indicator in UI

---

## Verification Checklist

1. **Start web server**: `npx tsx src/web/server.ts` — opens at `http://localhost:3377`
2. **CRUD**: Create/edit/delete notes via UI — verify `.md` files appear in `data/notes/`
3. **Semantic search**: Create notes on different topics, search by meaning with different words
4. **MCP**: Configure `sammells-notes` in Claude, test `search_notes`, `create_note`, `get_note`
5. **Related notes**: View a note, verify related notes appear at bottom
6. **AI summary**: Click "Summarize" on a note, verify summary appears (requires `ANTHROPIC_API_KEY` or Ollama)
7. **Q&A**: Ask a question in Q&A panel, verify answer references correct source notes
8. **Voice**: Record audio via mic button, verify transcribed text creates a new note
9. **PWA**: Open on phone via Tailscale URL, add to home screen, verify offline note viewing
10. **Index sync**: Restart server, verify stale embeddings are refreshed
11. **Build**: `npm run build` compiles without errors
