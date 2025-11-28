# CK-Agent Service

Connection Key Agent Service für Reading-Generierung mit OpenAI.

## Features

- Connection-Reading-Generierung
- Penta-Reading-Generierung
- Standard-Reading-Generierung

## Setup

1. Installiere Dependencies:
```bash
npm install
```

2. Erstelle `.env` Datei:
```bash
cp .env.example .env
# Bearbeite .env und füge deine OpenAI API Key ein
```

3. Starte den Service:
```bash
npm start
# ODER mit PM2:
pm2 start ecosystem.config.cjs
```

## API

### POST /run

Generiert Reading-Texte basierend auf Human Design Analysen.

**Request:**
```json
{
  "task": "generate_connection_reading" | "generate_penta_reading" | "generate_reading",
  "data": {
    "readingType": "connection" | "penta" | "standard",
    "clientName": "Name",
    "readingData": {...},
    "connectionKeys": {...},
    "pentaAnalysis": {...},
    "charts": {...}
  }
}
```

**Response:**
```json
{
  "ok": true,
  "result": "Generierter Reading-Text..."
}
```

## Deployment

Der Service läuft auf dem Server unter `/opt/ck-agent` mit PM2.

## License

Private

