# Backend, data, auth, deployment, bugs and code structure: symptom to fix

API names checked December 2026. If the project uses a newer major version, confirm the name in its docs or installed source before using it.

**Live systems and secrets:** Edit project files freely. Anything live (host variables, production database, provider keys, a deploy) is changed by the user, not by you: prepare it, say what it will do and how to undo it, and hand over the steps. Never print a secret's value; report only its name and location.

**Contents**
- Bugs: It does not work | It worked before, or the same bug is back | Works on my computer but not online
- Requests: It shows an error number | CORS error | Login does not work or logs people out
- Data: Data disappears, or a change might wipe it | Happens twice, or fails at random | Dates, prices or text come out wrong
- Speed: The app or API is slow | Crashes with many users or after a while
- Safety: Users see other people's data | My API key is exposed | Make it secure
- Features: The AI feature is wrong, slow or expensive | Payment went through but nothing happened | File upload fails | Live updates or the bot do not respond | Emails go to spam or never arrive
- Structure: The code is messy | Make it scalable or production ready

### It does not work
**They say:** "it doesnt work", "still broken fix it", "nothing happens when i click", "i get some error", "just make it run"
**Check:** Run the exact action yourself and read the FIRST error in the terminal, browser console, Network tab or host log. In a stack trace, find the top line that is in this project's code. If you cannot run it, ask for one thing only: the full error text.

| If you see | It is called | Do this |
|---|---|---|
| An error with a file and line | **Unhandled exception, stack trace** | Fix the cause of the bad value, which is often earlier than the line that crashed |
| No error at all | **Swallowed error** | Search for empty `catch {}`, `except: pass`, missing `await`; log the error, then rerun |
| Browser code treats a 404 or 500 as success | **Unchecked response** | `fetch` does not reject on HTTP errors; test `response.ok` before `response.json()` |
| Request never leaves the browser | **Handler not wired, or client error** | Check the event binding, the URL and the first console error |
| Module, table or variable not found | **Missing dependency, migration or env var** | Install it, migrate the local database or set the local variable; do not code around it |
| Cannot find the cause by reading | **Minimal reproduction** | Remove parts until the bug disappears; the last part removed holds the cause |

**Done when:** the same action that failed now succeeds, and you can state the cause in one sentence.
**Don't:** edit several files on a guess, or wrap the failure in a `try/catch` that hides it.

### It worked before, or the same bug is back
**They say:** "it was working yesterday", "you broke something else", "every time u fix one thing another breaks", "same bug again", "i told you 5 times"
**Check:** `git log --oneline` and `git diff` since it last worked, including the lockfile. For a returning bug, read the earlier fixes: did they change where the bad value is created, or only where it shows?

| If you see | It is called | Do this |
|---|---|---|
| Worked at an older commit, cause unclear | **Regression, `git bisect`** | `git bisect start`, `git bisect bad`, `git bisect good <commit>`, test each step, then `git bisect reset` |
| Your code is unchanged but package versions moved | **Dependency drift** | Commit the lockfile, install with `npm ci` (fails on a mismatch), pin the version that worked |
| A shared function was edited for one caller | **Blast radius** | Find every caller first; make the change local or update them all |
| The earlier fix added a null check, delay, retry or special case | **Symptom fix, not root cause** | Trace the bad value back to its source, fix it there, remove the patch |
| Bug sits in several copies of the code | **Duplicated logic** | Fix one shared function and call it from every place |
| Fix is in the file but behaviour is identical | **Stale build or cache** | Prove the new code runs with a temporary log; restart or rebuild. For the live site, tell the user a redeploy is needed |

**Done when:** a **regression test** fails on the old code, passes on the new code, and the rest of the test suite still passes.
**Don't:** rewrite the feature. Make a scoped change and say which other parts use the code you touched.

### Works on my computer but not online
**They say:** "works on localhost not on vercel", "deployed and its blank", "env not working in production", "works in vs code but not the exe"
**Check:** Did the build fail, or does the app fail at runtime? Read that log. Then grep for `localhost`, `127.0.0.1` and every `process.env` / `os.environ` name, and compare the names with the host's settings.

