# SENTINEL

**A personal cybersecurity app for iPhone.** SENTINEL gives you a transparent security score you can audit, prioritised and explained recommendations, breach and website checks against real public services, device and account checklists, and interactive training on phishing and scams. Everything you enter is encrypted on your phone.

Built with Expo SDK 58, React Native 0.88, TypeScript and Expo Router. It runs in **Expo Go**, so you don't need Xcode or a Mac.

> SENTINEL is honest about what an iPhone app can and can't do. It **cannot** scan other apps, your network, the whole operating system or "the internet". Anything it can't verify is a manual check you confirm yourself, and the app labels it that way everywhere.

---

## Contents

1. [What's in the app](#whats-in-the-app)
2. [Run it on your iPhone](#run-it-on-your-iphone)
3. [Integrations and API keys](#integrations-and-api-keys)
4. [Architecture](#architecture)
5. [How the score works](#how-the-score-works)
6. [Security and privacy design](#security-and-privacy-design)
7. [Dependencies](#dependencies)
8. [Testing](#testing)
9. [Known limitations](#known-limitations)
10. [Future work](#future-work)

---

## What's in the app

| Tab / area | What it does |
|---|---|
| **Home** | Score gauge with band and coverage, a plain-language posture summary, the change since your last snapshot, priority actions, category overview, recent activity. Links to **Recommendations** (filterable, with dismissed and snoozed items) and **Progress** (score history chart you can tap to inspect, what changed and why, resolved issues, timeline). |
| **Exposure** | Email breach monitoring through real breach databases (only the address is sent, never a password), website and link reputation checks, an email-domain (SPF/DMARC/DNSSEC) check, a feed of recently disclosed breaches with a data-class guide, and a digital-footprint checklist. |
| **Devices** | Inventory of your devices. On this iPhone the app checks automatically whether a passcode or Face ID / Touch ID is set, the iOS version against Apple's latest release, and runs a jailbreak heuristic. Every other control (updates, encryption, Find My, backups, router settings…) is a guided manual check with per-platform steps. Also a lost-device plan and per-device history. |
| **Accounts** | Your important accounts with category, importance, two-step method, password-manager use, recovery and last review. Each account is assessed. **No passwords are ever stored.** |
| **Learn** | 12 lessons (phishing, social engineering, passwords, 2FA and passkeys, breaches, browser, home network, public Wi-Fi, malware, privacy, digital footprint, scams), each with a quiz. Also 5 interactive simulations (a smishing set, a simulated suspicious inbox, a "bank fraud team" phone call, spot-the-real-link, chat scams), with clues and the best action explained for each round. |
| **Sentinel Intelligence** | An assistant. When the backend is configured, answers come from Claude, grounded in a minimised summary of your data, and only if you allow it (you can preview exactly what is sent). Without a backend it runs as a clearly labelled **offline guidance engine**, not AI: curated answers combined with your own data. |
| **Tools** | Passphrase generator (EFF wordlist, cryptographically secure randomness), on-device password strength tester, two-step / passkey planner, phishing message analyzer, website check, email-domain check, personal action plan, and checklists for email security, privacy settings, incident preparation and digital footprint. |
| **Settings** | Profile, theme (system/light/dark), haptics, **App Lock** (Face ID / passcode), privacy shield in the app switcher, local reminders (monthly review and breach re-check), data-sharing consents, demo mode, export your data, erase everything. Also **How scoring works** (every control and point, live) and **Data sources** (every external service, what it receives, and whether it's configured). |

**Demonstration mode.** "Explore with sample data" loads a fictional person's workspace, labelled on every screen and kept separate from your own data. Breach checks and reminders are disabled while it's active.

---

## Run it on your iPhone

You need the free **Expo Go** app from the App Store and somewhere to run the development server. That can be a computer, or a cloud machine you control from your phone's browser.

### Option A: GitHub Codespaces (no computer needed)

1. On your iPhone, open this repository on github.com and choose **Code › Codespaces › Create codespace** on the `claude/relaxed-euler-z4dz76` branch (or `main` after merging). It opens VS Code in Safari.
2. In the Codespace terminal:
   ```bash
   npm install
   npx expo start --tunnel
   ```
   `--tunnel` makes the dev server reachable from your phone over the internet. Accept the prompt to install `@expo/ngrok` if asked.
3. A QR code appears in the terminal. Scan it with the iPhone **Camera** app, which opens SENTINEL in Expo Go. If the QR code is hard to scan, copy the `exp://…` URL that's printed and open it in Safari.
4. Optional: to turn on Sentinel Intelligence or the keyed integrations, create a `.env` file (copy `.env.example`) and add keys **before** running `npx expo start`. The API routes run inside the dev server, so the keys stay in the Codespace and never reach your phone.

### Option B: Your own computer

```bash
git clone <this repo> && cd Sentinel-
git checkout claude/relaxed-euler-z4dz76
npm install
cp .env.example .env      # optional: add keys
npx expo start            # same Wi-Fi as your phone, or add --tunnel
```

Scan the QR code with the iPhone camera.

### Option C: A standalone install (later)

To install SENTINEL without a running dev server, deploy the API routes with EAS Hosting and build with EAS:

```bash
npx eas-cli@latest login
# server-side keys (never use EXPO_PUBLIC_ for these)
npx eas-cli@latest env:create --environment production   # ANTHROPIC_API_KEY, HIBP_API_KEY, GOOGLE_SAFE_BROWSING_API_KEY
npx expo export --platform web
npx eas-cli@latest deploy --environment production --prod
# put the deployed URL in .env.local as EXPO_PUBLIC_SENTINEL_API_URL, then:
npx eas-cli@latest build --platform ios --profile preview
```

An iOS build that installs on a physical iPhone needs an Apple Developer account. Before building, change `ios.bundleIdentifier` in `app.json` (currently the placeholder `com.example.sentinel`). Docs: [EAS Hosting](https://docs.expo.dev/eas/hosting/introduction/), [environment variables](https://docs.expo.dev/eas/hosting/environment-variables/), [EAS Build](https://docs.expo.dev/build/introduction/).

### First launch

Onboarding covers the privacy promise and what SENTINEL can and can't see, then lets you choose **Set up my workspace** (optionally running the device checks right away) or **Explore with sample data first**.

---

## Integrations and API keys

| Purpose | Provider and API | Key? | Free tier | How it's called | Status |
|---|---|---|---|---|---|
| Email breach lookup (default) | [XposedOrNot](https://xposedornot.com) `GET /v1/breach-analytics?email=` | No | Free | Directly from the device, after a one-time consent | Implemented; endpoint verified during development |
| Email breach lookup (preferred) | [Have I Been Pwned v3](https://haveibeenpwned.com/API/v3) `breachedaccount` | **`HIBP_API_KEY`** | Paid key | Through `/api/breach`. Used automatically when the backend reports it's configured; falls back to XposedOrNot | Implemented; validation and no-key paths tested, not tested with a live key |
| Recent breach feed | HIBP `GET /api/v3/breaches` | No | Free | Directly | Implemented; verified |
| Domain age and status | [RDAP](https://about.rdap.org) via `rdap.org` | No | Free | Directly | Implemented; verified |
| DNS, SPF, DMARC, DNSSEC | Cloudflare DNS over HTTPS (JSON) | No | Free | Directly | Implemented; verified |
| Known phishing and malware URLs | [Google Safe Browsing v4](https://developers.google.com/safe-browsing/v4) Lookup | **`GOOGLE_SAFE_BROWSING_API_KEY`** | Free, non-commercial | Through `/api/url-check` | Implemented; not tested with a live key. Use the Web Risk API for commercial use. |
| Latest iOS version per model | Apple `gdmf.apple.com/v2/pmv` | No | Public | Directly | Implemented defensively, **untested** (see limitations). Falls back to "unavailable", which never counts against you. |
| Sentinel Intelligence | [Anthropic Claude](https://docs.anthropic.com) Messages API, model `claude-opus-5-5`, through the official `@anthropic-ai/sdk` | **`ANTHROPIC_API_KEY`** | Pay-as-you-go | Through `/api/assistant` | Implemented; not tested with a live key. Without a key the app uses the offline guidance engine. |

**About the assistant backend:** `src/server/assistant.ts` uses low effort for quick chat replies, caches the system prompt, and enables **server-side refusal fallbacks** (`fallbacks: "default"` with the `server-side-fallback-2026-07-01` beta). If the primary model declines a request on policy grounds, the API retries on the default fallback model within the same call. The route validates input size and alternation, rate-limits per IP, handles refusals and typed SDK errors, and never logs message content.

**Deliberately not used:** Pwned Passwords. SENTINEL never collects passwords for breach checks, not even hashed prefixes. The password tester runs locally only.

`GET /api/status` reports only booleans for which integrations are configured. It never returns keys.

---

## Architecture

```
src/
  app/                      Expo Router: every file is a screen
    _layout.tsx             Root: hydration, theme, App Lock gate, protected stacks
    onboarding.tsx
    (tabs)/                 Native bottom tabs, each with its own stack
      (home)/  exposure/  devices/  accounts/  learn/
    account-form.tsx, device-form.tsx, assistant.tsx      (modals)
    recommendation/[id].tsx, checklist/[id].tsx
    tools/                  passphrase, password, two-factor, phishing, plan, email-domain
    settings/               index, methodology, integrations
    api/                    Server routes: status, breach, url-check, assistant (+api.ts)
  engine/                   Security Intelligence Engine (pure TypeScript)
    checks/                 accounts, devices, exposure, privacy (one module each)
    index.ts                assess(): controls → category scores → overall, recommendations
    history.ts, summary.ts, hooks.ts
  store/                    Zustand store, encrypted persistence, demo workspace
  services/                 Network integrations (breach, domain intel, device probe, backend, assistant, notifications)
  server/                   Server-only helpers (assistant prompt and client, rate limit, validation)
  lib/                      Pure utilities (validation, dates, password estimator, passphrase, message analyzer, guidance engine)
  data/                     Catalogs, checklists, lessons, scenarios, EFF wordlist
  components/               UI kit (ui/), score visualisations, app lock, rich text
  theme/                    Design tokens, light and dark palettes
scripts/engine-tests.ts     Unit tests
```

**Extending the engine:** add a `SecurityCheck` module in `src/engine/checks/` and register it in `CHECKS` in `src/engine/index.ts`. A check returns *controls* (scored practices) and *recommendations* (each with category, severity, explanation, evidence source, confidence, action steps and route, and linked control ids).

---

## How the score works

The same explanation is shown in the app under **Settings › How scoring works**, together with a live, line-by-line breakdown of your own controls.

1. Each practice is a **control** worth points. Partial measures earn partial credit: for two-step verification, a passkey or security key earns 100%, an authenticator app 87.5%, SMS 50%, an email code 37.5%, and none 0%.
2. Account controls are multiplied by importance: critical ×3, high ×2, standard ×1.
3. **"Not sure" is neutral.** An unanswered control is worth 0 of 0 points. It lowers *coverage*, not the score. A missing record (for example, "last reviewed: unknown") is treated as unknown, not as a failure.
4. Category weights: Accounts 35%, Devices 25%, Breach exposure 20%, Privacy & preparedness 20%. Categories with no data are left out and the weights are rescaled.
5. Only real changes move the score. Lessons, streaks and time in the app never do.
6. With little evidence (fewer than 8 answered controls, under 30% coverage, or only one category), the score is labelled **Early estimate** in a neutral colour instead of Strong, Good, Fair or Needs attention.

Bands: 85–100 Strong · 70–84 Good · 45–69 Fair · 0–44 Needs attention.

Every recommendation states its **evidence source**: *verified* (checked on the device or returned by a named service), *user-reported*, *estimated* (for example, an iPhone with a passcode is encrypted by design), or *unavailable*. It also states its confidence and the estimated points it would add. Severity isn't inflated. For example, missing 2FA escalates to *critical* only when the account's login email also appears in an unaddressed breach that exposed passwords.

---

## Security and privacy design

- **Encrypted local storage.** All app data is one JSON document encrypted with AES-256-GCM (`expo-crypto`). The key is generated on the device and stored in the iOS Keychain (`expo-secure-store`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`). It never leaves the device and isn't included in backups to other devices. The ciphertext lives in the app's document directory. If decryption fails, the app shows a recovery screen instead of silently overwriting data.
- **No account passwords, ever.** Forms warn against entering them. The password tester keeps input in memory only, with secure entry and autofill disabled.
- **Network only on request.** Each lookup starts from an explicit action and says which service it contacts. Breach lookups ask for consent first. HTTPS only.
- **No secrets in the client.** Keys live only in server environment variables read by the API routes. `EXPO_PUBLIC_` is used only for the public backend URL.
- **AI data minimisation.** The assistant summary excludes notes, login names, device names and full email addresses (they're masked). Sharing it is opt-in, and you can preview it in the assistant. Conversations aren't saved.
- **App Lock and privacy shield.** Face ID or Touch ID or the passcode is required on launch and after 60 seconds in the background. App contents are hidden in the app switcher.
- **Input validation** on every form and API route (size limits, email and URL parsing, control-character stripping). The API routes have per-IP rate limits.
- **Logging.** Client logging is development-only and redacts emails and long numbers. Server logs record event names and status codes only.
- **User control.** You can export everything as JSON or erase all data and the encryption key in one step.
- **No offensive capability.** No scanning of other systems, no credential collection, no exploit code. Practice scenarios are inert simulations with fictional organisations; their links are rendered as text.

---

## Dependencies

All Expo packages were added with `npx expo install` for SDK-compatible versions. `npx expo-doctor` passes 20/20 checks.

| Package | Why |
|---|---|
| `expo-router` | File-based navigation, native tabs, API routes (backend) |
| `expo-secure-store` | Keychain storage for the vault encryption key |
| `expo-crypto` | AES-256-GCM encryption, CSPRNG for passphrases and ids |
| `expo-file-system` | Encrypted vault file |
| `expo-local-authentication` | App Lock, and verifying that a passcode or biometrics is set |
| `expo-device` | OS version, model and jailbreak heuristic for the automatic device checks |
| `expo-notifications` | Local reminders only (no push server) |
| `expo-clipboard` | Paste links and messages to check, copy passphrases |
| `expo-web-browser` | Open guidance links in an in-app browser |
| `expo-haptics`, `expo-symbols` | Native feel: haptics and SF Symbols |
| `react-native-svg`, `react-native-reanimated` | Score gauge, meters and history chart |
| `zustand` | Small state store. Persistence is custom so it can be encrypted and handle decryption failures. |
| `@anthropic-ai/sdk` | Official Claude SDK. Used **only** in server API routes. |
| `tsx` (dev) | Runs the unit tests |

Content: the EFF Large Wordlist (© Electronic Frontier Foundation, CC BY 3.0 US) is bundled for the passphrase generator.

---

## Testing

```bash
npm test             # 27 unit tests: scoring engine, password estimator, message analyzer, offline guidance
npm run typecheck    # tsc --noEmit (typed routes are generated by `npx expo start`)
npm run lint         # expo lint
npx expo-doctor
```

**What was verified during development:**

- TypeScript strict mode with typed routes, ESLint with the React Compiler rules, and `expo-doctor` all pass. A web export bundles every route and the 4 API routes.
- The 27 unit tests pass, covering:
  - scoring maths and weighting
  - "not sure" neutrality and early estimates
  - breach escalation
  - lessons not affecting the score
  - unique recommendation ids
  - evidence on every recommendation
  - password-estimator, message-analyzer and guidance behaviour.
- The message analyzer flags every scam in the practice scenarios and none of the legitimate messages.
- An end-to-end walkthrough of the web build in headless Chromium at phone size covered:
  - onboarding, both personal and demo paths
  - every tab and every tool screen
  - adding an account
  - a complete scenario playthrough
  - the analyzer, password tester and offline assistant
  - answering a checklist
  - a live website check (RDAP and DNS)
  - methodology, settings and dark mode.

  No runtime errors were logged.
- The API routes were exercised against the dev server: `/api/status` and the no-key responses of `/api/assistant` and `/api/breach`.

**Not verified here:** behaviour on a physical iPhone in Expo Go (Face ID, Keychain, notifications, haptics, native tabs), Apple's gdmf endpoint, and live calls to HIBP, Safe Browsing and Claude with real keys.

---

## Known limitations

- **iOS sandboxing.** SENTINEL can't read other apps' settings, your accounts' security settings, your router or other devices. Those are guided manual checks and are labelled *user-reported*.
- **Latest-iOS lookup** uses Apple's software catalogue at `gdmf.apple.com`. It couldn't be reached from the build environment (its certificate chain uses Apple's private root CA), so it is untested. It may also be blocked on some networks. When it fails, the OS check falls back to *unavailable* or your own answer, and is never counted against you.
- **The jailbreak check** is a heuristic (`expo-device`). It's shown with low confidence and isn't scored.
- **Breach data** covers only public breaches that the provider has indexed. A clean result isn't a guarantee, and the app says so.
- **The website check** reads address patterns, registration age and DNS (plus Google Safe Browsing if configured). It never loads the page. New phishing sites can look clean.
- **Web preview.** Running in a desktop browser is for development only. The encryption key is kept in `localStorage` there, which isn't secure storage, and App Lock and device checks are disabled.
- **Expo Go.** Local notifications work in Expo Go on iOS. Push notifications aren't used.
- **Rate limiting** on the API routes is in-memory, per server instance.
- **The offline guidance engine** answers only the topics it knows and says so for anything else. It isn't a substitute for the AI mode.

---

## Future work

- Encrypted iCloud / Keychain-synced backup and restore
- Home-screen widget showing score and next action (needs a development build)
- Passkey readiness per service from a curated directory
- Periodic background breach re-checks (needs a backend scheduler and push)
- Localisation and accessibility audits with VoiceOver on device
- Optional on-device AI for the assistant where available
