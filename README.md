# Sprint Room

Sprint Room is a startup team internal microblog built with .NET and React.

It is designed for fast internal updates across product, engineering, growth, and ops. Instead of using a generic social feed, the app is tuned for startup workflows like blockers, shipping notes, wins, and leadership context.

## Stack

- .NET 8 minimal API
- React 19
- TypeScript
- Vite 7
- ESLint

## Project Structure

```text
.
|-- client/
|   |-- src/
|   |-- package.json
|   `-- vite.config.ts
|-- server/
|   |-- Properties/
|   |-- DotNetReact.Api.csproj
|   `-- Program.cs
|-- .gitignore
`-- README.md
```

## What The App Does

The backend exposes:

- `GET /api/health` for a simple health check
- `GET /api/feed` for the internal team feed
- `GET /api/summary` for sidebar metrics
- `POST /api/posts` to publish a new internal update

The frontend includes:

- a composer for posting team updates
- feed filters for channel and priority
- seeded sample posts for a startup environment
- a summary rail showing critical updates, blockers, and top contributors

## Prerequisites

- .NET SDK 8 or newer
- Node.js 20 or newer
- npm 10 or newer

## Local Development

### 1. Start the API

```bash
cd server
dotnet run
```

The API runs on `http://localhost:5080` and stores posts in memory for this starter version.

### 2. Start the React app

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

## How The Frontend Reaches The API

The Vite dev server proxies requests that begin with `/api` to `http://localhost:5080`.

That means frontend code can use:

```ts
fetch("/api/feed")
```

instead of hardcoding a full local backend URL.

## Build Commands

### Backend

```bash
cd server
dotnet build
```

### Frontend

```bash
cd client
npm run build
```

## Notes

- The frontend build output is written to `client/dist/`
- Node dependencies are installed in `client/node_modules/`
- Posts are kept in memory on the API side, so restarting the .NET server resets the feed
- The repo includes a `.gitignore` for common .NET and frontend generated files