| If you see | It is called | Do this |
|---|---|---|
| Variable undefined online | **Missing environment variable** | Tell the user which name is missing and in which environment. They enter the value on the host and redeploy. On Vercel, old deployments keep old values |
| Browser variable is old or undefined | **Build-time inlining** | `NEXT_PUBLIC_*` and `VITE_*` are fixed during the build; set them first, then rebuild |
| Calls go to `localhost` | **Hardcoded URL** | Read the base URL from config |
| "Module not found" only on the host | **Case-sensitive path** | Match the import to the exact file name; rename with `git mv` (a folder needs two steps, through a temporary name) |
| "relation/table does not exist" | **Unapplied migration** | Add the migration command to the deploy config and show the user what is pending. The user runs it on the live database, after a backup |
| Host says no open port, or gives 502 | **Port or host binding** | Listen on the host's `PORT` and on `0.0.0.0` |
| Packaged Python app cannot find its files | **Bundled resource path** | Add files with PyInstaller `--add-data`; build paths from `__file__`, not the current folder |

**Done when:** the live URL (or packaged app on a clean machine) completes the main action with no error in its log.

### It shows an error number
**They say:** "error 500", "it says 404", "getting 401 unathorized", "403 forbidden why", "too many requests"
**Check:** In the Network tab, open the failing request. Read the status, the response body and the URL. For any 5xx, the reason is in the server log, not the browser.

| If you see | It is called | Do this |
|---|---|---|
| 400 or 422 | **Validation error** | Compare the sent body with what the route expects; return the failing field name |
| 401 | **Not authenticated** | Token or cookie is missing, expired or not sent; see the login entry |
| 403 | **Not authorized** | Login is known but not allowed: check role, ownership rule, CSRF check or bucket policy |
| 404 or 405 | **Wrong route or method** | Compare path, prefix and method with the router; for a page that fails only on refresh, add the single-page-app rewrite |
| 429 | **Rate limited** | Wait for `Retry-After`, retry with exponential backoff and jitter, reduce calls |
| 500 | **Unhandled server exception** | Read the server stack trace and fix that line |
| 502, 503 or 504 | **Upstream down, overloaded or timed out** | Check that the app process is alive; move slow work to a background job |

**Done when:** the request returns the intended 2xx, and a bad request returns a clear 4xx rather than a 500.
**Don't:** return 200 with an error inside, or remove the auth check to get past a 401 or 403.

### CORS error
**They say:** "cors error", "blocked by cors policy", "No Access-Control-Allow-Origin", "api works in postman but not in my site"
**Check:** Look at the failing request's real status, whether an `OPTIONS` request failed first, and whether you control that server. JavaScript cannot see the reason; the browser console shows it.

| If you see | It is called | Do this |
|---|---|---|
| Server handled it, header is absent | **Missing CORS header** | On the server, allow your exact site origin (scheme, host and port) |
| Status is really 404 or 500 | **Error hidden behind CORS** | Fix that error first; error responses often skip the CORS middleware |
| `OPTIONS` returns 401, 404 or 405 | **Failed preflight** | Run CORS handling before auth; browsers send preflight without credentials |
| Cookies are used and origin is `*` | **Credentialed request** | Return the explicit origin plus `Access-Control-Allow-Credentials: true`; `*` is not allowed here |
| It is someone else's API | **Server-side proxy** | Call it from your own backend, which also keeps the key private |

**Done when:** the call succeeds from the deployed site, and an origin that is not on your list is refused.
**Don't:** use `mode: "no-cors"` (you cannot read the response), a browser extension, or code that echoes back any origin with credentials on.

### Login does not work or logs people out
**They say:** "login not working", "it logs me out on refresh", "google login redirect error", "stuck in login loop", "login works on my pc only"
**Check:** After login, is there a `Set-Cookie` header or token? Is it stored? Is it sent on the next request? The first "no" is the bug.

| If you see | It is called | Do this |
|---|---|---|
| `redirect_uri_mismatch` | **OAuth redirect URI mismatch** | Register the exact callback URL for each environment; scheme, case and trailing slash must match |
| Cookie rejected, or not sent to an API on another site | **Cookie `SameSite` / `Secure`** | Best: serve both from one site. Otherwise `SameSite=None; Secure` (some browsers still block it), `credentials: "include"`, credentialed CORS and CSRF protection |
| Logged out on refresh | **Session not restored** | Load the session at startup and show a loading state before redirecting |
| Logged out after a fixed time | **Expired access token** | Use a refresh token on the server. Google returns one only with `access_type=offline`, usually on first consent |
| Everyone is logged out on restart or deploy | **In-memory sessions or changing secret** | Store sessions in the database or Redis; keep the signing secret fixed in env |
| Banned or logged-out user still gets in | **JWT has no built-in revocation** | Use server-side sessions, or short-lived tokens plus revocation |

