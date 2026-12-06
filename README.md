# ALIBI

ALIBI is a daily detective-noir mystery game built for Reddit's Devvit platform. Starting with **Case #02: The Vanishing Trophy**, players step into an interactive case board to investigate crime scenes as a Detective or stage cover-ups against the clock as a Criminal.

## Features

* **Detective Mode:** Inspect scene props, review clues, use up to two guesses to solve the case, and track daily streaks.
* **Criminal Mode:** Choose a crime plan, select three props to tamper with before the 20-second timer expires (or let it auto-lock), and stage a room.
* **End Card & Room Pool:** Review results, copy summary reports, and raid staged rooms from the community pool.

## Tech Stack

* **Frontend:** React, Vite, Tailwind CSS
* **Backend:** Hono on Devvit (`@devvit/web/server`)
* **State & Storage:** Devvit Redis
* **Language:** TypeScript

## File Structure

```text
alibi/
├── src/
│   ├── client/          # React UI, corkboard screen, Detective/Criminal flows, EndCard
│   ├── server/          # Hono API routes, Redis state logic, Devvit triggers
│   └── shared/          # Shared types and case definitions
├── package.json
├── tsconfig.json
└── README.md

```

## Installation

1. Install dependencies:
```bash
npm install

```


2. Build the project:
```bash
npx tsc --noEmit && npm run build

```


3. Playtest on a test subreddit:
```bash
npx devvit playtest <subreddit_name>

---

4. Upload or install onto a target subreddit:
```bash
npx devvit upload
npx devvit install r/<subreddit_name> alibi-daily-game@0.0.2

```
link: https://developers.reddit.com/apps/alibi-daily-game

---
