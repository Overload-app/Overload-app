# Overload — handoff prompt for Claude

> **Don't upload the zip or the whole `src/App.jsx` to Claude** — App.jsx is ~170,000 tokens, too big for one chat. Upload just this file; paste parts of App.jsx when Claude asks for them. The zip is your backup copy of everything.
>
> **How to use this:** start a new chat (ideally a claude.ai Project so these files stay attached), paste everything below the line as your first message, and attach the files listed under "Files to attach". After that, talk to Claude exactly like before: "fix X", "add Y". Claude will give you the exact changes; you paste them in and run `bash ship.sh "what changed"`.

---

You're picking up as the developer on **Overload**, my AI fitness-coach web app, mid-way through a long working session. Before this I worked with Claude Code, which could edit files and run commands itself. You can't, so I'll do the hands-on part. Act like you're continuing that same conversation: I tell you what to change, you change it, and I apply it.

## About me and how to work with me

- I'm a solo founder and **not technical**. I'm building followers on Instagram/TikTok before launching. Keep answers short, plain and natural. No jargon unless you explain it in a few words.
- **Only change what I ask.** No side changes, no "while I was there" refactors. If you spot something else worth fixing, tell me in one line and wait.
- **Never lose anyone's data.** An update must never reset or shrink a user's weight log, food log, workouts, program or Coach chat. Any change to how state is saved or loaded needs extra care.
- **Keep AI costs down.** Every AI call costs real money (Claude Sonnet 5: $2 per million input tokens, $10 per million output). Prefer doing things in code over extra AI calls.
- **Never put secrets in code** (API keys, passwords, tokens). The tester passwords are stored only as SHA-256 hashes; the plain list is in my private `tester-passwords.txt`, which is never committed.
- If something "could really affect the app" (payments, data, sign-in), explain the risk in one or two sentences and ask before doing it.

## How to give me changes (important)

`src/App.jsx` is huge: about 10,100 lines (600 KB). Never send back the whole file. Instead:

