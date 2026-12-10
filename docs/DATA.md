# Data contract for the scheduled tasks

The site is static. Three scheduled Claude tasks write JSON into `public/data/`
on `main`, and the site rebuilds on every push. Your saved activity (quiz
answers, flashcards, predictions) lives on the separate `state` branch, which
is never deployed. Types are in `src/lib/types.ts`; `npm run validate` checks
everything below and **must pass before every commit**.

All dates are Shanghai dates (`Asia/Shanghai`), `YYYY-MM-DD`.

## Daily task (weekdays, ~06:45 Shanghai)

1. Clone `main` and fetch the `state` branch:
   `git fetch origin state:state` (ignore an error if it doesn't exist yet).
   Read state files with `git show state:<path>`.
2. Write `public/data/days/<today>.json` (`Day` type):
   - `top`: 3 items `{h, d}`, most important first.
   - `sections`: always these ids, in this order, with these names:
     `westpac` Westpac · `banks` Big four banks · `hk` Hong Kong · `citi` Citi ·
     `regulation` Regulation · `wealth` Wealth & super ·
     `business` Business banking · `china` Australia–China · `global` Global.
     Each has `minutes` (full read time, deep dives included) and 2–4
     `items` `{h, d, why, more, sources:[{title,url,paywalled?}], when?, mention?}`.
     `d` is the 2–3 sentence summary for skimming. `more` is the in-depth
     read the user opens on topics that interest him: 3–5 parts `{h, p}`
     (paragraphs inside `p` separated by a blank line), about 250–450 words
     per story. Useful parts: Background (how we got here, how the mechanism
     works), The numbers (verified, dated, explained), What it means for
     Westpac and the banks, Different views, What to watch next (verified
     dates only). Explain jargon in passing. General teaching context is
     fine; every specific number, date, name or quote must come from a
     source you saw.
     On a quiet topic, `items: []` and a `background: {h, d}` explainer that
     hasn't been used in the last 10 days.
   - Every section ends with `check`: exactly 3 multiple-choice questions
     (type `CheckQuestion`) that train cause-and-effect thinking, never
     number or name recall. Patterns: "Because X happened, what is the most
     likely effect on Y?", "Which mechanism best explains why X led to Y?",
     "If X continues, what would you expect for Y?", "What would most weaken
     the link between X and Y?", "Why does X matter more for Westpac than
     for Z?". Ground each in the section's facts (a figure may appear in the
     stem, but the answer must turn on the mechanism). 4 options; distractors
     are real misconceptions (wrong direction, wrong mechanism, correlation
     as cause, cash rate vs funding costs). Vary the correct index across
     questions. `explain`: 1–3 sentences giving the causal chain (A → B → C)
     and why the most tempting wrong option is wrong. Cover different links
     across the 3 (direct effect, second-order effect for the bank, what
     would change the outcome). Ids `<date>-<sectionId>-c<n>`. Do not write
     `soWhat` any more.
   - `readMinutes`: time to skim the summaries, aim 10–15.
   - `fullMinutes`: time to read everything including deep dives (~200 words a minute).
   - `primer`: 2–4 `{term, text}` concepts used in today's stories, not
     repeated from the last 10 days.
   - `quiz`: just the daily written question,
     `[{id: "<date>-q1", type: "written", q, topic}]`: an "explain why"
     question tying together the day's biggest cause-and-effect story. The
     app's Quiz tab reviews wrong section answers itself.
   - `chinese`: one real Chinese finance headline rewritten at HSK 2,
     `segments` with `py` only on the 3–5 new words, `english`, `original`
     (real URL), `words`. New words must not already be in
     `public/data/cards/deck.json`.
   - `marked`: if `state:days/<previous weekday>.json` has a written answer,
     mark it: `{date, q, score (0–10), feedback, model}`.
   - `markets`: `{summary, forWestpac, extras}` where `extras` holds what the
     price feed can't: RBA cash rate (with market-implied next move),
     Australia 10-year yield, and anything else notable, as
     `{name, sub, value, change?}`. Never invent a number: leave it out.
3. Append today's new Chinese words to `public/data/cards/deck.json` with
   `deck: "Finance words"` and ids `fin-<date>-<n>`.
4. Weakest topics: read the last 14 `state:days/*.json`. Section answers
   are saved under the question id (and `review:<id>` for re-tries); use
   them for progress accuracy and to pick which mechanisms to test again.
5. Update `public/data/index.json`: `latest` = today, prepend to `days`.
6. Update `public/data/progress.json` (`Progress` type) from the state
   branch: streak = consecutive weekdays with `opened`, quiz accuracy over
   30 days, written average, predictions tally, `wordsKnown` = cards in
   `state:cards.json` with `box >= 3`, weakest = 3 lowest-accuracy topics.
7. PDF inbox: for each `state:inbox/*.pdf` not yet processed, extract
   vocabulary into `state:pending-cards.json` (`{cards: Card[]}`, ids
   `pdf-<file>-<n>`, `deck` = the PDF's lesson name), then delete the PDF on
   the `state` branch. This is the one write the task makes to `state`.
8. `npm run validate`, then commit and push `main`.

## Predictions (set by the Monday daily run, scored by the Friday weekly task)

- Monday: if `public/data/predictions/<monday>.json` already exists, keep it. Otherwise write it:
  `{week, question, options:[a,b], now, closesAt (Monday 23:00 Shanghai, ISO),
  claude: base64(JSON {call, justification})}` and set
  `index.currentPrediction`. Questions rotate: RBA, AUD/CNY or AUD/USD
  level, ASX 200 or Westpac weekly direction, Hang Seng direction. A clear
  yes/no answer by Friday's close.
- Friday evening (weekly digest task, after the markets close): add `result: {answer, actual, you?, claude, claudeSaw, youSaw?}`.
  Read the user's call from `state:predictions/<monday>.json`. Score both
  justifications 0–3 on `evidence`, `mechanism`, `risk`, separately from
  who was right. Append to `progress.reasoning`.

## Weekly digest (Friday evening)

Write `public/data/weeks/<monday>.json` (`Week` type) from the week's
`days/*.json`, prepend its id to `index.weeks`, score this week's prediction
(above), validate, push.

## Careers check (Tuesday morning)

Rewrite `public/data/careers.json` (`Careers` type). Only dates confirmed on
official pages get `confirmed: true`. Never invent a deadline.

## Rules for all tasks

- If WebFetch can't reach a site, work from search results, but say so in your report and prefer stories whose snippets give the facts plainly.

- Paraphrase; no long quotes. Paywalled sources (AFR): headline and link
  only, `paywalled: true`, never claim to have read them.
- Every story needs at least one real source URL.
- If validation fails, fix the data; never commit invalid data.
