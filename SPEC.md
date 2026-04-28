# ChromaDB Web UI — Specification

## 1. Project Overview

**Type**: Single-page Python web application
**Name**: Chroma-UI
**Summary**: A lightweight, browser-based dashboard to inspect and manage a running ChromaDB instance (server mode, port 8000). Allows browsing collections, viewing documents, metadata, and embeddings, with basic search capabilities.
**Target Users**: Developers and data engineers working with ChromaDB vector databases.

---

## 2. Functionality Specification

### 2.1 Core Features

- **Connection Management**: Connect to a remote ChromaDB server at `http://localhost:8000` with configurable host/port
- **Collection Browser**: List all collections in the database with document/embedding counts
- **Collection Detail View**: View all records in a selected collection
- **Record Viewer**: Display per-record: document text, metadata (JSON), and embedding vector preview (first 10 dimensions)
- **Search**: Perform similarity search within a collection by providing a query text, showing top-k results with scores
- **Delete Records**: Delete individual records by ID (with confirmation)
- **Delete Collection**: Delete an entire collection (with confirmation)
- **Refresh**: Reload collections and records at any time

### 2.2 User Interactions & Flows

1. App launches → connects to ChromaDB server → auto-loads collection list
2. User clicks a collection → detail view loads with all records paginated (50 per page)
3. User enters query text → clicks Search → results appear with similarity scores
4. User can delete individual records or the entire collection via buttons with confirmation dialogs

### 2.3 Data Handling

- Read-only queries by default; write/delete actions are explicit and confirmed
- Pagination: 50 records per page in collection detail
- Embedding vectors truncated to first 10 dimensions in display (to avoid UI overflow)
- Search returns top 10 results by default

### 2.4 Edge Cases

- Server unreachable → show error banner with retry button
- Empty collection → show "No records found" message
- Missing document (only metadata) → display "(no document text)"
- Search with empty query → show warning message
- Very long document text → truncate with "..." (expandable)

---

## 3. UI/UX Design Direction

- **Style**: Clean, dark-themed utility dashboard (dark background, light text) — suited for developer tooling
- **Color Palette**: Dark slate (`#1e1e2e`) background, accent teal (`#14b8a6`) for buttons/links, subtle borders
- **Layout**: Sidebar for navigation (collections list), main area for content
- **Components**: Collapsible record cards, expandable text areas, search bar at top of collection view, stat badges for counts
- **Typography**: Monospace font for embeddings/metadata, clean sans-serif for UI text

---

## 4. Technical Stack

- **Framework**: Streamlit (Python)
- **ChromaDB Client**: `chromadb` (with `chromadb.config.Settings` for server mode)
- **No external frontend dependencies** — pure Python/Streamlit
