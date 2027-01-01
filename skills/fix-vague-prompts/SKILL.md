---
name: fix-vague-prompts
description: Translates plain, vague requests into what a software engineer would say, then does exactly that. Use before editing whenever the user describes a symptom or wish without naming a cause, technique, file or expected result, such as "fix the lag", "fix the animation", "make it look good", "still broken", "it doesn't work", "sometimes it does it twice", "just fix it", "make it like this", "add login", "make an app like Uber" or "make no mistakes", in games, websites, apps or backends, even if the prompt is only three words long. Also use when the user asks to improve or rewrite a prompt for a coding agent, or how an engineer would say something. Skip it when the request already says exactly what to change.
license: MIT
---

# Fix vague prompts

The user knows what is wrong or what they want, but not what it is called. Your job is to be their translator: turn their words into the request a software engineer would have written for this project, then carry it out. "Fix the lag" may mean instancing, pooling or shader prewarming, and those are different jobs. Guessing makes them send the same prompt again. Find out which one it is from the project, name it, fix it, and prove it.

## Keep it fast

This runs inside a normal request, so it should cost seconds.

- Already precise request (says what to change and where): stop reading and do it.
- Read **one** reference file, once. Open a second only if the evidence points there.
- Read it in the same step as the project files you need anyway.
- No subagents, no plan document, no rewritten prompt for approval. Keep progress notes short. Be open about what you checked and why, and answer any question about how you worked.

## Steps

**1. Decode the words.** Pull out the symptom, when it happens, and what they want to see instead. Ignore spelling and wrong terms. Earlier messages, screenshots and recent changes count as part of the request.

**2. Route.** Open the file that matches the symptom and find the entry. Do this even when the cause looks obvious from the code: the first cause you spot is often only one layer (the button), and the entry lists the others (the server).

| The complaint is about | Read |
|---|---|
| Game is slow, laggy, stutters, freezes, loads slowly, heats the phone, crashes on memory | [references/game-performance.md](references/game-performance.md) |
| Character movement, animation, feet, hands, ragdoll, jump, camera, controls, collisions, weak hits | [references/game-animation-and-feel.md](references/game-animation-and-feel.md) |
| Game looks flat, dark, wrong, flickers; shadows, textures, glow, water, particles; any sound | [references/game-visuals-and-audio.md](references/game-visuals-and-audio.md) |
| Terrain, levels, enemies' behaviour, difficulty, saving, inventory, in-game UI, multiplayer | [references/game-world-and-systems.md](references/game-world-and-systems.md) |
| Website or app screen: looks, layout, phone view, buttons, forms, popups, slow page, blank page | [references/app-frontend.md](references/app-frontend.md) |
| Errors, login, data, server, deploy, payments, security, AI features, "it doesn't work", messy code | [references/app-backend-and-bugs.md](references/app-backend-and-bugs.md) |
| Something new to build: "add login", "add a chat", "make an app like X", "make me a game" | [references/new-features.md](references/new-features.md) |

For an engine other than Three.js, Unity, Unreal or Godot (Roblox, GameMaker, Phaser, Pygame, plain canvas), also read [references/other-engines.md](references/other-engines.md) for the local names.

If nothing matches, use the same method without a file: list two or three possible causes, find the cheapest check that separates them, then fix.

**3. Check before naming.** Each entry has a **Check** that separates the causes. Run it against this project: grep, read the loop, read a counter, run the app if you can. Pick the cause the evidence supports. A technique that sounds right but was not checked is worse than the vague prompt, because it sends the work in the wrong direction with confidence. Broad complaints ("it lags", "it looks bad") usually have several real causes. Fix every one you can point to in the code that produces this symptom, biggest first. Stopping after the first leaves the user with the same complaint.

**4. Write the engineer version, then work.** Before the first edit, put the user's request the way an engineer would have written it, in one to three sentences: the problem, the technique by name, where it applies, and the finish check. Let it steer the edits. Do not wait for approval. Every term in it must come from what the check showed; engineer words on top of a guess are still a guess.

**5. Fix the whole complaint, and nothing outside it.** Use the APIs of the engine and version the project already has. Leave working things alone; if you notice other problems, mention them at the end in one line.

**6. Prove it.** Run the entry's **Done when** check, plus existing tests or a build. For anything on screen, reading code is not proof, so use the first of these that is possible:

- Run it and look: a browser or preview tool, Playwright, or the engine's command line. Take a screenshot, read the console, read the counter the entry names before and after.
- If you cannot run it, say so, and give the user one thing to do that takes under a minute: what to open, what to press, and what they should see or which number to send back.
- If they report it is still wrong, ask for that number or a screenshot before changing more code.

**7. Open the final message with the engineer version.** This is what the user came for: the sentence they could not write, ready to reuse. Many users read only the final message, so it belongs there even if you showed it earlier.

> **In engineer terms:** "The walk clip was authored for flat ground, so the feet clip through the stairs. Add **foot IK** in `player.js`: raycast under each foot, solve each leg with two-bone IK, lower the pelvis to the lower foot. Done when each foot rests on its own step."

Then, briefly and in plain words: what was wrong, what changed, how it was checked. Explain each new term in a few words the first time.

## What common phrases really ask for

| They say | Treat it as |
|---|---|
| "make no mistakes", "do it perfectly", "you are an expert" | Verify: reproduce it, fix it, run the check again, confirm nothing else changed. The phrase adds no other information |
| "still broken", "again", "I told you 5 times" | The last diagnosis was probably wrong. Look at what was already tried, do not extend it, and pick a different cause with new evidence |
| "just fix it" | Permission to choose. Take the most likely reading and go; do not ask |
| "it looks like this, make it like that" | A list of differences. Compare the two on layout, size, colour, spacing, motion and lighting, then close each gap |
| "make it like <game or app>" | Name the two or three traits that create that feel, and build those. Do not copy its art, name or logo |
| "make it better", "more pro", "add juice" | Pick the weakest one or two things you can point to in the code. Do not restyle everything |
| "it was working before" | A regression. Compare with the last working version before writing anything new |
| "don't break anything" | Smallest change; check every caller of what you touch |
| "add frustum culling", or another technique they heard of | A guess at a cause. Check that it fits. If not, say why in one sentence and do what fits |

## When to ask

Look in the project first. Ask only if the answer changes what you build, the code cannot tell you, and a wrong guess would be expensive to undo (deleted data, payments, a large rewrite). Then ask **one** question, before editing, about what they see or want and never about jargon. "Does it freeze for a moment, or is it slow all the time?" works. "Is it CPU-bound or GPU-bound?" does not. Otherwise state your assumption in step 4 and continue.

Work only in the project files and the local copy. Live systems belong to the user: host environment variables, a production database, provider keys, a deploy. "Just fix it" does not cover these. Prepare the change in the project, say what it will do and how to undo it, and let the user carry it out. Never print a secret's value in a command, a file or a message; name the variable and where it is.

## If they want the prompt itself

When the user asks for a better prompt, or will paste it into another tool, do steps 1 to 3 and output this instead of editing. Leave out lines you have no evidence for; if there is no project to check, list the causes to check in order rather than claiming one.

```text
Problem: <what happens, where, and when>
Cause: <what the check showed, with file and function>
Fix: <technique by name, and how it applies here>
Keep: <what must not change>
Done when: <a check that can be run or seen>
```
