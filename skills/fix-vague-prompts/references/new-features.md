# New features: what the request means in engineer terms

For "add X" and "make me X". Beginners name the visible part. An engineer also names the parts that are not visible, and leaves out what is not needed yet.

**Contents:** [Method](#method) · [Whole products](#whole-products) · [Common features](#common-features) · [Game features](#game-features) · [Vague qualities](#vague-qualities) · [Often forgotten](#often-forgotten)

## Method

1. Say the feature as one user action: "a signed-in user can upload a photo and see it in their gallery". If it takes several sentences, it is several features.
2. Read the project first. Use the framework, database, auth and UI library that are already there.
3. Build the thinnest version that works from end to end (a **vertical slice**), run it, then extend. A working small version beats five half-connected screens.
4. State the assumptions that change the result: who can use it, where data is stored, what happens when it fails.
5. Ask one question only if the choice costs money, needs an account the user must create, or is hard to undo.

**Done when:** the user action from point 1 works in the running app, still works after a reload, and shows a clear message when it fails.

## Whole products

| They say | Engineer version | First slice |
|---|---|---|
| "make an app like Uber" | **Two-sided marketplace** with realtime location, matching and payments | One rider requests, one driver accepts, both see the status change. No payments yet |
| "make an app like Instagram" | **Social feed**: media upload, follow graph, paginated timeline | Sign in, post one image, see a feed |
| "make a shop" | **E-commerce**: catalogue, cart, hosted checkout, orders by webhook | One product, hosted checkout in test mode, saved order |
| "make a SaaS", "make a startup app" | **Multi-tenant web app** with auth, organisations, roles and subscription billing | The one feature people would pay for, behind a login |
| "make a chatbot", "make my own ChatGPT" | **LLM chat interface**: server-side model call, streaming, stored conversations | One conversation, streamed, key kept on the server |
| "make an admin panel" | **CRUD dashboard** with role-based access | One table: list, filter, create, edit, delete |
| "make a website for my business" | **Static marketing site**: home, services, contact form, metadata | One page with real copy and a form that reaches an inbox |
| "make a game" | **Core loop** prototype: input, one mechanic, win or lose, restart | One playable level with plain shapes. Art comes after it is fun |
| "make a game like Minecraft" | **Voxel engine**: chunked world, greedy meshing, noise terrain, block raycast | One chunk you can walk on, break and place |

## Common features

| They say | Engineer version | Do not skip |
|---|---|---|
| "add login" | **Authentication** with the project's auth library or provider, sessions, protected routes | Password reset, logout, and an ownership check on every server request, not just hidden buttons |
| "only admin can see this" | **Authorization**, role-based access control | Check on the server. Hiding a link protects nothing |
| "save the data" | **Persistence**: a schema and a database, or local storage if it is for one device only | Say which of the two you chose |
| "add search" | **Filtering or full-text search** | Debounce typing, show an empty state, match without case |
| "add chat", "make it live" | **Realtime messaging** over WebSocket or a hosted realtime service | Reconnect, load missed messages, store history |
| "add notifications" | **In-app, email or push**: three different builds | Pick in-app if unclear; let people turn it off |
| "add payment" | **Hosted checkout plus a verified webhook** | Fulfil on the webhook, not on the success page. Test mode first |
| "upload pictures" | **File upload to object storage** | Size and type limits, progress, resize |
| "add AI" | **LLM call on the server** with a defined input and output | Limit usage per user, show loading, handle a bad answer |
| "make it work offline" | **PWA or local-first**: cached app plus a local store, synced later | Decide who wins when two devices changed the same item |
| "add other languages" | **Internationalisation (i18n)**: text in message files, locale formatting | Longer words, right-to-left scripts, plurals |
| "connect it to X" | **Third-party API integration** | Key on the server, timeouts, rate limits, what users see when X is down |
| "do it every day automatically" | **Scheduled job (cron)** | Safe to run twice, logs, alert on failure |
| "add undo" | **Command history** or soft delete | Decide how far back it goes |
| "export it" | **CSV, PDF or JSON export** | Apply the current filters; stream large files |

## Game features

| They say | Engineer version | Do not skip |
|---|---|---|
| "add enemies" | **Enemy AI**: state machine (idle, chase, attack), pathfinding, spawner | Cap on live enemies, telegraphed attacks |
| "add guns" | **Weapon system**: hitscan or projectile, fire rate, reload, recoil, hit feedback | Data per weapon in config, pooled projectiles |
| "add levels" | **Level loading**: each level as data, one loader, clean unload | Reset all state on restart |
| "add multiplayer" | **Server-authoritative netcode** with prediction and interpolation | Decide this early. It changes how all game state is written |
| "add upgrades" | **Progression system**: currency, cost curve, stat modifiers | Save it, and keep the numbers in one table |
| "open world" | **Chunk streaming**, LOD, floating origin | Start with one region |
| "make sounds without files" | **Procedural audio synthesis** (Web Audio oscillators, noise, envelopes) | Resume audio on the first click; a volume control |
| "make it on phone too" | **Touch input**, responsive UI, a mobile quality preset | Test on a real phone |

## Vague qualities

| They say | Engineer version |
|---|---|
| "make it fast" | Set a **performance budget** and measure against it |
| "make it clean" | **Refactor** without behaviour change, with tests run before and after |
| "make it real", "not fake data" | Replace **mock data** with a real data source, and remove the placeholders |
| "make it work for many people" | **Load test**, find the first bottleneck, fix that one |
| "make it easy to change" | **Data-driven configuration**: numbers and text in one place |
| "make it smart" | Ask what decision it should make. Often a rule is enough |

## Often forgotten

Add these without being asked when the feature touches them, and mention them in one line: loading, empty and error states; input validation on the server; ownership checks; secrets kept out of the browser and out of git; phone layout; keyboard access. Do not add extra pages, settings or dependencies the user did not ask for.
