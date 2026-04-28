# ChromaDB Web UI

A lightweight Streamlit-based dashboard for browsing and searching a ChromaDB server.

## Setup

```bash
pip install -r requirements.txt
```

## Run

```bash
streamlit run app.py
```

The app connects to ChromaDB at `http://localhost:8000` by default. You can change the host/port in the sidebar.

## Features

- Browse all collections
- View documents, metadata, and embedding previews
- Similarity search within any collection
- Delete individual records or entire collections
- Dark-themed developer dashboard
