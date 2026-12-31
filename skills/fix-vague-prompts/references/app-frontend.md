# App frontend: look, layout, interaction, motion, client speed

API names checked December 2026. If the project uses a newer major version, confirm the name in its docs or installed source before using it.

Read `package.json` or `pubspec.yaml` first: fixes depend on the framework and its version. Where a row names no stack, it is about the web.

- Look and layout: 1 Looks bad or AI-made · 2 Not lined up · 3 Broken on phone · 4 Page slides sideways · 5 Text cut off · 6 Hidden behind something · 7 Styles not applying
- Behaviour: 8 Screen does not update after saving · 9 Blank white screen · 10 Click does nothing · 11 No feedback, or sends twice · 12 Never stops loading · 13 Form problems · 14 Keyboard covers the input · 15 Popup problems · 16 Back or refresh loses things
- Speed and motion: 17 Slow to open · 18 Laggy typing or scrolling · 19 Page jumps while loading · 20 Janky animation · 21 Flash or flicker
- 22 Not usable by everyone · Quick glossary (names of UI parts)

### 1. It looks bad, generic or AI-made
**They say:** "make it look good", "make it modern and professional", "it looks AI generated", "make it pop", "looks cheap"
**Check:** Take a screenshot and blur or shrink it: does one thing stand out? Then count the distinct font sizes, colours, radii and spacing values in the code.

| If you see | It is called | Do this |
|---|---|---|
| Everything has equal weight, or "make it pop" | **weak visual hierarchy** | Pick one focal point per screen. Raise its size, weight or contrast and quieten everything around it. One primary button per view |
| Many one-off values (13px, 17px, five greys) | **no design tokens** | Define a spacing scale (4 or 8px steps), a type scale (about 5 sizes), one accent, one neutral ramp, 2 or 3 radii. Replace the raw values. These counts are rules of thumb |
| Cramped, or gaps are all the same | **spacing and proximity** | Space inside a group smaller than space between groups. Keep body text near 45 to 75 characters a line (rule of thumb) |
| Purple gradient, identical rounded cards, emoji as icons, a fade-up on every section | **template look** | Remove decoration that carries no meaning. Take colour, type and images from the real subject. Use one icon set and real copy |
| Pale grey text, hard to read | **low contrast** | WCAG AA: 4.5:1 for text, 3:1 for large text and for control outlines |

**Done when:** the main action is obvious in a blurred screenshot, and every colour, size and gap comes from a token.
**Don't:** answer "make it pop" with more gradients, shadows and animation.

### 2. Things are not lined up
**They say:** "its not straight", "the icon is a bit off", "center this", "cards are different heights"
**Check:** Outline all boxes (`* { outline: 1px solid red }`). If the boxes line up but it still looks wrong, the problem is optical.

| If you see | It is called | Do this |
|---|---|---|
| Boxes offset, patched with margins or `position: absolute` | **missing flex or grid alignment** | Remove the patches. Parent: `display: flex; align-items: center; gap`. To centre both ways: `display: grid; place-items: center`. Mixed text sizes: `align-items: baseline`. Flutter: `mainAxisAlignment`, `crossAxisAlignment` |
| Sections start at different left edges | **no shared container** | One wrapper with the same `max-width` and side padding for every section |
| Buttons at different heights across cards | **equal-height cards** | Grid row, each card a flex column, `margin-top: auto` on the button. `subgrid` if inner rows must match too |
| Boxes are exact but a play icon or arrow looks off | **optical alignment** | Nudge 1 to 2px with `transform`, and match the icon size to the text line height |

**Done when:** with outlines on, related edges share the same line at phone and desktop widths.

### 3. Broken on phone
**They say:** "on my phone its messed up", "too small on mobile", "the bottom button is hidden", "it goes under the notch"
**Check:** Open at 375px wide in device mode. Grep for `name="viewport"`, `100vh`, `h-screen`, fixed pixel widths, `safe-area`.

