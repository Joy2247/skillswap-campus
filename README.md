# SkillSwap

SkillSwap lets campus peers share practical skills through a direct trade or a booking with SkillCoins. It is a VisionX 2026 hackathon prototype aligned with [UN SDG 4, target 4.4](https://sdgs.un.org/goals/goal4).

## Run locally

Requires Node.js 24 or newer. Install the locked dependencies before starting the app.

```bash
npm ci
npm start
npm test
```

Open http://localhost:3000. SQLite persists accounts, offers, sessions, reviews and credits in `data/campusswap.sqlite`. Set the `PORT` environment variable to change the port or `CAMPUSSWAP_DB` to use a different SQLite database file.

## Architecture

| Layer | Implementation |
|---|---|
| Frontend | Responsive HTML, CSS and JavaScript in `web/`. Motion powers entry and dialog animations when reduced motion is off. |
| API | Request handler in `worker/index.js`, served by Node locally and Cloudflare Workers when hosted |
| Database | SQLite locally and Cloudflare D1 when hosted, using the schema and triggers under `drizzle/` |
| Build | `npm run build` packages the frontend and API into the Worker entrypoint |
| Tests | `npm test` calls the same API handler used in production against a fresh SQLite database |

## Rules

- New accounts start with 100 SkillCoins. A 60-minute session costs 50 SC, prorated and rounded to a whole credit. SkillCoins have no cash value.
- The database reserves credits on request, refunds them on decline or cancellation, and pays the teacher when both students confirm completion. Conditional updates and ledger keys prevent duplicate payouts.
- Direct trades record the skill offered in return and use no credits. Each request records a proposed time and a coordination note. Both students can leave feedback after completion.
- Match suggestions are two- or three-person cycles of normalized exact matches. Suggestions use the newest 250 visible offers and check only the first 12 candidate peers per edge. Each suggested session is booked individually.
- The landing wall supports drag, swipe, arrow keys and visible navigation controls. Its fixed featured card ranks wanted skills by distinct students and labels the seeded result as a demo.
- The marketplace and publishing form share the category catalog in `shared/categories.js`. Desktop filters use a sidebar and mobile filters use a grouped selector.
- Sample listings illustrate the workflow. Create two accounts and publish a real listing to test a booking.
- Usernames are self-registered. Campus email verification, account recovery, group booking, real-time messaging and moderation are outside the prototype scope.

## API

| Method and path | Purpose |
|---|---|
| GET /api/discover | Marketplace, matching circles and aggregate impact |
| POST /api/register, /api/login, /api/logout | Username accounts and cookie sessions |
| GET /api/dashboard | Current user’s requests and wallet ledger |
| POST /api/offers | Publish a teach/learn offer |
| POST /api/swaps | Request a session and reserve credits if applicable |
| POST /api/swaps/:id/action | Accept, decline, cancel or confirm completion |
| POST /api/swaps/:id/feedback | Rate a completed exchange |

## Demo

1. Open Matches and explain the example circle connecting Python, Video Editing and Figma.
2. Use two browser profiles, or sign out and back in to switch between student accounts. Have the teacher post a 60-minute offer.
3. Book the offer from the learner account and show the wallet fall from 100 SC to 50 SC. Accept it from the teacher account before the proposed start.
4. For a short live demo, schedule the session one or two minutes ahead. Once it starts, reopen My exchanges in both accounts, then confirm on each side. The teacher receives 50 SC and the Discover page adds one completed session and 60 shared minutes.
5. Submit feedback. Use the tests to show insufficient credit handling, duplicate-request prevention, and cancellation refunds.