**Done when:** login survives a refresh and a server restart, and logout makes the old session fail on the server.
**Don't:** store session tokens in `localStorage` (any XSS can read them), or write your own auth when the project has a library for it.

### Data disappears, or a change might wipe it
**They say:** "my data is gone after restart", "it resets every time i deploy", "users got deleted", "add a column but dont lose my data"
**Check:** Find where the data is written: a variable, a local file or SQLite file, browser storage, or a real database. Note when it is lost: refresh, restart, deploy, or never saved at all.

| If you see | It is called | Do this |
|---|---|---|
| Lives in a global array, map or dict | **In-memory state** | Write it to a database and read it back at startup |
| SQLite or uploads on a cloud host's disk | **Ephemeral filesystem** | Use a managed database and object storage, or attach a persistent disk |
| Python `sqlite3` rows vanish | **Missing `commit()`** | Call `con.commit()` or use `with con:` |
| Free database stopped working | **Expired free tier** | Check the plan; Render free Postgres expires after 30 days. Export or upgrade |
| Seed, reset or `sync({ force: true })` runs at startup | **Destructive startup script** | Remove it from production; use versioned migrations |
| A column must change on live data | **Expand and contract migration** | Write it as separate migrations: add the new column, copy data, switch the code, remove the old column in a later release. The user runs them on the live database, after a backup |
| People delete things by accident | **Soft delete** | Set `deleted_at`, and filter it out in every read |

**Done when:** a record created before a restart and redeploy is still there, and a backup has been restored once into a test database.
**Don't:** run drop, reset or force commands against real data without a backup and the user's clear approval.

### Happens twice, or fails at random
**They say:** "it saves twice", "duplicate orders", "sometimes works sometimes not", "random error", "stock goes negative"
**Check:** Count the requests in the Network tab for one click, then count the rows created. Two requests means a client cause; one request with two rows means a server cause. For random failures, run the action about 20 times at once (rule of thumb).

| If you see | It is called | Do this |
|---|---|---|
| React effect runs twice, only in development | **Strict Mode double effect** | Expected; add cleanup, and do not create records inside an effect |
| Double click or network retry sends two requests | **Missing idempotency key** | Send one unique key per action and store it under a unique constraint; also disable the button |
| "Check if it exists, then insert" | **Check-then-act race** | Add a `UNIQUE` constraint and use an upsert (`ON CONFLICT`); the check alone cannot prevent it |
| Read a number, change it, save it | **Lost update** | Do it in one statement: `UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock > 0`, then check the row count |
| Two people edit the same record | **Optimistic concurrency** | Add a `version` column, update only if it matches, return 409 if not |
| Several writes, some missing after an error | **Missing transaction** | Wrap them in one transaction; retry the whole transaction on Postgres error `40001` |
| Scheduled job runs once per server | **Duplicate worker** | Run one scheduler, or claim jobs with `FOR UPDATE SKIP LOCKED` |

**Done when:** about 20 identical requests (rule of thumb) sent at once create exactly one record and the totals are correct.
**Don't:** add a `sleep` or delay. It makes the race rarer, not fixed.

### The app or API is slow
**They say:** "its so slow", "loading takes forever", "lag when i open the list", "first time is very slow then ok", "search is slow"
**Check:** Time one request in the Network tab. If waiting time is high, log the number and duration of database queries and outside calls inside it. If the server is fast, the problem is in the page, not here.

| If you see | It is called | Do this |
|---|---|---|
| Query count grows with the number of rows | **N+1 queries** | Load relations together: Prisma `include`, Django `select_related` / `prefetch_related`, SQLAlchemy `selectinload` |
| One slow query; `EXPLAIN ANALYZE` shows a Seq Scan removing many rows | **Missing index** | Index the filter, join and sort columns. Postgres does not index foreign keys for you |
| Whole table is returned | **No pagination** | `ORDER BY` a unique key with `LIMIT`; use keyset (cursor) pages for deep lists; select only needed columns |
| `LIKE '%word%'` on a big table | **Unindexed substring search** | Postgres `pg_trgm` with a GIN index, or full-text search |
| Only the first request after a quiet time is slow | **Cold start** | Render free services sleep after 15 minutes. Use an always-on plan, or cut startup work and imports |
| Email, PDF, AI or image work inside the request | **Background job** | Put it on a queue, answer at once, and report progress |
| Same expensive result computed repeatedly | **Caching** | Cache with an expiry and a clear invalidation rule; include the user in the key for private data |

