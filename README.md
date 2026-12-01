# 🐾 Brownie's Assistant

**A pet health diary filled in through conversation.** A message in Spanish describes what happened, and an AI agent turns it into organized entries. The project was created to care for my daughter Brownie.

`Gemini (function calling)` · `Vercel Functions` · `Supabase (Auth, RLS, Realtime)` · `HTML + JavaScript`

## The problem
Filling in forms for bathroom visits, meals, medicines, weight, exams and vet visits is slow, so it is often forgotten.

## The solution
A short message is enough:

| Message (in Spanish) | Result |
|---|---|
| "Ayer la pesé: 17 kilos" (Weighed her yesterday: 17 kilos) | Weight entry dated yesterday |
| "Le di 0.5 ml de Proteliv a las 9:00" (Gave 0.5 ml of Proteliv at 9:00) | Medicine dose logged at that time |

## What the agent does
- Adds, corrects, searches and deletes diary entries.
- Updates the food plan from the nutritionist.
- Asks a question when key information is missing.
- Does not diagnose or change doses. When there are warning signs, it suggests calling the vet.

| Tool | Purpose |
|---|---|
| `save_entry` | Creates an entry |
| `update_entry` | Corrects an entry |
| `delete_entry` | Deletes an entry after confirmation |
| `search_entries` | Searches the full history |
| `update_food_plan` | Creates a new version of the food plan |

## How it works
```mermaid
flowchart LR
  U[Message in Spanish] --> F["/api/chat (Vercel)"]
  F -->|rules and tools| G[Gemini]
  G -->|tool call| F
  F -->|validation| S[(Supabase with RLS)]
  S --> W[Web page]
```

## Design choices
- **Protected key:** the Gemini key stays on the server.
- **Limited access:** only approved emails can read and write (Row Level Security).
- **Checked data:** the model proposes, and the server validates before saving.
- **Safe deletion:** the server checks that the entry was asked about and that the answer was yes.

## Testing and evaluation
- `npm test` checks the logic with simulated Gemini and Supabase.
- `GEMINI_API_KEY=... npm run eval` uses real Gemini with a simulated database on 30 sentences from `eval/cases.json`. It measures the tool, type, date, time and fields.

## Limitations
- The limit of 30 messages every 10 minutes is kept in memory by each server instance, so it is not global.
- Delete confirmation relies on the history sent by the page. It protects against model mistakes, not against an approved user who alters the request.

## Project structure
| Path | Content |
|---|---|
| `public/index.html` | Full interface (in Spanish) |
| `public/shim.js` | Connection to Supabase and `/api/chat` |
| `api/chat.js` | Authentication, agent and tools |
| `api/_rules.js` | Assistant instructions |
| `supabase/schema.sql` | Tables, access rules and live updates |
| `test/`, `eval/` | Tests and evaluation |

## Setup (about 20 minutes)

### 1. Supabase
1. A new project is created at supabase.com (free plan).
2. `supabase/schema.sql` is run in the **SQL Editor**.
3. Each approved person is added in the same editor: `insert into public.members (email) values ('name@example.com');`
4. Optional: existing data is loaded with `brownie-seed.sql`, a private file that is not stored on GitHub.
5. **Project Settings → API** provides the *Project URL* and the *anon public* key.

### 2. Configuration
The Supabase URL and anon key go in `public/config.js`. They are public by design, and the RLS rules protect the data.

### 3. Gemini
The API key is created at aistudio.google.com/apikey. The project uses the free plan, which has limits and allows Google to use the submitted content to improve its products. Billing with a spending limit is also an option.

### 4. Vercel
1. The code is uploaded to a GitHub repository, without secret keys or real data.
2. The repository is imported in vercel.com (**Add New Project**, Framework: *Other*).
3. The environment variables are `GEMINI_API_KEY`, `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`), `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
4. After deployment, the Vercel URL is added to Supabase under **Authentication → URL Configuration** (*Site URL* and *Redirect URLs*).

## Local testing
Node 20 or later is required.

```bash
npm install
npm test
```
