# Contributing

You do not need to be an expert. If you once typed the same sentence five times and then learned the right word, that is exactly what this project needs.

## Without writing code

Open a [missing word issue](../../issues/new?template=missing-word.md) with what you typed, what was really wrong, and what it is called if you know.

## Adding or fixing an entry

Entries live in `skills/fix-vague-prompts/references/`. Each one follows the same shape:

```markdown
### The problem in plain words

**They say:** "real sentence", "another one", "with typos too"
**Check:** the cheapest way to tell the causes apart

| If you see | It is called | Do this |
|---|---|---|
| evidence in the project | **precise term** | the fix, with the real API name |

**Done when:** something that can be run or seen
**Don't:** the common wrong fix, only if there is one
```

Before you open a pull request:

- One complaint usually has several causes. List them, and make the check separate them.
- Confirm API names in the official documentation, and link the page in the pull request.
- Mark numbers that are only a guide with "(rule of thumb)".
- Keep it short. The agent reads the whole file while someone is waiting.
- Add new headings to the contents list at the top of the file.

## Testing

Test projects with planted bugs are in `evals/`. With Claude Code installed:

```bash
claude plugin validate .
claude plugin eval . --scaffold --allow-tools Write Edit --case "lag*" --runs 2
```

These are real model runs and use your own quota. Start with one case, and keep the default judge model: a larger one can cost far more than the runs themselves.
