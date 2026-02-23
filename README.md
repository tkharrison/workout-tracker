# Workout Tracker

A mobile-first, PWA workout tracking app focused on **progress comparison**. Log your lifts, track personal records, and visualize strength gains over time.

## Monorepo structure

```
workout-tracker/
├── apps/
│   └── web/          — Next.js 15 app (App Router, Tailwind, TypeScript)
├── packages/
│   ├── mcp-server/   — MCP server for AI control
│   └── types/        — Shared TypeScript types
└── supabase/
    └── schema.sql    — Database schema + seed data
```

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In the SQL editor, paste and run the contents of `supabase/schema.sql`
3. Copy your project URL and API keys from **Settings → API**

### 3. Configure environment variables

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

Fill in your Supabase credentials in `apps/web/.env.local`.

### 4. Run the web app

```bash
pnpm dev
# or specifically:
pnpm --filter web dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

---

## MCP Server

The MCP server lets you control the workout tracker from AI assistants like Claude.

### Build the server

```bash
pnpm --filter mcp-server build
```

### Available tools

| Tool | Description |
|---|---|
| `list_workouts` | List recent workouts |
| `get_workout` | Get full workout detail |
| `create_workout` | Start a new workout |
| `add_exercise_to_workout` | Add an exercise to a workout |
| `log_set` | Log a set (reps, weight, duration) |
| `complete_workout` | Mark a workout as done |
| `search_exercises` | Search exercise library |
| `get_exercise_progress` | Progress data for an exercise (PRs, history) |
| `get_stats` | Overall stats (total workouts, volume) |

### Add to Claude Desktop

Edit your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "workout-tracker": {
      "command": "node",
      "args": ["/absolute/path/to/workout-tracker/packages/mcp-server/dist/index.js"],
      "env": {
        "SUPABASE_URL": "https://your-project.supabase.co",
        "SUPABASE_SERVICE_ROLE_KEY": "your-service-role-key"
      }
    }
  }
}
```

Replace the path and credentials, then restart Claude Desktop.

---

## PWA Installation

On mobile, visit the app in your browser and use **"Add to Home Screen"** to install it as a standalone app.

## Development

```bash
# Web app
pnpm --filter web dev

# MCP server (watch mode)
pnpm --filter mcp-server dev

# Type check everything
pnpm type-check
```