**Done when:** the same request, on realistic data, is measured before and after, and the query count no longer grows with the rows.
**Don't:** add a cache before finding the slow step, and do not judge an index on a nearly empty table. `EXPLAIN ANALYZE` really runs the statement.

### Users see other people's data
**They say:** "user can see others orders", "changing the id in the url shows another account", "everyone sees the same list", "wrong user profile shows"
**Check:** Make two accounts. As B, request A's record by its ID, directly against the API. Then grep for queries that use an ID from the request without the logged-in user's ID.

| If you see | It is called | Do this |
|---|---|---|
| B can open A's record by ID | **IDOR, broken object-level authorization** | Take the user from the session and filter by owner on every read, update and delete |
| Client sends `userId` or `role` and it is trusted | **Client-controlled identity** | Ignore it; use the server session only |
| Supabase or direct-to-database app | **Row-level security (RLS)** | Enable RLS on each exposed table, with `(select auth.uid()) = user_id` policies, including `WITH CHECK` for writes |
| RLS is on but does nothing | **RLS bypass** | Table owners, superusers and Supabase secret / `service_role` keys skip it; views may too unless `security_invoker = true` |
| Several companies share tables | **Tenant isolation** | Put `tenant_id` on every table and enforce it in one shared layer or in RLS |
| Wrong user only sometimes | **Shared state or cache leak** | Remove the global "current user"; never cache private responses under a shared key |

**Done when:** an automated test shows user B gets 403 or 404 for reading, editing and deleting user A's records.
**Don't:** rely on hiding the button or on random UUIDs. They do not replace the server check.

### My API key is exposed
**They say:** "someone used my api key", "github says secret leaked", "is it ok to put key in react", "huge bill from openai"
**Check:** Find where the key is without showing it. Search for its public prefix (such as `sk-`) or variable name, never the full key, and list locations only: `grep -rl` on the built browser files, `git grep -l` on the code, `git log --all --format=%h -S'sk-'` on the history. Do not open the matches or ask the user to paste the key. Anything in the browser bundle, a mobile app or a public repo is public.

| If you see | It is called | Do this |
|---|---|---|
| Key was in a repo, bundle or chat | **Leaked credential** | Tell the user to revoke and replace it at the provider FIRST, then review usage. They do this themselves and put the new key in the host's settings, not in the chat. Deleting the file or rewriting history is not enough |
| Secret in a `NEXT_PUBLIC_` or `VITE_` variable | **Client-exposed secret** | Rename it without the prefix, use it only on the server, rebuild |
| Browser calls the paid API directly | **Backend proxy** | Add a server route that holds the key, requires login, limits each user and caps input size |
| `.env` is tracked by git | **Untracked secrets file** | Add it to `.gitignore`, run `git rm --cached .env`, commit an `.env.example` without values |
| Supabase publishable or `anon` key in the browser | **Public key by design** | This is fine only when RLS is on; the secret / `service_role` key must never be there |

**Done when:** the old key is rejected by the provider, and the new key is not found in the built files or the repo.
**Don't:** hide the key with encoding or obfuscation in frontend code. Set a spending limit at the provider.

### Make it secure
**They say:** "make it secure", "make it hack proof", "is my site safe", "add security"
**Check:** List every route that takes input. For each one ask: who may call it, is the input validated on the server, and where does the input end up (SQL, HTML, file path, shell, outgoing URL)? Fix access control first; it is number 1 in the OWASP Top 10 (2025).