| If you see | It is called | Do this |
|---|---|---|
| Whole page tiny, like a zoomed-out desktop | **missing viewport meta tag** | `<meta name="viewport" content="width=device-width, initial-scale=1">`. Do not add `user-scalable=no` |
| Columns squashed | **no responsive breakpoints** | Write the phone layout first, add columns with `min-width` queries or `repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`. Use container queries for reusable parts |
| Bottom of a full-height screen is cut off | **100vh problem** | Use `100dvh`, or `100svh` if it must not resize while scrolling. Tailwind: `h-dvh`, `min-h-svh` |
| Content under the notch, home bar or Android system bars | **safe area insets** | Web: `viewport-fit=cover` plus `env(safe-area-inset-*)`. RN: `react-native-safe-area-context` (the core `SafeAreaView` is deprecated). Flutter: `SafeArea` |
| Buttons hard to hit | **touch target size** | 44pt iOS, 48dp Android; WCAG AA minimum is 24 by 24 CSS px. Add padding, or `hitSlop` in RN |

**Done when:** at 320, 375 and 768px nothing is clipped, and every button can be tapped with a thumb.

### 4. The page slides sideways
**They say:** "there is white space on the right", "page moves left and right", "horizontal scroll bar", "its wider than the screen"
**Check:** In the console, list elements wider than the page: `[...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth)`.

| If you see | It is called | Do this |
|---|---|---|
| `100vw` or `w-screen` on a section | **scrollbar not counted in vw** | Use `width: 100%` |
| Fixed px width, large image, table or code block | **overflowing child** | `max-width: 100%`. Put tables and code in their own `overflow-x: auto` wrapper |
| A flex or grid child will not shrink | **automatic minimum size** | `min-width: 0` on the child, `minmax(0, 1fr)` on grid tracks |
| Off-screen drawer or decoration | **off-canvas overflow** | `overflow-x: clip` on that section's wrapper |

**Done when:** `document.documentElement.scrollWidth === document.documentElement.clientWidth` at 320px.
**Don't:** put `overflow-x: hidden` on a wrapper to hide the symptom. It creates a scroll container and can stop `position: sticky` working inside it.

### 5. Text is cut off or spills out
**They say:** "text goes out of the box", "long names break it", "add the three dots", "yellow and black stripes"
**Check:** Put a 60-character name and a long unbroken word in the field. See whether it spills, pushes its neighbours or is clipped.

