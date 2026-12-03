# Luma

An AI work copilot for your phone — chat-first task capture, scheduling, and daily planning, built with Expo and React Native.

Luma pairs a conversational assistant with a real task list and calendar. It understands natural language, writes changes locally, and shows a receipt for every action. The interface borrows the dark, roster-first language of modern bot workspaces: a near-black canvas, charcoal panels, white pill actions, acid-green status accents, and a small roster of colored teammates.

<p align="center">
  <img src="./docs/assistant.png" width="260" alt="Luma assistant screen" />
  <img src="./docs/drawer.png" width="260" alt="Luma bot roster" />
  <img src="./docs/today.png" width="260" alt="Luma Today screen" />
</p>

## What it does

- **Luma chat** — create tasks, book or move calendar blocks, complete tasks, get a daily overview, and ask what to focus on.
- **Bot roster** — a sidebar with Luma plus Planner, Runner, and Scheduler as quick workspaces for Today, Tasks, and Calendar.
- **Today** — live AI brief, workday metrics, next event, priorities, and a 25-minute focus mode.
- **Tasks** — projects, priorities, due dates, times, notes, filters, and full create/edit/complete/delete flows.
- **Calendar** — week strip, full month picker, day agenda, colored category rails, free-time insight, and event editing.
- **Settings** — profile, work hours, on-device or cloud AI, and data tools.
- **Local-first** — every task, event, and message is persisted on-device. No account or backend is required.
- **PWA ready** — the web build ships with a manifest, app icons, and standalone display.

## Design system

| Token | Value |
| --- | --- |
| Canvas | `#070707` near-black |
| Panels | `#0D0D0D` with `#232322` hairline borders |
| Text | `#F2F2EF` primary, `#8A8A85` muted |
| Accent | `#B8F65D` acid green |
| Bot colors | Luma white · Planner blue · Runner orange · Scheduler purple |
| Display & UI | Inter 400–600 |
| Metadata | JetBrains Mono 400–500 |
| Brand | Space Grotesk |

The app opens directly into Luma chat. Assistant messages are plain text on the canvas, user messages are white rounded panels, actions appear as bordered receipts, and the composer carries the model selector. The sidebar exposes the bot roster and workspace counts, while the bottom bar keeps Today, Tasks, Calendar, and Luma one tap away.

> Visual direction is inspired by the dark, bot-roster interface of xAI's Grok Bot. This project is not affiliated with or endorsed by xAI.

## Try these

- “Add a task to review the budget tomorrow at 10am”
- “Block focus time tomorrow at 9am”
- “Plan my afternoon”
- “What's on my plate today?”
- “What matters most?”
- “Mark the onboarding prototype done”
- “Move the Q3 narrative to Friday”

## Run it

### On your phone

```bash
npm install
npm start
```

Scan the QR code with **Expo Go** (Android) or the Camera app (iOS). The project targets **Expo SDK 58**.

### In a browser

```bash
npm run web
```

### Static web / PWA

```bash
npm run export:web
npx serve dist
```

Serve over HTTPS (or localhost) to install it as an app.

## AI modes

### Luma Local (default)

The built-in assistant parses language on-device. It handles task creation, event scheduling, completion, rescheduling, daily overviews, and day planning with no network request or API key. Workday hours are respected when planning; after hours it shifts the plan to tomorrow.

### Cloud model (optional)

Go to **Settings → Intelligence → Cloud model** and enter an OpenAI-compatible API base, model, and key. Luma sends the current date, open tasks, and upcoming events as context, expects structured JSON actions back, and applies them locally. Failures fall back to the on-device assistant with a visible notice.

> This is a prototype. The key is stored in local AsyncStorage. In production, proxy model calls through a server and keep keys off the client.

## Project map

```
App.tsx                         App shell, tab navigation, global sheets
src/
  screens/
    AssistantScreen.tsx         Chat, context, prompt grid, receipts, composer
    TodayScreen.tsx             Daily brief, metrics, priorities, focus
    TasksScreen.tsx             Filters, task groups, capture entry
    CalendarScreen.tsx          Week strip, month picker, agenda, event sheet
    SettingsScreen.tsx          Profile, AI engine, work hours, data
  components/
    BotDrawer.tsx               Bot roster / workspace sidebar
    AgentAvatar.tsx             Colored teammate avatars
    ...                         Design system, sheets, rows, focus timer
  store/AppStore.tsx            Persistence and state transitions
  lib/assistant.ts              Local NLU + optional cloud adapter
  lib/dates.ts                  Date/time helpers
  data/seed.ts                  Demo workday data
  theme.ts                      Dark bot-workspace tokens
public/                         PWA shell, manifest, icons
scripts/generate_assets.py      Reproducible icon generation
scripts/qa.js                   Playwright smoke test and screenshots
```

## Verification

```bash
npm run typecheck
npm run export:web
```

The browser smoke test covers:

- all four tabs on desktop and a 390×844 mobile viewport
- the bot roster drawer
- creating and completing a task through the UI
- creating a calendar event
- assistant actions that mutate tasks and events
- after-hours day planning
- settings, focus mode, persistence across reload, and PWA manifest loading
- no horizontal overflow and no console errors

Serve `dist/` at `http://127.0.0.1:8082`, then:

```bash
npm run qa:web
```

Artifacts are written to `qa/`, which is gitignored.

## Known limits / next up

- The calendar is in-app; device calendar sync is the next integration.
- No push notifications or background reminders yet.
- No account, cloud sync, or multi-device collaboration yet.
- Cloud AI is bring-your-own-key and calls Chat Completions directly.
- Bot teammates are currently workspace shortcuts, not independent background agents.
