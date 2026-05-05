# .NET + React Starter

A small full-stack starter with an ASP.NET Core minimal API and a React + Vite + TypeScript client.

## Project Structure

- `server/` - ASP.NET Core API
- `client/` - React frontend

## Prerequisites

- .NET SDK 8 or newer
- Node.js 20 or newer
- npm 10 or newer

## Run Locally

Start the API:

```bash
cd server
dotnet run
```

Start the React client in another terminal:

```bash
cd client
npm install
npm run dev
```

The client runs on `http://localhost:5173` and proxies `/api` requests to the API on `http://localhost:5080`.

## Build

```bash
cd server
dotnet build

cd ../client
npm run build
```

