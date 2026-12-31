<p align="center">
  <img src="assets/hero.svg" width="100%" alt="A misty forest at dawn that stutters, then moves smoothly. Subtitles: &quot;fix the lag&quot;, and below it, &quot;Draw the trees with GPU instancing, reuse the bullets&quot;. Title: fix-vague-prompts.">
</p>

**You say it in plain words. Your coding agent hears it from a software engineer.**

You type "fix the lag". The agent guesses, changes something random, and the game still lags. So you type it again. "Lag" has more than ten different causes, and each has its own name and its own fix. This skill looks at your project, finds out which one you have, says it in engineer terms, fixes it and checks it.

```bash
npx skills add AtlasRoX/fix-vague-prompts
```

Works with Claude Code, Antigravity, Kiro, Cursor, Codex, Copilot, OpenCode and other tools that read [Agent Skills](https://agentskills.io). [More ways to install](#install)

## What you say, what your agent hears

<p align="center">
  <img src="assets/still-stairs.svg" width="49%" alt="A knight on castle stairs whose feet float, then stand on the steps. &quot;legs look wrong on the stairs&quot; becomes &quot;Add foot IK, plant each foot on its own step&quot;.">
  <img src="assets/still-shop.svg" width="49%" alt="A shop at night hands over two parcels, then one. &quot;sometimes it buys 2 times&quot; becomes &quot;Add an idempotency key to the order&quot;.">
  <img src="assets/still-zombies.svg" width="49%" alt="Zombies pressed against a wall, then walking around it. &quot;zombies are dumb, they get stuck&quot; becomes &quot;Use pathfinding, plus agent separation&quot;.">
  <img src="assets/still-phone.svg" width="49%" alt="A page too wide for a phone, then one neat column. &quot;its messed up on my phone&quot; becomes &quot;Set the viewport, stack the columns&quot;.">
</p>

| You type | What the agent may find, and work on |
|---|---|
| "it freezes when the first enemy comes" | **Shader compile hitch**: prewarm the materials while loading |
| "he is skating when he walks" | **Stride matching**: playback speed tied to real ground speed |
| "hair looks like plastic" | **Spring bones** |
| "page jumps when it loads" | **Cumulative layout shift**: reserve space for images and fonts |
| "make it look good" | **Visual hierarchy**, a spacing scale and a type scale |
| "make no mistakes" | Reproduce it, fix it, run the check again |

## How it works

<picture>
  <source media="(max-width: 600px)" srcset="assets/how-it-works-phone.svg">
  <img src="assets/how-it-works.svg" width="100%" alt="Four film frames about a lighthouse keeper with a flickering lamp. You say it. It checks your project. It names the cause. It fixes and proves it.">
</picture>

The word alone is not enough. A fancy term on the wrong problem makes things worse, so every entry has a quick check that separates the possible causes before anything is changed.

You get an answer that opens like this, ready to reuse as your next prompt:

> **In engineer terms:** "The walk clip is made for flat ground, and `player.js` only checks the ground under the body's centre, so feet float above or cut into the stairs. Add **foot IK**: raycast under each foot, solve each leg with **two-bone IK**, and lower the pelvis so the lower foot can reach. Done when each planted foot rests on its own step."

## Install

**Most tools, one command** (needs a recent Node.js; add `-g` for all your projects):

```bash
npx skills add AtlasRoX/fix-vague-prompts
```

**Claude Code, as a plugin:**

```text
/plugin marketplace add AtlasRoX/fix-vague-prompts
/plugin install fix-vague-prompts@fix-vague-prompts
```

<details>
<summary><b>By hand, for each tool</b></summary>

<br>

Copy the folder `skills/fix-vague-prompts` into the place your tool reads.

| Tool | In one project | For all projects |
|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Google Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` |
| Kiro | `.kiro/skills/` | `~/.kiro/skills/` |
| Cursor (now Grok Build) | `.agents/skills/` or `.cursor/skills/` | `~/.cursor/skills/` |
| OpenAI Codex | `.agents/skills/` | `~/.agents/skills/` |
| GitHub Copilot, VS Code | `.github/skills/` or `.agents/skills/` | `~/.copilot/skills/` |
| Windsurf (now Devin Desktop) | `.agents/skills/` | `~/.agents/skills/` |
| OpenCode | `.agents/skills/` | `~/.config/opencode/skills/` |
| Cline | `.cline/skills/` | `~/.cline/skills/` |
| Gemini CLI | `.agents/skills/` | `~/.gemini/skills/` |

These paths come from each tool's documentation in December 2026.

</details>

<details>
<summary><b>It does not start by itself</b></summary>

<br>

Agents sometimes skip skills for very short prompts. One extra line makes it more reliable. Pick the file for your tool:

| Tool | What to do |
|---|---|
| Claude Code | Nothing if you installed the plugin, which does this for you. Otherwise add the line from [always-on/rule.md](always-on/rule.md) to `CLAUDE.md` |
| Codex, Antigravity, Copilot, Windsurf, OpenCode and others | Add the same line to `AGENTS.md` |
| Kiro | Copy [always-on/kiro-steering.md](always-on/kiro-steering.md) to `.kiro/steering/fix-vague-prompts.md` |
| Cursor | Copy [always-on/cursor-rule.mdc](always-on/cursor-rule.mdc) to `.cursor/rules/fix-vague-prompts.mdc` |

</details>

## Use

Type the way you always do. The skill starts by itself when a request is vague and stays out of the way when it is already precise.

- To call it yourself: `/fix-vague-prompts fix the lag` (`$fix-vague-prompts` in Codex).
- To get a better prompt without changing code: "rewrite this prompt for a coding agent: ...".

## What it knows

| File | Area |
|---|---|
| [game-performance.md](skills/fix-vague-prompts/references/game-performance.md) | Lag, stutter, freezes, loading, memory, heat |
| [game-animation-and-feel.md](skills/fix-vague-prompts/references/game-animation-and-feel.md) | Animation, movement, camera, physics, combat feel |
| [game-visuals-and-audio.md](skills/fix-vague-prompts/references/game-visuals-and-audio.md) | Materials, light, shadows, effects, sound |
| [game-world-and-systems.md](skills/fix-vague-prompts/references/game-world-and-systems.md) | Enemies, levels, terrain, saving, multiplayer |
| [app-frontend.md](skills/fix-vague-prompts/references/app-frontend.md) | Web and mobile screens, plus the names of UI parts |
| [app-backend-and-bugs.md](skills/fix-vague-prompts/references/app-backend-and-bugs.md) | Errors, login, data, deploy, security, AI features |
| [other-engines.md](skills/fix-vague-prompts/references/other-engines.md) | The same techniques in Roblox, GameMaker, Phaser, Pygame and plain canvas |
| [new-features.md](skills/fix-vague-prompts/references/new-features.md) | "Add login", "make an app like Uber" |

Game entries name the real API for Three.js, Unity, Unreal and Godot where they differ. The files are also good to read on their own if you want to learn the words.

## Test results

Small test projects with planted bugs, December 2026, 2 to 5 runs per case and version. These are small samples, so read them as a sign, not as proof.

**The lag test, measured in a real browser** (3000 trees, integrated AMD graphics):

| Version | Draw calls per frame | Time per frame |
|---|---|---|
| Original game | about 7800 | 62 ms |
| Fixed by Claude Haiku with the skill (4 runs) | 57 to 167 | 2.1 to 2.9 ms |
| Fixed by Claude Haiku without the skill (3 runs) | 55 to 62 | 2.2 to 3.2 ms |

On this simple test both are equally fast. The difference shows on problems that are harder to name.

**What the skill changes:**

- **Smaller models find the right fix more often.** Asked "sometimes it buys 2 times", Claude Haiku added the needed server-side fix in 8 of 10 runs with the skill and in 0 of 3 without it. For the legs on the stairs, 3 of 3 runs passed every check with the skill and 0 of 3 without it.
- **Strong models already find most fixes.** Claude Opus repaired these projects without help. There the gain is the engineer version of your request, which appeared in every run with the skill.
- **It stays quiet on precise requests.** It did not start in any of the 9 runs with an exact instruction.

**Tried in other tools** with the prompt "fix the lag": Kiro CLI and GitHub Copilot CLI loaded the skill, fixed the right causes and gave the engineer version. Antigravity CLI loaded the skill as its first step, but its non-interactive mode blocked a command before it could finish. Codex, Cursor and OpenCode have only been checked for correct installation.

<details>
<summary><b>Does it slow the agent down?</b></summary>

<br>

A little, sometimes. There are no scripts, servers or extra agents. The agent reads one short instruction file and normally one reference file, together with your code. It does not ask you to approve a plan. In the tests above, Claude Opus took between 7% less and 18% more time on average with the skill.

The Claude Code plugin also adds one sentence when a session starts, to remind Claude that the skill exists. Nothing runs on each prompt.

</details>

## Limits

- The agent works from your code. If it cannot run your project, you have to look at the result yourself. The skill makes it say so and tells you what to check.
- Engines other than Three.js, Unity, Unreal, Godot, Roblox, GameMaker, Phaser, Pygame and plain canvas get only the general method.
- Names change. The references were checked in December 2026 and tell the agent to confirm names on newer versions.
- If you have hundreds of skills installed, some tools hide the descriptions and skills stop starting by themselves. Use the extra line above, or remove skills you do not use.

## Contribute

The most useful contribution is a sentence you typed again and again until you learned the right word. [Tell us the word](../../issues/new?template=missing-word.md), or read [CONTRIBUTING.md](CONTRIBUTING.md) to add it yourself.

## License

[MIT](LICENSE)

<p align="center">
  <img src="assets/end-card.svg" width="100%" alt="The same forest at the end of the day. &quot;say it your way&quot;. Your agent gets it the engineer way. Made by GhostCache.">
</p>

<p align="center">Made by <a href="https://github.com/AtlasRoX"><b>GhostCache</b></a></p>