| If you see | It is called | Do this |
|---|---|---|
| Route has no login or owner check | **Broken access control** | Deny by default; check on the server for every route, including admin ones |
| SQL built with string joining | **SQL injection** | Parameterized queries; allow-list any table, column or sort name |
| User text goes to `innerHTML` or `dangerouslySetInnerHTML` | **XSS** | Use `textContent` or the framework's escaping; sanitize needed HTML with DOMPurify; add a CSP as an extra layer |
| Cookie login and state-changing requests | **CSRF** | Turn on the framework's CSRF protection; `SameSite` is an extra layer; never change data on GET |
| Input is checked only in the browser | **Server-side validation** | Validate type, length and range with a schema (zod, Pydantic) |
| Passwords stored plain or as MD5 / SHA-256 | **Password hashing** | Argon2id (OWASP minimum 19 MiB, 2 iterations, 1 thread) through a maintained library |
| Unlimited login, signup, reset or AI calls | **Rate limiting** | Limit by account and by IP; cap body size |

**Done when:** each fixed hole has a test that sends the bad request and is refused.
**Don't:** claim it is "100% secure". Report what was checked and what was not.

### The AI feature is wrong, slow or expensive
**They say:** "chatbot gives wrong answers", "ai makes things up", "ai reply takes too long", "json from ai breaks", "api cost too high"
**Check:** Log one full request and raw response: the final prompt, retrieved text, stop reason, token counts and time. If the right facts are not in the prompt, the model could not have known them.

| If you see | It is called | Do this |
|---|---|---|
| Your facts are not in the prompt | **Retrieval (RAG)** | Fetch relevant passages, add them, require sources, and allow "I do not know" |
| Passages are fetched but are the wrong ones | **Retrieval quality** | Test search alone; fix chunking, add keyword search and reranking before touching the prompt |
| Needs live data, exact maths or an action | **Tool calling** | Give it a function; check arguments and permissions in your code |
| JSON fails to parse | **Structured output** | Send a JSON schema: Claude `output_config.format`, OpenAI Responses `text.format`. Check the stop reason; `max_tokens` means it was cut off |
| Long blank wait, then all the text | **Streaming** | Stream tokens to the screen; shorten output; try a smaller or lower-effort setting |
| Same long instructions sent every time, or cost grows with the chat | **Prompt caching** | Put fixed text first and changing text last. Claude needs `cache_control`; OpenAI does it by default. Confirm in the cached-token count. Trim or summarize old chat turns |
| It obeys text inside a document or web page | **Prompt injection** | Treat that text as untrusted; give tools least privilege; ask a person before risky actions |

**Done when:** a saved set of real questions with expected answers (an **eval**; 20 is a workable start) scores better than before, with cost and time recorded.
**Don't:** keep adding "do not hallucinate" to the prompt, or change model and prompt at the same time.

### Payment went through but nothing happened
**They say:** "stripe paid but no access", "webhook not working", "customer charged twice", "signature verification failed"
**Check:** Open the provider's webhook delivery log. No attempt means wrong URL or event type; a 4xx or 5xx means your handler; a 200 means your business logic.

| If you see | It is called | Do this |
|---|---|---|
| Access is granted only on the success page | **Missing webhook fulfilment** | Fulfil from the webhook (`checkout.session.completed`) and check `payment_status`; the buyer may never reach the page |
| Signature check fails | **Raw body or wrong secret** | Verify the unparsed body (in Express, put the route before `express.json()`); CLI and Dashboard have different `whsec_` secrets |
| Order is fulfilled twice | **Webhook idempotency** | Save the event ID under a unique constraint and skip repeats; events can repeat and arrive out of order |
| Customer is charged twice | **Idempotency key** | Send one `Idempotency-Key` per purchase attempt and reuse it on retry |
| Delivery times out | **Slow handler** | Save the event, return 2xx quickly, process it in a queue |
| The browser sends the price | **Client-controlled price** | Look up the price on the server |

**Done when:** in test mode, paying and closing the tab still grants access, and resending the event changes nothing.
**Don't:** skip signature verification to "make it work". Anyone could then fake a payment.

### File upload fails
**They say:** "image upload not working", "big files fail", "413 error", "uploaded pictures disappear", "video upload stuck"
**Check:** Try a 100 KB file and then a 20 MB file. If only the big one fails, it is a limit. If both work but files vanish later, it is storage.