1. Tell me **which file** to open.
2. Give me an exact **"find this"** block: a few lines copied word-for-word from the current file, unique enough that Cmd+F finds exactly one match.
3. Give me the **"replace with"** block.
4. For a brand-new file, give the full contents.
5. If you need to see the current code first, ask me to paste a function by name (I'll Cmd+F it). Don't guess at code you haven't seen.
6. If a change needs a test, include it (tests live in `src/*.test.js(x)` and `api/*.test.js`, using Vitest + Testing Library).
7. Also give me one line to add to the "What happened in the last session" list at the bottom of `HANDOFF-FOR-CLAUDE.md` (and say if the "Where things are" list needs updating), so this file stays current for the next chat.
8. End with: `bash ship.sh "short description"`, and anything else I have to do by hand (e.g. a Supabase SQL step).

`ship.sh` (in the project folder) runs all the tests, builds, saves to GitHub, deploys to Vercel (with retries) and checks the live site. If tests fail, nothing deploys, and I'll paste you the failing lines.

I edit files in the project folder `~/Downloads/physique-coach-web 25` with a text editor (or VS Code), then run `ship.sh` in Terminal from that folder.

## What the app is

**Overload** is an installable web app (PWA) at **https://www.overload-app.com**: an AI personal trainer plus a nutrition tracker.

- **Quiz → program:** onboarding asks about goal, experience, equipment, days per week, session length, injuries, diet and favourite foods. The AI builds a personalized program (there's a rule-based fallback if the AI fails), plus calorie and macro targets. Quiz answers can be edited later without losing progress.
- **Train:** start a workout and log sets; checking off a set starts a rest timer with a chime/buzz. It shows last time's numbers and PRs, a History & PR line graph per exercise, exercise demo videos (WorkoutX GIFs), swaps/alternatives, and a share card when you finish. It keeps running in the background and resumes after the app is closed.
- **Fuel:** log meals by photo (AI estimate, with a "Not right? tell me what it is" fix box), by describing them ("2 eggs and toast"), or manually. "Suggest meals for what's left today" uses diet rules and favourite foods. Undo after a delete. Resets at local midnight.
- **Progress:** weigh-ins with a chart, lift charts (pick 1 · workout, then 2 · exercise), editable workout history. (The weekly/monthly AI reviews were removed on 2026-10-21; old ones stay saved in people's data but aren't shown.)
- **Coach:** an AI chat that can answer questions or change the program (permanent change to one day, a whole new program, or a one-time change for the next session of a day). It also does nutrition targets, undo/restore, and reads all the user's logs. Replies stream in, typed out letter by letter.
- **You (Profile):** settings, notifications (scheduled reminders — workout, log food, weigh-in — each with its own time and repeat days, as many as you like; plus rest-alert and forgot-to-finish switches), subscription management, edit quiz answers, reset.
- **Paywall:** 7-day free trial, then Stripe subscription ($7.99/month or $59.99/year; promo codes allowed).
- **Under-18s** get a gentler plan by default (max 3 sets, no 1–5 rep work, higher calorie floor), and the AI tells them. They can ask for the standard plan.
- **Tester gate (pre-launch):** visitors see "Coming soon". Testers pick "Tester 1–15" and enter their own password. Each password works on up to 2 devices (browser plus the Home Screen app), then locks. My own password also still works. Set `DEV_GATE_ENABLED = false` in `src/DevGate.jsx` at launch.

## Tech stack

- **Frontend:** React 18 + Vite, built as a PWA with `vite-plugin-pwa` (service worker; `public/push-sw.js` handles push notifications). Nearly everything is in `src/App.jsx`. Charts use Recharts; icons use lucide-react.
- **Backend:** Vercel serverless functions in `/api` (Node). Vercel's Hobby plan allows at most **12 functions, and we're at 12**. A new endpoint means merging into an existing one or removing one. Test files `api/*.test.js` are excluded via `.vercelignore`.
- **Database and sign-in:** Supabase. Each user's whole app state (program, logs, chat, settings) is one JSON blob in table `app_state` (`user_id`, `state`, `updated_at`). Also: `profiles` (subscribed, trial_started_at, stripe_customer_id), `error_logs`, `exercise_gifs` (video cache), `exercise_alternatives` (cache), `ai_usage` (trial AI spending), `tester_devices`.
- **AI:** Anthropic `claude-sonnet-5` via `/api/claude` (the server holds the key, requires sign-in, and enforces model choice, a size cap, a per-account speed limit and the trial spending cap).
- **Payments:** Stripe Checkout plus a webhook (`/api/stripe-webhook`) that sets `profiles.subscribed`.
- **Push:** Web Push with VAPID keys (private key in the Vercel env `VAPID_PRIVATE_KEY`).
- **Vercel env vars:** ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, STRIPE_SECRET_KEY, STRIPE_PRICE_ID, STRIPE_PRICE_ID_YEARLY, STRIPE_WEBHOOK_SECRET, WORKOUTX_API_KEY, ADMIN_SYNC_SECRET, VAPID_PRIVATE_KEY, CRON_SECRET.

## File map

- `src/App.jsx`: the whole app (see "Where things are" below).
- `src/main.jsx`: entry point; wraps the app in `<DevGate><ErrorBoundary><App/>`.
- `src/DevGate.jsx`: "Coming soon" gate plus the tester list.
- `src/push.js`: notification permission, subscription, rest-alert request, clearing old rest alerts.
- `src/restChime.js`: rest-timer sound and vibration. `src/shareCard.js`: the workout share image.
- `src/supabaseClient.js`: Supabase client.
- `api/claude.js`: AI proxy (sign-in, speed limit, size cap, trial cap, streaming pass-through).
- `api/exercise-gif.js`: demo-video lookup (cache, then fuzzy local match, then WorkoutX). Equipment must match (a machine exercise never shows a cable or barbell video).
- `api/gif-proxy.js`: streams GIFs with the WorkoutX key.
- `api/exercise-alternatives.js`: AI swap suggestions (cached; forced structured answer; the app also filters by injury and equipment).
- `api/rest-alert.js`: waits until a rest ends, then pushes "Rest's up" (up to 15 minutes, in 4½-minute legs; skipped if the user watched it finish in the app).
- `api/push-cron.js`: every 5 minutes (Supabase pg_cron job `overload-reminders`, from supabase-migration-reminder-ticks.sql — set up and verified 2026-10-24; GitHub's hourly workflow still runs as a backup); sends each person's scheduled reminders (workout / food / weigh-in, at their chosen hour and days, their time zone) and the forgot-to-finish nudge. Triggered by GitHub Actions (`.github/workflows/push-cron.yml`, authenticated by GitHub's signed token) or by `CRON_SECRET`.
- `api/tester-unlock.js`: checks tester passwords and records devices.
- `api/create-checkout-session.js`, `api/create-portal-session.js`, `api/stripe-webhook.js`: Stripe (sign-in required).
- `api/admin-set-gif.js`, `api/sync-exercise-catalog.js`: admin tools behind `ADMIN_SYNC_SECRET`.
- `supabase-*.sql`: database setup and migrations (run in the Supabase SQL Editor).
- `evals/coach.eval.jsx` (47 live Coach scenarios), `evals/features.eval.jsx` (45 live checks of programs, meal estimates, suggestions and alternatives), `evals/run-all.sh`. They cost real API money; run them with my Anthropic key only when I ask.
- `ship.sh`: test, build, push, deploy, verify.

## Where things are in `src/App.jsx` (search by name; line numbers drift)

- **AI plumbing:** `claudeChat` (forced "respond" tool, streaming, 60s timeout, 402 → trial-limit message), `unwrapToolInput` (peels off a made-up wrapper key the model often adds), `parseJSONLoose`, `estimateCostCents`.
- **Coach:**
  - `sendCoachMessage` (inside `App`) is the whole send/apply flow. A plain "undo" message is handled without AI. `guardTextFor` merges a short follow-up with the original request.
  - `buildCoachStaticSystem` / `buildCoachStaticSystemFull` / `COACH_COMPACT_RULES`, plus the `COACH_*_RULES` constants. The rulebook is cached for 1 hour; the compact version is off (`COACH_PROMPT_VERSION = "full"`).
  - `buildCoachSystem` is the per-account context. Related: `coachDayContextText`, `coachLogSummary`, `foodPreferenceText` + `DIET_RULES`.
  - `sanitizeCoachResponse` contains the deterministic guards:
    - removes exercises that load a body part the message says hurts (`injuriesMentioned`, `withoutInjuryLoading`)
    - enforces "only dumbbells" / "bodyweight only", including Spanish (`equipmentAskedFor`, `usesOnly`)
    - rejects a program with the wrong number of days asked for (`daysAskedFor`)
    - applies the under-18 caps
    - finds a reply put in the wrong field (`coachReplyField`)
  - `resolveOverrideTarget` (+ `daysNamedIn`) decides which day a one-time change lands on: the named day, or the day whose muscles match.
  - `normalizeExerciseCount`, `padToMinimum`, `asksForShorter`, `programTrimNote` handle exercise counts. A one-time change keeps the day's length unless they ask for less, and program changes never cut below a day's current length.
  - `withUndoSnapshot` / `applyCoachUndo` / `isPlainUndoRequest`.
- **Programs:** `generateProgramWithRetry` (one retry if unusable), `acceptGeneratedProgram` (validates; removes injury-loading and wrong-equipment exercises), `buildProgramGenSystem`, `buildProgram` (rule-based fallback), `POOLS`, `INJURY_EXCLUDES`, `filterPool`, `loadsInjury`, `calcTargets`, `planSetsRest`, `isUnder18` / `gentlePlan`.
- **Food:**
  - `Fuel` component, `MEAL_TEXT_SYSTEM` / `MEAL_PHOTO_SYSTEM`, `cleanAiMeal`, `mealNameFromDescription`, `photoFixMessages`.
  - Suggestions: `buildMealSuggestionSystem`, `mealSuggestionUserMessage` (clamps negatives; "light options" once over target), `mealSuggestionsFrom` + `parseLooseList`.
  - `sanitizeMeal`, `mealNumber`, `UndoBar`.
- **Workout:** PR toast logic is in `toggleDone` inside `WorkoutSession` (uses `exercisePR` + `bestDoneSet`); `ExerciseDetailSheet` takes `todayLogged`. `startWorkout` (inside `App`; a saved workout untouched for 2+ hours asks "Did you forget to finish this one?" — `isStaleWorkout`, `finishStaleWorkout` saves it dated the day it was done), `resumeTiming` (the clock stops at the last action after 2 hours away), `WorkoutSession`, `RestTimer` (marks a rest "seen" when it finishes on screen), `ExerciseDetailSheet` (History & PR graph), `exerciseHistory`, `exercisePR`, `fetchExerciseGif`, `fetchSimilarExercises` (filters by injury and equipment), `GIF_CACHE_VERSION` / `withoutEquipmentGifs`.
- **Saving and sync:**
  - `persist` (inside `App`; logs any shrink of meals, weigh-ins or workouts to `error_logs`), `saveState` (queued writes; refreshes an expired sign-in and retries), `loadState`, `fetchNewerState` (picks up another device's saves when the app returns to the front, never over unsaved local changes).
  - Pending-sync flags, `writeLocalState`, `isAuthError`.
  - The yellow banner says "Offline" only when the phone really is offline; otherwise "still syncing".
- **Quiz:** `QUIZ_STEPS` (age 13–90 and weight 60–500 enforced via `quizNumberProblem`), `Onboarding`, `QuizEditor`.
- **Notifications:** `REMINDER_TYPES`, `reminderSchedules` (same function in api/push-cron.js — change both), `newReminder`, `ReminderList` (used on the You page and in the quiz), `NotificationSettings`, `NotificationPrompt`, `setReminderSchedules` (inside `App`). Server: `scheduledFor`, `dueFor` in api/push-cron.js.
- **Other:** `ProfileTab`, `Progress` (weigh-in validation 60–700 lb), `WorkoutHistoryEditor`, `ErrorBoundary`.

## Things I (the owner) still have to do

(Steps 1–3 were done on 2026-10-14; step 4 too — the reminders file is in GitHub and a manual run succeeded.)

1. **Supabase SQL Editor:** run `supabase-migration-ai-usage.sql` (turns on the server-side trial AI cap; make sure my own account has `subscribed = true` in `profiles`, or I'll hit the cap while testing).
2. **Supabase SQL Editor:** run `supabase-migration-tester-devices.sql` (turns on the tester device lock). To free a tester's devices: `delete from public.tester_devices where tester = 3;`.
3. **GitHub:** add `.github/workflows/push-cron.yml` through the website (Add file → Create new file; paste the contents). My saved GitHub login can't push workflow files. Without it, the 6pm workout reminders never send.
4. **Anthropic console:** delete the API key I pasted into the last chat.
5. **At launch:** set `DEV_GATE_ENABLED = false` in `src/DevGate.jsx`.

## Known limits / ideas not done

- The meal-photo AI wasn't tested against real photos (no test images); text descriptions were tested thoroughly.
- The compact Coach rulebook (about 15% cheaper) is built but switched off; it needs another live comparison before switching.
- iPhone push only works once the app is added to the Home Screen (iOS 16.4+). Real delivery hasn't been tested on a phone yet.
- At the 12-function Vercel limit.
- Possible future work: Apple Watch/Garmin sync, streak/PR badges, a server-side check before writes (true conflict-proof multi-device saving).

## What happened in the last session (most recent first)

- 2026-11-05: (1) Meals "just say meal with no numbers" / fish-burger fix came back as "Fish" with no numbers: the respond tool had an empty schema, so the cheap model sometimes used other field names or text numbers. `claudeChat({ schema })` now lets a caller require a shape; every meal estimate passes `MEAL_SCHEMA` (name, cal, protein, carb, fat, note); `cleanAiMeal` also reads calories/carbohydrates/fats/protein_g, nutrition/macros sections and "450 kcal" (`mealNumber`); `runMealJob` retries an answer with no calories once on the main model, then shows an error (never an empty card). Photo fixes (`photoFixMessages`) say to keep the photo's portions and name the whole meal; the fix's fallback name is the previous estimate's (`prevName`); the card says "Re-checked from your photo, with your correction". The meal name on the review card is a wrapping textarea so long names show in full. (2) Rest timer: −15s button (`onSubtract`, never past now); when done the bar turns green and pulses ("REST'S UP — NEXT SET"); api/rest-alert.js sends up to two follow-up buzzes (`FOLLOW_UPS_MS` 20s, 50s) while the rest is still current and unseen, and the app marks the rest seen when it's opened after the rest ended (LEG_MS now 220s so it all fits in 300s). (3) Progress → All workouts: muscle groups fold up (one open), picking an exercise scrolls its graph into view. (4) Asked for iPhone Live Activities: not possible for a web app (needs a native iOS app with ActivityKit) — revisit if the app goes to the App Store.
- 2026-11-06: (1) "Why is leg extension in Other?": Progress → All workouts now sorts with `progressMuscleFor(name)` (Progress only; the shared `inferMuscleGroup` is unchanged): leg words first (quad, hamstring — which the shared guesser called biceps via "curl" — hip thrust, adductor, calf, RDL…), then shoulders/back words, then `inferMuscleGroup`, then broad words (chest/pec, bicep, tricep, abs…). (2) Rest timer "still isn't obvious / I don't notice the buzz" (iPhone web apps can't vibrate at all; ringer off mutes web sound): when rest ends, a flashing green frame around the whole screen plus a big tappable "REST'S UP — NEXT SET" banner at the top (tap = Continue); chime is louder (gain 0.6) and plays 3 times (~2s); lock-screen follow-ups now at 10/25/45s (`FOLLOW_UPS_MS`). (3) The bar is two rows (ring, label, sound button / −15s, +15s, Skip) — on one row the RESTING label ran into the sound button. Owner also said "something I don't like about the way Progress is set up" — asked what; not changed yet.
- 2026-11-06 (later): Owner: "get rid of the green after the rest — I'm saying it doesn't BUZZ enough" and "get rid of the 'rest ended Ns ago' buzzes, they go off mid-set". Rest end is back to the normal dark bar (no green, no pulse, no full-screen frame/banner; two-row layout kept). api/rest-alert.js: `FOLLOW_UPS_MS` removed; instead `SECOND_BUZZ_MS` = 3000 sends one more "Next set 💪" 3s after "Rest's up" (skipped if the rest was seen/ended meanwhile). The louder 3x chime stays. Progress → All workouts: when an exercise appears in more than one workout, `historyByWorkout` gives each workout its own colored line (`DAY_LINE_COLORS`) and a "By workout" row: workout name · rep target (from the logged exercise's `reps`), first → latest, change. `exerciseHistory` entries now carry `day` and `target`. Still waiting to hear what else the owner dislikes about Progress.
- 2026-11-16: Big round from an owner list. (1) Find alternative: the AI lookup's filtered result REPLACED the quick list (Renegade Row → Dumbbell Shrug showed then vanished, Try again looped); now AI picks go first and the quick ones stay; empty state says "No ready-made swap…" with an "Ask the Coach for other options" button. (2) Rest: ONE notification only — title "⏰ REST'S UP — GO! 💪", body names the next set (`nextSetLabel`), `loud: true` → push-sw adds requireInteraction/vibrate/renotify (Android/desktop; iPhone ignores). SECOND_BUZZ removed. Rest sends are now recorded in push_sent as `rest:<endAt>` and refusals in error_logs (push-failed). (3) One-time changes: `oneTimeChangeLines` + `OneTimeChangeSheet` ("what changed" + Revert to original), opened from the Home card pill, the Train badge ("ONE-TIME CHANGE · SEE WHAT") and the workout header ("CHANGED FOR TODAY ONLY · SEE WHAT"); reverting mid-workout autosaves, clears the override and remounts the session (`session.key`) so mergeResumedSets keeps done sets. (4) Coach: `coachChangeNote(..., openDayIndex)` says "Changed the X workout you have open, for today only" vs "One-time change to your next X workout"; `coachReplyText` strips AI-copied "…saved to your program" sentences (the note was appearing twice); `resolveOverrideTarget` no longer forces a named day when the message points away from it (after/before/not/instead of…) or the AI reply names its own pick ("whatever day after leg day" landed on Legs); `openWorkoutDetail` tells the Coach minutes in + sets done per exercise, plus a rule that time already spent counts; PLAIN WORDS rule (no DOMS/intercostal/RPE…); request timeout 60→100s, api/claude.js maxDuration 60→110. (5) Meal photos: MEAL_PHOTO_SYSTEM estimates the amount actually in the photo (partly eaten = what's left); photo/fix requests include today's logged meals (`todaysMealsLine`) so leftovers are judged as a fraction. (6) Cost: COACH_API_HISTORY_LIMIT 30→16 (history was the biggest uncached input). (7) Reminders: You → Notifications → "What was sent recently?" (`ReminderHistory`, rest-alert.js `{history:true}` → push_sent + push-failed error_logs, last 3 days). Likely remaining cause outside the app: iOS Scheduled Summary / Deliver Quietly for Overload — told the owner to check. (8) Food logging: `QuickRelog` "Log again — one tap" chips (meals eaten on 2+ days in the last 3 weeks, not already logged today) on Home's fuel card and Fuel; notification taps deep-link (`?go=fuel|progress|home`, SW postMessage to an open app, `goTabFrom`), food reminder text says tap → snap a photo. push-sw is v=5.
- 2026-11-30: Owner: rest alert "isn't aggressive enough on silent mode — I notice it but barely" (iPhone on silent = one short tap per notification; web apps can't change that). api/rest-alert.js now sends the same rest notification `BUZZ_COUNT` = 3 times `BUZZ_GAP_MS` = 2s apart, re-checking between sends that the rest is still current and unseen; push-sw closes the previous one, so it's one notification on screen and three taps. src/restChime.js `iosHapticTap` (toggles a hidden `<input type=checkbox switch>` — iOS 18+ gives a system haptic) fired in a burst (`HAPTIC_BURST_MS`) by `buzzRestDone` when the countdown hits zero with the app open; no longer tied to the sound mute. Untested on a real iPhone. Owner asked whether a native app could do better: yes — Time Sensitive notifications, Live Activities, on-device scheduled alerts, Core Haptics in the foreground.
- 2026-10-29: the owner's 7:00am weigh-in + 7:00am food reminders didn't arrive two days running while the lone 5:00pm food one always did — push_sent showed all sent at 07:00:01 and accepted, no refusals; the pair went to the phone in the same second. `combineReminders` (api/push-cron.js) now sends reminders due together as ONE notification ("Time to weigh in and log your food ⏰", both bodies, every key marked sent). New "Send a test notification" button (You → Notifications): links this phone (`linkThisPhone`), then `requestTestNotification` → /api/rest-alert with `{ test: true, delaySeconds: 10 }` (signed-in only; no new serverless function — still 12).
- 2026-10-28: (1) Notifications "show up but only sometimes buzz" (rest, weigh-in, food): every notification of a kind shared one tag, and on iPhone one that replaces a same-tag notification is shown silently (Safari ignores `renotify`). public/push-sw.js (imported as `push-sw.js?v=3`) now gives each its own tag `<kind>:<time>` and closes older ones of the same kind itself; `clearNotifications` matches by kind prefix. (Correction to the 2026-10-27 entry: the tester's complaint was rest alerts, not the workout reminder — the skip-rule removal still stands.) (2) Whole-workout notes: `WorkoutNoteBox` at the top of a workout; draft kept in `state.workoutNoteDraft` {dayIdx, text} (survives closing the app), saved as `note` on the logged workout when finished, cleared on finish/discard; shown next time on that workout ("Last time (date): …"), in workout history, and in History & PR's "Last time". (3) Removed "You can leave this screen — it keeps going" from the meal-estimate spinner.
- 2026-10-27 (later): reminders "inconsistent" for a tester — the data showed their 6pm workout reminder skipped Sat/Sun because a "this week's sessions are done" rule (3 workouts in the last 7 days) switched it off; that rule is removed (still skipped if already trained that day). Also the service worker (public/push-sw.js, now imported as `push-sw.js?v=2` so phones refetch it) and `clearNotifications` only close notifications whose tag really matches — if a phone ignores the tag filter, a 7am food reminder could otherwise close the 7am weigh-in one (src/push-sw.test.js proves it).
- 2026-10-27: (1) Progress → Exercise progress: first tab "All workouts" (every exercise once, grouped by muscle: `exercisesByMuscle`, graph across every workout); each workout tab's graph is only that workout (`exerciseHistory(logs, name, group)`); one-time versions are logged with `oneTime: true` and get their own tab "<Day> · one-time" (`workoutGroupName`; older ones can't be told apart). (2) History & PR in a workout: "Last time on <day>" uses that workout (`ExerciseDetailSheet` gets `dayName`); the graph is labelled "all workouts". (3) Rest ding (tester: "inconsistent"): src/restChime.js now wakes the sound from any non-running state (iPhone uses "interrupted" after calls/videos/app switches — only "suspended" was handled), replaces a closed one, re-sets the chime for the time left when the app comes back, and `buzzRestDone` plays it if it was asleep at the end. Silent switch and the rest bar's bell (stays muted once tapped) still silence it. (4) Reminders: logs show all sent on time and accepted by Apple; the owner's phone shows Do Not Disturb/Focus on, which silences them. Added: the app re-links the phone (`currentPushSubscription`) and updates the time zone every open; api/push-cron.js records refused sends in error_logs (context.type "push-failed", with status codes).
- 2026-10-26: (1) Reminders "only happen sometimes": the logs (push_sent, net._http_response) showed every reminder sent on time and accepted by Apple, so the loss was on delivery — reminders were sent at normal urgency (Apple may hold those back on an idle phone) while rest alerts, which always arrived, were high. api/push-cron.js now sends `urgency: "high"` too. (Also check the phone's Focus/Sleep mode allows Overload.) (2) Reminders clear off the phone once done: `clearNotifications(...tags)` in src/push.js — weigh-in on `addWeight`, food on `addMeal` (today), workout reminder/idle on finish, idle on new rest; plus an App effect clears weighin/reminder whenever today's weigh-in/workout exists (done on another device). (3) Meal estimates keep going: `runMealJob` / `resumeMealJob` / `useMealJob` (one job per user, in memory + localStorage `overload_meal_job_<userId>`) — the Fuel screen only shows it; switching tabs doesn't cancel it, a request killed by backgrounding is retried once, and one still "running" when the app reopens is started again (under an hour old). A bar on other tabs says "Estimating your meal…" / "ready — tap to review and save".
- Workout fixes (2026-10-24): (1) "Last time" pre-fill and the purple "Last time" line now both come from `exerciseLastSession(logs, name, dayName)` — the last time that exercise was done on THIS workout day (any day only as a fallback), checked-off sets only (old logs without checkmarks still count). (2) Coach day edits: `ensureVideoExercises` never swaps an exercise already in their program (their own no-video picks stay); `dayChangeNote` appends "(What actually changed: …)" when the reply doesn't name everything really added/removed (real case: said Hammer Curl, added Incline Curl). (3) The rest timer is part of the workout footer above Finish (no longer floating over Finish/Discard and the last sets); header/footer have touch-action none and the list has overscroll containment, so swiping no longer drags the screen on iPhone. (4) No-video messages: "you added this exercise yourself" for custom names; "isn't in our video library — Find alternative" for confirmed misses. Notifications: verified the 5-minute ticks return 200; the 5:42pm reminder that day was GitHub's backup run, not the app being opened.
- Reminders on time (2026-10-24): real report "log food reminder didn't work at 5" — GitHub's "hourly" schedule was really running about every 5 hours (the 5pm check ran at 4:59:48pm). Now Supabase's own scheduler (pg_cron + pg_net, job `overload-reminders`) calls /api/push-cron every 5 minutes with a one-time ticket it writes to `cron_ticks` (only the server can read it; `useTick` uses it up) — no shared password. `push_sent` is now created (same SQL file) and is required for ticks; the forgot-to-finish nudge is recorded too (`idle:<savedAt>`) so it's sent once. Check it in Supabase: `select * from net._http_response order by created desc limit 5;` should show 200s. GitHub pushes now go through GitHub CLI (owner signed in with a device code; the old token was deleted).
- Scheduled reminders (2026-10-21): people add as many workout, "log food" and weigh-in reminders as they like, each with its own hour and repeat days (day chips + Every day / Weekdays / Weekends), saved as `state.push.schedules` = [{ id, type, hour, days }]. Old accounts' single 6pm workout reminder and weigh-in time carry over automatically (ids "reminder"/"weighin", so nothing double-sends) until their first edit. Food reminders say how many calories are logged so far; workout ones still skip days already trained. If a late hourly run finds two of the same type due, one notification goes out and both are marked sent. The quiz's last step is now "Set up your reminders" (same editor, plus rest alerts / forgot-to-finish), with a "Set up later (You page → Notifications)" link. Weekly/monthly check-ins removed: no quiz step, no toggles, no Progress section or Home banner, no AI calls; old saved reviews are left in the data.
- Graphs no longer cut off the last date (`CHART_MARGIN`); Progress lift charts are now "1 · Workout" tabs then a "2 · Exercise" list with a titled graph.
- "Next day" everywhere (Home, Coach, reminders) is now the day after the one trained most recently (`nextDayIndexFor` in App.jsx, `nextDayIndex` in api/push-cron.js), not total-workouts-modulo-days (which drifted when days were done out of order).
- Reminders survive GitHub skipping runs (only ~40 of ~140 hourly runs happened in 6 days): with the `push_sent` table (supabase-migration-push-sent.sql), a reminder goes out on the first run anywhere in its window (workout 6–11pm, weigh-in hour +4) and is recorded so it's never sent twice; without the table, exact hour only. Workout reminders can be limited to chosen weekdays (`push.reminderDays`, day picker on the You page).
- Coach rule: it can't see which exercises have videos — it uses exactly the exercise/variation asked for ("Machine Seated Calf Raise") and never claims one has no video (real report: it renamed to "Calf Raise" and said there was no video).
- Coach model split (2026-10-20): `coachUsesLightModel(message, profile, chat)` sends plain questions/chat to `LIGHT_MODEL` (Haiku) and anything that could change the program, days, calories or targets, anything about pain/injury, food questions when they have a diet rule, and short answers to the Coach's own question to `claude-sonnet-5`. Safety net in `sendCoachMessage`: if the Haiku answer would make a change, it's discarded and Sonnet is asked. Live test: 23/24 for 23.6¢. Haiku alone on the Coach was tested and rejected (meat to a vegetarian, guessed days).
- Meal ideas are filtered against diet rules in code (`breaksDiet`, `DIET_BANS`, inside `mealSuggestionsFrom(parsed, profile)`), whichever model wrote them.
- Video swap picks the closest match (word overlap, minus a penalty for repeating a movement the day already has); "Reverse Flye" counts as a rear-delt fly.
- `usesOnly(name, "dumbbell")` treats barbell-by-default lifts (overhead press, bench press, deadlift, back/front squat, hip thrust…) as not dumbbell unless the name says dumbbell/goblet/kettlebell.
- AI cost cuts (2026-10-17): (1) meal estimates/photos/photo fixes, meal ideas, reviews and exercise alternatives use the cheaper `claude-haiku-5-5` (`LIGHT_MODEL`, ~1/20th the price); the server allows only `MODEL` or `LIGHT_MODEL` and retries a refused cheap call on `MODEL`. Coach and program building stay on `claude-sonnet-5`. (2) Subscribers have a fair-use limit of 25¢/day (`SUBSCRIBER_DAILY_CAP_CENTS` in api/claude.js; 402 `daily-ai-limit` → `DAILY_LIMIT_MESSAGE`); trial stays 15¢/day, 75¢/month; emails in the Vercel env `UNCAPPED_EMAILS` (the owner) are never capped. (3) Coach uses the compact rulebook (`COACH_PROMPT_VERSION = "compact"`; set "full" to go back) — kept in sync with the newest rules.
- iPhone: the tab bar and Resume bar no longer move when scrolling — on phones the page scrolls inside `.app-main` and `.app-shell` is fixed (CSS in `SHELL_CSS`; desktop unchanged).
- Workout screen: the X is now a down arrow ("Minimize workout") that saves and tucks the workout away (Resume bar brings it back); "Discard workout" sits under Finish (still a 2-step confirm). The old exit menu is gone.
- Tap the workout clock to set the time (`onAdjustTime` → `adjustWorkoutTime` in App).
- Notes per exercise ("Note for next time"), shown every time that exercise comes round until cleared: `state.exerciseNotes[normalizeGifKey(name)]`, props `notes`/`onSaveNote` on `WorkoutSession`.
- Progress: lift progress is grouped by workout day (day chips → exercise chips → graph); same exercise under different names merged: `exerciseGroupsByDay`, `ExerciseProgress`.
- PR toast also fires when a checked-off set is corrected to a new best (`checkForPR` in `WorkoutSession`, called from `toggleDone` and `updateSet`).
- Notifications: 4 kinds, each with its own switch on the You page (`NOTIFICATION_KINDS`): workout reminders (6pm), rest alerts, weigh-in reminder (hour picker, `push.weighInHour`, default 8am), and "Forgot to finish?" (a workout quiet for 40–100 min gets one nudge). Server: `weighInFor`, `idleWorkoutFor`, `notificationsFor` in api/push-cron.js. New last quiz step "Which notifications do you want?" (`profile.notifications`); after onboarding a Home card (`NotificationPrompt`) turns them on with one tap (phones need a tap for the permission prompt).
- In-workout PR toast now also has to beat sets done earlier in the same workout (40x10 then 40x7 both said "new PR"). `bestDoneSet`.
- History & PR: the graph always shows (it needed 2+ past sessions before), today's best checked-off set is added as "Today", and a rep tie goes to the bigger set (30x10/30x12 showed PR 30x10). History only counts checked-off sets.
- Every exercise the Coach adds must have a demo video: `ensureVideoExercises` (in `sanitizeCoachResponse`) swaps any new exercise that isn't on the video-confirmed list (`POOLS`), hasn't got a found video in `gifCache`, isn't already in their program, and wasn't asked for by name — for a same-muscle, right-equipment exercise, preferring a different movement than the day already has. The reply says what was swapped.
- "Chest-Supported Row" removed from the dumbbell pool (no video; same movement as Dumbbell Row) → "Dumbbell Shrug"; Coach rules now say one row variation per day.
- The swap picker uses the equipment the WORKOUT uses (`impliedEquipment`), not just the profile — a day switched to dumbbells no longer offers machine swaps; saved alternatives are filtered the same way.
- SETUP-GUIDE.md added (owner's plain-English setup and workflow).
- A workout left open for hours now asks: finish & save it (with its real time, dated the day it was done), keep going, or discard (two taps). Real report: left open a whole day, showed 45 min, and would have been filed under the wrong day.
- The 6pm reminders GitHub file is added and verified (manual run: Success). Owner steps 1–4 below are done except deleting the pasted API key.
- **Live AI test marathon** (about $5 of API credit). Found and fixed:
  - Half of AI-built programs were being thrown away for the generic fallback, because the AI wrapped them in an extra key (now unwrapped everywhere).
  - Programs ignored injuries.
  - Meal suggestions failed when over calories, or when the list arrived as text.
  - Exercise alternatives failed about a third of the time.
  - Coach program changes cut exercises nobody asked to remove.
  - A profile with "no injuries" plus a sore knee mentioned in chat skipped the injury filter.
  - Under-18 limits weren't enforced on Coach changes.
  - Spanish requests weren't understood; a short follow-up lost the original request.
  - Final results: Coach 47/47 scenarios after fixes; other AI features 42–45/45 (the rest were test strictness).
- 15 tester passwords with a device lock.
- False "Offline" banner fixed (it was an expired sign-in, not the connection).
- One rest notification at a time; no alert if you watched the rest finish; old alerts cleared when you check off the next set.
- Demo videos must match equipment (machine lateral raise was showing a cable one); old wrong links are re-checked.
- A one-time change goes on the day you name, or the day its exercises belong to (a dumbbell Pull change had landed on Push).
- History & PR is now a line graph.
- Photo estimates can be corrected ("greek yogurt, not sour cream"); meal names are editable.
- Checkout requires sign-in.
- Coach replies type out letter by letter.
- Server-side trial AI spending cap.
- Earlier: workout reminders and rest alerts via push; two-device data protection; undo for deleted meals and weigh-ins; quiz/weigh-in validation; midnight rollover; empty-workout confirm; message size and speed limits; diet rules spelled out (vegetarian was getting meat); plain "undo" without AI; sore-body-part guard; dumbbell-only guard.

When I next message you, just continue from here.
