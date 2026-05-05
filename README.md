# .NET + React Starter

This repository contains a simple full-stack starter application with:

- an ASP.NET Core minimal API in `server/`
- a React + TypeScript frontend powered by Vite in `client/`

The frontend calls the backend through `/api` routes, and Vite proxies those requests to the local .NET server during development.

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

The backend exposes two endpoints:

- `GET /api/health` returns a simple health payload
- `GET /api/weather` returns sample forecast data

The React app fetches `GET /api/weather` on load and renders the result in a small dashboard-style UI.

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

The API runs on `http://localhost:5080`.

### 2. Start the React app

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

## How The Frontend Reaches The API

The Vite dev server is configured to proxy requests that begin with `/api` to `http://localhost:5080`.

That means frontend code can use:

```ts
fetch("/api/weather")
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
- The repo includes a `.gitignore` for common .NET and frontend generated files