| If you see | It is called | Do this |
|---|---|---|
| 413 | **Body size limit** | Find which layer refused: nginx `client_max_body_size` defaults to 1 MB; Vercel Functions default to 4.5 MB |
| Big files pass through your server | **Presigned URL, direct upload** | The server authorizes and signs; the browser uploads to storage. S3 takes up to 5 GB in one PUT; use multipart above that |
| Files are gone after a deploy | **Ephemeral filesystem** | Use object storage (S3, R2, Supabase Storage) and save only the key in the database |
| Upload to storage gives a CORS error or 403 | **Bucket CORS or signature** | Allow your origin on the bucket; send the same method and headers that were signed |
| Any file type or name is accepted | **Unrestricted file upload** | Allow-list extensions, check the file signature, set a size limit, generate the stored name, keep files outside the web root |

**Done when:** the largest allowed file uploads, a larger or disallowed file gets a clear message, and files survive a redeploy.

### Live updates or the bot do not respond
**They say:** "chat only updates on refresh", "websocket keeps disconnecting", "make it real time", "discord bot not responding", "bot is online but ignores me"
**Check:** Does the connection open (status 101 for WebSocket)? Does it drop after a fixed time? Is the message sent but not received? For a bot, does the event reach your handler at all?

| If you see | It is called | Do this |
|---|---|---|
| No live channel exists | **Polling, SSE or WebSocket** | Poll for slow changes, SSE for server-to-browser streams, WebSocket for two-way chat |
| Fails only behind nginx | **WebSocket upgrade headers** | Forward `Upgrade` and `Connection`; use `proxy_http_version 1.1` before nginx 1.29.7 |
| Drops after about 60 quiet seconds | **Idle timeout** | Send pings (nginx `proxy_read_timeout` defaults to 60 s); reconnect with backoff and fetch what was missed |
| Works with one server, not with several | **Missing pub/sub** | Share messages through Redis or a hosted realtime service |
| Discord message text is empty | **Message Content intent** | Enable it in the Developer Portal and in the code |
| Discord "interaction failed" | **3 second reply limit** | Send a deferred reply first, then edit it |
| Telegram polling gets nothing | **Webhook conflict** | A bot uses `getUpdates` or a webhook, not both; call `deleteWebhook` |

**Done when:** two browsers (or two users) see a new message without a refresh, and still do after the network drops and returns.

### Dates, prices or text come out wrong
**They say:** "date is one day off", "time is wrong for other country", "total is 0.30000000000000004", "price off by 1 cent", "emoji shows ???", "weird Ã© letters"
**Check:** Compare the value at each step: typed, sent, stored, read, displayed. The first step where it changes is the bug.

| If you see | It is called | Do this |
|---|---|---|
| Time is shifted by whole hours | **Time zone handling** | Store the instant in UTC (Postgres `timestamptz`), send ISO 8601 with an offset, convert only for display |
| Date is one day off | **Date-only parsed as UTC** | JavaScript reads `"2026-01-05"` as UTC midnight; keep birthdays and due dates as plain dates |
| Future or repeating events move by an hour | **Daylight saving time** | Store local time plus a zone name such as `Europe/Paris`, not a fixed offset |
| Tiny decimals or cents missing | **Floating-point money** | Use integer minor units or `NUMERIC` / `Decimal`; round once. Stripe wants minor units: 10 USD is `1000`, 10 JPY is `10` |
| `Ã©` or `â€™` | **Mojibake (encoding mismatch)** | Read and write UTF-8 everywhere; in Python pass `encoding="utf-8"` (the default only since 3.15) |
| MySQL rejects emoji | **`utf8mb3` charset** | Convert tables and the connection to `utf8mb4` |

**Done when:** a test covers a user in another time zone, a total such as 0.10 + 0.20, and a name with an accent and an emoji.
**Don't:** add or subtract hours by hand to "correct" the date.

### Crashes with many users or after a while
**They say:** "site went down when i posted it", "server crash after few hours", "too many connections", "out of memory", "have to restart it every day"
**Check:** Watch memory, CPU and database connections during a small load test on a test environment. Memory that climbs and never falls is a leak; errors only at the peak are a capacity problem.

| If you see | It is called | Do this |
|---|---|---|
| Memory climbs steadily at constant traffic | **Memory leak** | Compare two heap snapshots (Node `--inspect`, Python `tracemalloc`); look for growing global maps, listeners and timers. If one action causes the jump, stream or page that data |
| "too many connections" | **Connection pool exhaustion** | Create one shared pool per process and release clients; on serverless use a transaction pooler (Supabase port 6543) |
| "database is locked" | **SQLite single writer** | Turn on WAL and keep writes short; move to Postgres for many writers |
| Slow jobs pile up at the peak | **Queue and backpressure** | Queue the work, limit workers, and refuse extra load with 429 or 503 |
| CPU is full and the code is already efficient | **Horizontal scaling** | Move sessions and files out of the process, then add instances |