| If you see | It is called | Do this |
|---|---|---|
| Should stay on one line with dots | **truncation (ellipsis)** | `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, plus `min-width: 0` on the flex child. RN: `numberOfLines={1}` and `flexShrink: 1`. Flutter: `TextOverflow.ellipsis` inside `Expanded` |
| Should stop after 2 or 3 lines | **line clamping** | `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden`. Tailwind: `line-clamp-3` |
| A long URL or email spills out | **overflow wrapping** | `overflow-wrap: anywhere`. If the box has a fixed `height`, change it to `min-height` |
| Flutter "RenderFlex overflowed" | **unconstrained Row or Column child** | Wrap the child in `Expanded` or `Flexible`. A `ListView` in a `Column` also needs `Expanded` |

**Done when:** very long, very short and empty text all keep the layout intact.

### 6. Hidden behind something else
**They say:** "the menu goes behind the picture", "dropdown is cut off", "z-index 9999 not working", "header wont stick"
**Check:** Walk up the parents in devtools. Look for `overflow` other than visible, and for `transform`, `opacity` below 1, `filter`, or `position` with `z-index`.

| If you see | It is called | Do this |
|---|---|---|
| High z-index still loses | **stacking context** | A parent traps it. Raise the z-index of that parent, or remove the property that creates the context |
| Menu is sliced at its container's edge | **overflow clipping** | Render it in the top layer (`popover` attribute, `<dialog>`) or through a **portal** (React `createPortal`, Vue `<Teleport>`, Flutter `OverlayPortal`) |
| `position: fixed` element moves with a parent | **changed containing block** | An ancestor has `transform`, `filter` or `perspective`. Move the element out of it |
| Sticky header does not stick | **sticky scroll container** | Set `top: 0`, and remove `overflow: hidden` or `auto` from ancestors, or use `overflow: clip` |

**Done when:** the element is fully visible and clickable at the top, middle and bottom of the scroll.
**Don't:** keep raising z-index. Keep a short named scale (dropdown, sticky, modal, toast).

### 7. Styles are not applying
**They say:** "i changed the color and nothing happens", "tailwind not working", "css is broken", "works local but not online"
**Check:** Inspect the element. Is the class missing from the HTML, present with no rule, or is the rule crossed out?

| If you see | It is called | Do this |
|---|---|---|
| Class present, no rule, and the code has `bg-${color}-500` | **class not generated** (dynamic name or unscanned file) | Map to full class names (`{ red: 'bg-red-500' }`). Last resort: v4 `@source inline("...")`, v3 `safelist`. For classes in a package: v4 `@source "../node_modules/pkg"`, v3 `content` path |
| Rule crossed out by a stronger one | **specificity** | Lower the winner with a single class or `:where()`. Avoid adding `!important` |
| Your plain CSS beats Tailwind v4 utilities | **cascade layers** | Unlayered CSS beats layered CSS. Move resets into `@layer base` and component CSS into `@layer components` |
| `dark:` ignores your theme button | **dark variant strategy** | v4 follows the OS by default. Add `@custom-variant dark (&:where(.dark, .dark *));` |

**Done when:** the computed style shows your value from your rule, in the production build as well.

### 8. The screen does not update after saving
**They say:** "i have to refresh to see it", "it saves but doesnt show", "deleted item is still there", "shows old data"
**Check:** Network tab after saving. Did the save succeed, was the list requested again, and did that response contain the new data?

| If you see | It is called | Do this |
|---|---|---|
| Save succeeds, list never requested again | **missing cache invalidation** | TanStack Query: return `queryClient.invalidateQueries({ queryKey })` from `onSuccess`. SWR: `mutate(key)` |
| Next.js page keeps the old data | **server cache not revalidated** | In the Server Action: `updateTag(tag)` (Next 16) or `revalidatePath(path)`. One-argument `revalidateTag(tag)` is deprecated, and `revalidateTag(tag, 'max')` serves stale data first |
| `items.push(x)` or `obj.a = 1`, then setState | **state mutation** | React: pass a new value, `[...items, x]`, `map`, `filter`. Flutter: change it inside `setState` or notify listeners |
| Vue or Svelte value stops updating | **lost reactivity** | Do not destructure or replace a Vue `reactive()` object: use `ref` or `toRefs`. Svelte 5: use `$state`, do not destructure it, reassign `$state.raw` |
| Correct, but only after a delay | **optimistic update** | Show the change now and roll back on error: React `useOptimistic` inside an Action, TanStack `onMutate` |

**Done when:** add, edit and delete each show at once without a reload, and a failed save restores the old view.
**Don't:** call `window.location.reload()`.

### 9. Blank white screen
**They say:** "its just white", "nothing shows", "app crashed", "works on my pc but blank when deployed", "grey screen"
**Check:** Read the first red error in the browser console, Metro or `flutter logs`. Then look for 404s on JS files in the Network tab. For "hydration" errors go to entry 21.

| If you see | It is called | Do this |
|---|---|---|
| "Cannot read properties of undefined" | **uncaught render error** | Fix the cause: the data is not there yet, so handle loading and empty. Then add an **error boundary** (`react-error-boundary`, Next `error.tsx`, Vue `onErrorCaptured`, Flutter `ErrorWidget.builder`). Without one, React removes the whole UI |
| JS files return 404 or HTML after deploy | **wrong base path** | Vite: set `base` to the subfolder |
| Home works, refresh on `/about` is a 404 | **missing SPA fallback** | Make the host rewrite unknown paths to `index.html` |
| Undefined key or URL in production only | **missing environment variable** | Tell the user which name to set on the host; they enter the value and redeploy. Client code only sees `VITE_`, `NEXT_PUBLIC_` or `EXPO_PUBLIC_` names. Never put secrets in those |

**Done when:** the production build opens with no console errors, and a forced error shows a message with a retry button.

### 10. Click does nothing
**They say:** "button not working", "cant click it", "have to click twice", "clicking the X opens the card"
**Check:** Run `document.elementFromPoint(x, y)` at the button. If another element comes back, it is covered. If the button comes back, log inside the handler. If the handler does run, the click is fine: fix the action, and show its error.

| If you see | It is called | Do this |
|---|---|---|
| Another element is returned | **overlay capturing pointer events** | Unmount the closed overlay, or give it `pointer-events: none` (RN `pointerEvents="none"`, Flutter `IgnorePointer`) |
| Handler never runs, no error | **handler not attached** | Check `onClick={fn}` and not `onClick={fn()}`. In Next, the component needs `'use client'`. Fix hydration errors first |
| Inner button also triggers the card | **event bubbling** | `event.stopPropagation()` on the inner button. Do not nest a button in a link |
| Page reloads on click | **implicit form submit** | A button in a form defaults to submit. Use `type="button"`, or `preventDefault()` in `onSubmit` |

**Done when:** one click or tap, and the Enter key, each run the action exactly once.

### 11. No feedback, or it sends twice
**They say:** "button feels dead", "dont know if it worked", "it ordered two times", "just says nothing when empty"
**Check:** Slow the network to 3G and double-click. Watch the button, the number of requests, and what appears on success, failure and no data.

| If you see | It is called | Do this |
|---|---|---|
| No visual change on press | **missing interaction states** | Add hover, `:active`, `:focus-visible` and disabled styles. RN: `Pressable` with a `pressed` style. Flutter: `InkWell` |
| Works, but silent while waiting | **pending state** | Disable the button and change its label. React: `useActionState`, or `useFormStatus` in a child of the form (in the form's own component it stays false) |
| Two requests or two records | **double submit** | Block while pending, and add an **idempotency key** or unique constraint on the server. The button alone is not enough |
| Nothing said at the end | **success and error feedback** | Inline message next to the cause. Use a toast only for brief, non-critical news |
| Blank area while loading, empty or failed | **missing UI states** | Build four states per data view: loading, empty (with a next step), error (with retry), ready |

**Done when:** a double-click on slow 3G makes one record, and each of the four states can be shown.

### 12. It never stops loading
**They say:** "infinite loop", "keeps calling the api", "too many re-renders", "spinner forever", "loads twice"
**Check:** Is the same request repeating? Find the `useEffect` that sets state, and log its dependencies to see which one changes every time.

| If you see | It is called | Do this |
|---|---|---|
| Object, array or function in the dependency list | **unstable effect dependency** | Create it inside the effect and depend on plain values such as `id` |
| Effect sets a state it depends on, or "Too many re-renders" | **effect feedback loop** | Use `setCount(c => c + 1)`, or compute the value during render without an effect. Also check for `onClick={setX(1)}`: it must be `onClick={() => setX(1)}` |
| Exactly twice, in development only | **Strict Mode double run** | Expected. Add a cleanup function. Do not remove Strict Mode |
| Old result replaces the newer one | **race condition** | Use an `ignore` flag or `AbortController` in cleanup, or a query library |
| One request, spinner stays | **unhandled failure path** | Clear loading in `finally` and show the error |

**Done when:** opening the page makes each request once in production, and a failed request ends the spinner.
**Don't:** silence the dependency lint rule or empty the list to stop the loop.

### 13. Form problems
**They say:** "cant type in the box", "loses focus after one letter", "it clears everything on error", "zooms in when i tap"
**Check:** Type, submit empty, submit bad data, and use the browser's autofill. Note which step fails.

| If you see | It is called | Do this |
|---|---|---|
| Typing has no effect | **controlled input without onChange** | Pair `value` with `onChange`, or use `defaultValue` |
| Focus lost after each letter | **component remounting** | Move the component definition out of the parent's body, and use a stable `key` (not random) |
| Errors late, vague or all at the top | **inline validation** | Validate on blur and on submit. Put the message beside the field, link it with `aria-describedby`, keep the typed values. Validate again on the server |
| Autofill or the wrong keyboard | **input semantics** | Real `<label for>`, stable `name`, correct `type`, `autocomplete="username"` on a login email, `"current-password"`, `"one-time-code"`, and `inputmode="numeric"` for codes |
| iPhone zooms in on tap | **iOS input zoom** | Input font size of 16px or more. Do not disable zoom |

**Done when:** the form can be filled by autofill and by keyboard alone, and a failed submit keeps every value.

### 14. The phone keyboard covers the input
**They say:** "cant see what im typing", "keyboard hides the button", "input goes under keyboard"
**Check:** Test on a real phone or emulator with the lowest field. Identify the stack, then read its row.

| If you see | It is called | Do this |
|---|---|---|
| React Native or Expo | **keyboard avoidance** | `KeyboardAvoidingView` with `behavior` set on both platforms (Expo suggests `padding`), and `keyboardVerticalOffset` for the header height. Long forms: `KeyboardAwareScrollView` from `react-native-keyboard-controller` |
| Flutter | **bottom view inset** | Keep `Scaffold.resizeToAvoidBottomInset` true (the default) and make the body scrollable. Bottom sheets: `isScrollControlled: true` and padding from `MediaQuery.viewInsetsOf(context).bottom` |
| Web, bar fixed to the bottom | **visual viewport resize** | The keyboard does not change `dvh` by default. Prefer normal flow or sticky over fixed. Otherwise use `interactive-widget=resizes-content` where supported, or the `visualViewport` API |

**Done when:** on iOS and Android, the focused field and the submit button can both be reached with the keyboard open.

### 15. Popup problems
**They say:** "background still scrolls", "cant close the popup", "popup is behind", "tab goes to the page behind"
**Check:** Grep for a hand-made `<div class="modal">`. Try Esc, Tab, an outside click, and scrolling behind it.

| If you see | It is called | Do this |
|---|---|---|
| Hand-made div with keyboard problems | **missing focus trap** | `<dialog>` opened with `showModal()` (not the `open` attribute, which is not modal): it makes the page behind inert, closes on Esc and sits in the top layer. Or use a tested library such as Radix |
| Page behind scrolls | **scroll lock** | `overflow: hidden` on `<html>` while open, and `overscroll-behavior: contain` on the panel's scrolling element (Safari ignores it if nothing overflows). If the page then shifts sideways, add `scrollbar-gutter: stable` to `<html>` |
| Outside click does nothing | **light dismiss** | `closedby="any"` on the `<dialog>` (Baseline since 2026), or handle a click on the backdrop for older browsers |
| Android back button leaves the app | **back handling** | RN `Modal`: handle `onRequestClose`. Flutter: `showDialog` handles it |

**Done when:** Esc and a visible close button both close it, focus returns to the opener, and the page behind stays still.

### 16. Back or refresh loses things
**They say:** "refresh takes me home", "back button exits", "filters reset", "it logs me out on reload", "cant share the link"
**Check:** Set a filter, open an item, press back, then refresh. Is the lost value held only in component state?

| If you see | It is called | Do this |
|---|---|---|
| Tab, filter, search or page number lost | **URL state** | Store it in search params: `router.push` for steps users go back to, `replace` for typing. In Next, wrap `useSearchParams` in `<Suspense>` |
| Screens switched with `useState` | **missing routing** | Give each screen a route (Next, React Router, Vue Router, SvelteKit, Expo Router, `go_router`) |
| Draft, cart or theme lost | **persisted state** | `localStorage` with a try/catch, or the server. RN: AsyncStorage. Tokens: httpOnly cookie on the web, SecureStore in Expo |
| List jumps to the top on back | **scroll restoration** | Use the router's own restoration and cache the list data. Avoid `Cache-Control: no-store` on the page, which can block the back/forward cache |

**Done when:** pasting the URL in a new tab shows the same view, and back returns to the same place.

### 17. Slow to open
**They say:** "site takes forever", "loading is slow", "lighthouse is red", "make it faster"
**Check:** Run Lighthouse on a production build, not the dev server. Good is LCP 2.5s or less, INP 200ms or less, CLS 0.1 or less, at the 75th percentile. Ask which part of LCP is largest.

| If you see | It is called | Do this |
|---|---|---|
| Large hero image, or it is lazy-loaded | **LCP image optimisation** | Right size, AVIF or WebP, `srcset`, `fetchpriority="high"`, never `loading="lazy"`. Next 16: `loading="eager"` or `preload` on `<Image>` (`priority` is deprecated). Lazy-load only images below the fold |
| Large JS file | **code splitting, tree shaking** | Measure first: `npx next analyze` (Next 16.1+), or `rollup-plugin-visualizer` for Vite. Then `import()`, `React.lazy` or `next/dynamic`, and replace heavy packages |
| Empty HTML, content appears after JS | **client-side rendering** | Render on the server or at build time (SSR, SSG), and stream slow parts with `<Suspense>` |
| Requests start one after another | **request waterfall** | Start them together with `Promise.all`, or fetch in the server component or loader |
| First byte is late | **slow TTFB** | Backend or hosting problem: caching, CDN, database. Frontend changes will not fix it |

**Done when:** the metric that failed now passes on the production build, with before and after numbers.
**Don't:** add memoisation. It does not help loading.

### 18. Laggy typing or scrolling
**They say:** "typing is delayed", "scroll is stuttering", "app gets slow with many items", "it freezes when i click"
**Check:** Record in the Performance panel or React DevTools Profiler (RN and Flutter: release or profile build). Is the time in component renders, layout, or your own function?

| If you see | It is called | Do this |
|---|---|---|
| Whole page renders on each key | **unnecessary re-renders** | Move the state down into the input. Then `memo` on the slow child with `useDeferredValue`. React Compiler memoises automatically if it is enabled |
| Hundreds of rows in the DOM | **list virtualisation** | TanStack Virtual or `react-window`. RN: `FlatList` with `getItemLayout`, or FlashList v2 (New Architecture only). Flutter: `ListView.builder`. Lighter option: `content-visibility: auto` with `contain-intrinsic-size` |
| A request or heavy work on every key or scroll event | **debounce, throttle** | Debounce search (about 300ms, rule of thumb). Use `IntersectionObserver` and not scroll handlers |
| "Forced reflow" in the trace | **layout thrashing** | Read all sizes first, then write. No `offsetHeight` inside a loop that sets styles |
| One task over 50ms | **long task** | Split it with `scheduler.yield()` (fall back to `setTimeout`), or move it to a Web Worker or Flutter `compute()` (no help on Flutter web, where it runs on the same thread) |
| Touch or wheel listener on an element | **non-passive listener** | `{ passive: true }` if it never calls `preventDefault()` |

**Done when:** typing in the slowest screen, with 1,000 rows, shows no task over 50ms.

### 19. The page jumps while loading
**They say:** "things move around", "i clicked the wrong thing because it moved", "layout shifts", "text changes size"
**Check:** Performance panel, Layout Shifts track: it names the element that moved.

| If you see | It is called | Do this |
|---|---|---|
| Image or video pushes content | **missing dimensions (CLS)** | `width` and `height`, or `aspect-ratio`. Next `<Image fill>` needs a sized, positioned parent |
| Spinner replaced by taller content | **skeleton screen** | Placeholder with the same size as the final content |
| Text reflows when the font arrives | **font swap (FOUT)** | `next/font`, or preload with a fallback tuned by `size-adjust`, or `font-display: optional` |
| Banner, ad or cookie bar appears on top | **late-injected content** | Reserve `min-height`, or overlay it |

**Done when:** CLS is 0.1 or less on a throttled reload.

### 20. Janky animation
**They say:** "animation is not smooth", "it stutters", "feels robotic", "just appears suddenly", "make it feel nice"
**Check:** Which properties change? Grep `transition: all`, `animate`, `width`, `height`, `top`, `left`. If frames are smooth but it feels wrong, the timing is at fault.

| If you see | It is called | Do this |
|---|---|---|
| Animating size, position, margin or shadow | **not compositor-only** | Animate only `transform` and `opacity`. Use `will-change` sparingly. RN: Reanimated on the UI thread. Flutter: `AnimatedBuilder` with a `child`, `FadeTransition` |
| Item must move to a new place in the layout | **FLIP** | Motion's `layout` prop, Svelte `animate:flip`, Vue `<TransitionGroup>`, or a view transition |
| Smooth but stiff or slow | **easing and duration** | Ease-out to enter, ease-in to leave, about 150 to 300ms (rule of thumb). A **spring** for things the user drags |
| Vanishes with no exit | **exit animation** | The element unmounts first. Use Motion `<AnimatePresence>`, Vue `<Transition>`, Svelte `transition:` |
| Hard cut between pages | **view transitions** | `document.startViewTransition()`, or `<ViewTransition>` in React 19.3 inside `startTransition` |

**Done when:** no dropped frames on a mid-range phone, and `prefers-reduced-motion: reduce` removes large movement.

### 21. Flash or flicker
**They say:** "white flash in dark mode", "flickers on refresh", "shows logged out for a second", "blinks", "unstyled for a moment"
**Check:** Reload with the CPU throttled. Is the flash the wrong theme, the wrong content, missing CSS, or on every update?

| If you see | It is called | Do this |
|---|---|---|
| Light, then dark | **theme flash (FOUC)** | Set the class or `data-theme` in a small inline script in `<head>`, before paint, with `suppressHydrationWarning` on `<html>`. `useEffect` runs too late. Also set `color-scheme` for scrollbars and form controls |
| "Hydration" error, content swaps | **hydration mismatch** | Remove `Date`, `Math.random`, `localStorage` and `typeof window` checks from render, and fix invalid nesting (`<div>` in `<p>`). Browser-only part: `<Suspense>` with `use(browser())` in React 19.3, or `dynamic(..., { ssr: false })` in a Client Component |
| Login screen shows before the app | **unresolved auth state** | Treat "unknown" as its own state, or check the session on the server |
| List blinks on each refetch | **discarded previous data** | Keep the old data while fetching (TanStack `placeholderData: keepPreviousData`), and use stable keys |

**Done when:** ten hard reloads in dark mode show no light frame and no hydration warning.

### 22. Not usable by everyone
**They say:** "make it accessible", "keyboard doesnt work", "screen reader", "client asked for WCAG"
**Check:** Run axe or Lighthouse accessibility, then unplug the mouse and use Tab, Enter and Esc. Automated tools find only part of the problems.

| If you see | It is called | Do this |
|---|---|---|
| `<div onClick>` | **semantic HTML** | `<button>` for actions, `<a href>` for navigation, in preference to ARIA roles. RN: `accessibilityRole`. Flutter: `Semantics` |
| `outline: none` | **focus indicator** | A visible `:focus-visible` outline |
| Icon button, image or input with no name | **accessible name** | `aria-label`, `alt` (empty if decorative), `<label>`. RN: `accessibilityLabel` |
| Error shown only in red, or silently | **colour alone, live region** | Add text or an icon, and announce it with `role="alert"` or `role="status"` |

**Done when:** the main task can be completed with the keyboard only, and axe reports no violations.

## Quick glossary

| They describe | Term |
|---|---|
| Three-line menu / the panel it slides out | hamburger button / drawer |
| Row of icons at the bottom of an app | tab bar (bottom navigation) |
| Little message that pops up and goes away / bar across the top with news | toast (snackbar on Android) / banner |
| Box that blocks the page until you answer | modal dialog |
| Panel that slides up from the bottom | bottom sheet |
| Small box attached to a button, can hold controls / tiny text on hover | popover / tooltip (never the only place for key information) |
| Menu from right-click / from three dots | context menu / overflow (kebab) menu |
| Grey loading shapes / spinning circle | skeleton / spinner |
| Home > Shoes > Red | breadcrumbs |
| Dropdown you can type in / search box that opens with Ctrl+K | combobox (autocomplete) / command palette |
| On/off slider / joined buttons, pick one | switch (toggle) / segmented control |
| Small rounded label / removable or clickable one | badge (pill) / chip (tag) |
| Click a question and the answer opens | accordion (one section: disclosure) |
| Sliding pictures / slides that click into place / click a picture to see it big | carousel / scroll snap / lightbox |
| Step 1, 2, 3 at the top / plus and minus for a number | stepper / number stepper |
| Page numbers / loads more as you scroll / drag down to reload | pagination / infinite scroll / pull to refresh |
| Header that stays on top | sticky header |
| Big first section with a headline | hero section |
| The main button / round button floating in the corner | call to action (primary button) / floating action button (FAB) |
| Boxes of different sizes fitted together / Pinterest-style columns | bento grid / masonry layout |
| Scrolling line of logos or text | marquee |
| Background moves slower than the front | parallax |
| Things appear as you scroll / scroll drives the animation back and forth | scroll-triggered reveal / scroll-linked animation (scrubbing) |
| Frosted glass / soft puffy same-colour look | glassmorphism (`backdrop-filter`) / neumorphism |
| Items appear one after another | staggered animation |
| Screen shown when there is nothing yet | empty state |
