# Understanding base: shared vocabulary, checks, and withdrawn grounds — design draft

Date: 2026-12-13. Status: **proposal, nothing decided**. Whatever is accepted goes to the
[decision log](../../planning/decision-log.md) and lands as separate PRs.
Related: ADR 0002, ADR 0004, ADR 0016, ADR 0019.

## Goal

Three gaps that every scene built on Episteme runs into, read from `main` at 21c0ff7:

1. Each scene registers its own words for the same things, so two scenes on one graph, or a `.epi`
   file read by another scene, do not line up.
2. A state value says what a person reported, not what they did. The kernel cannot tell "I think I
   can explain this" from "I explained it and the explanation held".
3. When the evidence under a claim is withdrawn, nothing tells the person that their state about the
   claim now rests on less.

Non-goals:

- No scalar, no mastery score, no forgetting curve, no spaced-repetition schedule. Those stay out or
  belong to applications.
- No automatic merge across people and no automatic change to anyone's state.
- No new record kind in Core. Everything below fits the existing node, edge and `StateEvent` shapes;
  the one Core change proposed is a stricter registry check.
- No reasoning-chain or condition nodes yet. That waits for real use.

## 1. A shared base pack

### What the code shows

- `apps/hypothesis` registers `claim` with no required properties. MindLink's `domain-learn`
  registers `claim` requiring `text`. `registerIfAbsent` returns the existing definition when the id
  is taken (`packages/core/src/graph/registry.ts`), so on a graph that applies both packs, the claim
  rules depend on which pack ran first, and the other pack's definition is dropped without a word.
- The same holds for `evidence` (learn requires `kind` and `text`, hypothesis nothing), and for
  `supports` and `contradicts`, whose `from` lists differ: learn allows `thought` and `synthesis`,
  hypothesis only `claim` and `evidence`.
- `hypothesis` records belief as `credence` (`doubtful`, `open`, `likely`, `established`); learn
  records it as `confidence` (`low`, `medium`, `high`). A reader of two people's `.epi` files has no
  way to know these are the same question.

"One graph, many views" (AGENTS.md) only holds if scenes agree on the words they share.

### Proposal

A Domain Extension package, `@episteme/domain-understanding`, used by every scene that wants to
interoperate. It registers only what more than one scene needs:

| kind | ids |
| --- | --- |
| node types | `question`, `claim`, `evidence`, `check` (see section 2) |
| edge types | `answers`, `supports`, `contradicts`, `checks` |
| dimensions | `confidence` (`low`, `medium`, `high`), `evidence` (`none`, `anecdotal`, `reproduced`, `proven`), `conflict` (`none`, `suspected`, `open`, `resolved`), `articulation` (`low`, `medium`, `high`) |

The ids and levels are the ones learn already uses, so MindLink graphs need no migration: learn
imports these definitions instead of declaring them, and keeps `exposure`, `transfer`, `source`,
`concept`, `thought` and `synthesis` as its own.

Scenes extend; they do not redefine. A scene that needs a different shape for a shared word picks a
new id.

Shared edges constrain only what is part of their meaning, as data-model.md already asks:
`supports` and `contradicts` end at a `claim`, and `answers` ends at a `question`, with no `from`
list. Otherwise learn could not let a `thought` support a claim without redefining the edge.

### The one Core change

`registerIfAbsent` refuses when the definition already registered under that id differs from the one
offered (same comparison a test would use: label aside, every field that affects validation). A pack
that disagrees with the base fails at startup instead of changing validation silently.

This changes behaviour that packs rely on today, so it is an architecture decision and needs its own
decision-log entry. Today only learn and hypothesis would trip it, and only when applied together.

### Open questions

- Does hypothesis adopt `confidence`, or keep `credence` as its own dimension with a different
  meaning (how far a claim is established in the field, not how sure the person is)? Both are
  defensible; the base should not decide it.
- Should `exposure` be in the base? Every scene has "seen it" versus "worked through it", but the
  levels differ by scene.

## 2. Checks: state that rests on something done

### Proposal

A `check` node type in the base pack. A check is one attempt to use an understanding, written down
with its result:

| property | values |
| --- | --- |
| `kind` | `explain`, `apply`, `predict`, `recall` |
| `prompt` | what was asked or attempted |
| `response` | what the person did or said |
| `outcome` | `held`, `partly`, `failed` |
| `assessedBy` | `self`, `peer`, `agent` |

A `checks` edge goes from the check to the claim or question it tested. A `StateEvent` that moves a
dimension because of the check names it in `source` (`node:<checkId>`), a field `StateEvent`
already has. Whether the `.epi` knowledge profile should show it needs checking; the archive profile
keeps whole records, so it travels there already.

The AI-ownership rule already covers the hard case. An agent may pose a check and draft an
assessment, but what it writes is a proposal in the review queue; an `outcome` assessed by an agent
becomes part of the graph only when the person accepts it, and the state change that cites it is
still the person's own event.

### Read side

One derived read per actor and claim: for each dimension, does the latest event cite a check, and
what was its outcome? Applications show this as "you said so" versus "you did it", which is the
distinction the kernel cannot make today. Nothing is scored.

### Left to scenes

Whether a level such as `articulation: high` requires a cited check is policy. The base offers a
guard factory for it; it does not register one. Which checks to pose and when (teaching strategy,
review schedules) belongs to the application.

## 3. When the grounds are withdrawn

### What happens today

Revoking an `evidence` node or a `supports` edge, or a new `contradicts` edge arriving, leaves every
claim that rested on it exactly as it was. The person's state about those claims keeps saying
`evidence: reproduced` with nothing behind it.

### Proposal

A derived read, not new events: `groundsChanged(claim, actor)` compares the time of the actor's
latest state event on the claim with:

- revocations of `evidence` nodes and `supports` edges pointing at the claim;
- `contradicts` edges added to the claim;
- revocation of a check that one of the actor's events cites in `source`.

It returns each change with its time and record id. Applications list these as "worth another look".
The person then records a new event, or does nothing; either is their decision. The system never
moves state on its own, which keeps "conflict is preserved, not resolved" intact.

Scope starts at one hop. Walking further (evidence for the evidence) waits until real use shows it is
needed, because a transitive walk on a large graph turns every revocation into noise.

Everything it reads already exists in the record stream, so it can be a rebuildable derived index
under ADR 0019 if a direct read turns out slow.

## Order

1. Base pack and the stricter `registerIfAbsent`. MindLink's learn pack imports from it.
2. `check` node and `checks` edge, with the derived "grounded or reported" read.
3. `groundsChanged`.

Each is one PR, and none needs a storage or `.epi` format change. None should land before MindLink's
2027-01-15 contest submission, which needs Core to stay still.