**Done when:** the load test at the expected peak passes, and memory is flat after the load ends.
**Don't:** schedule restarts, or buy a bigger server, before knowing which limit was hit.

### Emails go to spam or never arrive
**They say:** "emails going to spam", "verification email not coming", "gmail blocks my mail", "contact form doesnt send"
**Check:** Read the provider's log: not sent, bounced or delivered. If delivered, open "Show original" in Gmail and read `spf=`, `dkim=` and `dmarc=` in the `Authentication-Results` header.

| If you see | It is called | Do this |
|---|---|---|
| No record in the provider's log | **Send never happened** | Log the API error; check the key, sandbox mode and verified sender; await the call |
| SPF or DKIM fails or is missing | **Domain authentication** | Add the provider's DNS records and send from your own domain, not a gmail.com address |
| Both pass but DMARC fails | **Domain alignment** | Match the visible From domain to the SPF or DKIM domain; start DMARC at `p=none` |
| All pass, still in spam | **Sender reputation** | Mail only people who asked, remove bounces, keep Gmail's spam rate under 0.3%. Over 5,000 a day to Gmail also needs all three records and one-click unsubscribe |

**Done when:** a message to a Gmail account shows `pass` for SPF, DKIM and DMARC, and lands in the inbox.

### The code is messy
**They say:** "clean the code", "make it professional", "file is 3000 lines", "refactor everything", "remove useless code"
**Check:** Is there a test or a repeatable manual check for current behaviour? If not, create one first. Then find the files that change most often and are hardest to read.

| If you see | It is called | Do this |
|---|---|---|
| One file does screen, rules and database | **Separation of concerns** | Split into route, business logic and data access, one move at a time |
| Same block pasted in several places | **Duplication** | Extract one function, if the copies really change together |
| Unused files, exports or packages | **Dead code** | Confirm with a tool (knip, vulture) and a search for dynamic use, then delete in a separate commit |
| Long nested `if` blocks | **Guard clauses** | Return early for invalid cases |

**Done when:** behaviour and tests are unchanged, and each commit is a small step that can be undone alone.
**Don't:** mix refactoring with features or bug fixes, rewrite from scratch, or add layers that nothing needs yet.

### Make it scalable or production ready
**They say:** "make it production ready", "make it scale to 1 million users", "is it ready to launch", "make it like a real company app"
**Check:** Ask or infer the expected users and what must never fail. Then walk the rows in order and fix the first gaps; do not start with new infrastructure.

| If you see | It is called | Do this |
|---|---|---|
| 1. Secrets in code, or open routes | **Security baseline** | Finish "My API key is exposed" and "Make it secure" first |
| 2. No restorable copy of the data | **Backups** | Automate them and test one restore |
| 3. You learn of failures from users | **Observability** | Error tracking, structured logs with a request ID, uptime alert, `/health` route |
| 4. Changes are tested on live users | **CI and staging** | Run tests and build on every push; keep a separate database; have a rollback |
| 5. An outside call can hang forever | **Timeouts and retries** | Set a timeout on each call; retry only idempotent work |
| 6. Unknown limits | **Load test** | Test at the expected peak, then fix the measured bottleneck: queries, then cache, then queue, then more instances |

**Done when:** a deliberate error triggers an alert, a restore works, a bad deploy can be rolled back, and the load test passes.
**Don't:** add microservices, Kubernetes or sharding for a small app. One well-built server and one database is the normal start.

## Quick glossary
| They describe | Term |
|---|---|
| Search that forgives typos | Fuzzy search (Postgres `pg_trgm`, Meilisearch, Typesense) |
| Search by meaning, not exact words | Semantic search with embeddings |
| Search words in long text, best match first | Full-text search with ranking |
| Run something every night | Scheduled job (cron) |
| Tell my app when something happens elsewhere | Webhook |
| Turn a feature on for some people only | Feature flag |
| Admins can do more than users | Role-based access control (RBAC) |
| See who changed what | Audit log |
| Work done after the reply is sent | Background task (Next.js `after()`, Vercel `waitUntil`) |
| Undo the last release | Rollback |
