# Decision log

One line per decision: what was decided, why, and where it came from. Newest first.

The standalone ADR files were removed on 2026-11-23. ADR numbers still appear in code, tests and
history as labels for decisions recorded here; the number alone carries no document behind it.

- Architecture decisions, meaning anything that touches Core's boundary, the event model or a
  [project invariant](../../AGENTS.md#project-invariants), are recorded here with the PR or issue they
  came from.
- Smaller decisions, such as scope, priority or process, are recorded here too.
- Source is where the decision was made: an issue, a PR, or a discussion in
  [`docs/discussions/`](../discussions/index.md).
- An entry is never edited to change its meaning. A reversal is a new entry that names the one it
  supersedes.

| date       | decision                                                                                                                | why                                                                                     | source                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 2026-12-14 | An agent may raise a conflict (`suspected`, `open`), never settle or deny it: `propose` refuses `resolved` and `none` (`conflict_not_suggestible`), while the person may record any level. `isOpenConflict` is the one reading of the levels: `suspected` and `open` count, `resolved` and `none` do not; recall words them OPEN CONFLICT and SUSPECTED CONFLICT, and neither is built on | Settling or denying a conflict is the person's act (ADR 0011); a conflict marked resolved must stop being flagged | [#23](https://github.com/SAIR-club/Episteme/issues/23) |
| 2026-11-17 | One canonical record stream, registries for streams / projections / retrieval weights, rebuildable derived indexes, and no built-in scene (ADR 0019) | A second scene must not require a Core change; M6 finishes the application boundary | [#72](https://github.com/SAIR-club/Episteme/issues/72) |
| 2026-10-29 | SQLite is the only storage: one file per graph, companion stores inside it, JSONL removed with no importer; Node 22+ (ADR 0018); supersedes 2026-10-04 | Two backends and a stale-lock file cost more than compatibility with graphs nobody has | [#72](https://github.com/SAIR-club/Episteme/issues/72) |
| 2026-10-12 | Near-term MVP is a knowledge network for browsing and reusing good cognitive work; long-term, understanding is shared, confronted, forked and corrected across people | Make the graph useful beyond one learner, while Core stays general and Learner stays an application | Maintainer direction, [vision](vision.md#product-direction) |
| 2026-10-09 | Pause development after v0.1.0; the first step on resuming is one real learning loop with a real host and a real learner | Every claim so far is proven only with scripted clients                                  | [current-plan (archived)](https://github.com/SAIR-club/Episteme/blob/archive/docs-2026-10-19/docs/planning/current-plan.md)                                                    |
| 2026-10-08 | A host may submit its own reading; Episteme verifies every quote against the stored source before queueing               | Use the host's model without trusting its quotes                                         | ADR 0011                        |
| 2026-10-08 | The host becomes the Episteme service, which exclusively owns its storage; every surface goes through its API           | One owner per graph; Learn becomes one client among others                               | ADR 0010                                  |
| 2026-10-06 | Distillation only produces suggestions; raw material stays outside the graph                                            | Draft → Thought → Reference; nothing inferred enters the graph without a human decision | ADR 0009                                      |
| 2026-10-05 | Episteme is a plugin agents attach to over MCP; agents can only recall and propose                                      | Agents are plentiful; a durable record of a person's understanding is not                | ADR 0008                              |
| 2026-10-04 | Semantic retrieval is one weighted signal among five, behind the existing `Retriever` seam                              | Paraphrased questions must reach stored cognition without a vector database             | ADR 0007                                |
| 2026-10-04 | Persist to one append-only JSONL file                                                                                   | Understanding must survive a restart; history is the source of truth                    | ADR 0006                                |
| 2026-10-03 | A branch is a line of inquiry with its own readable lineage                                                             | Gate B: two paths from the same earlier understanding                                   | ADR 0005                                      |
| 2026-10-03 | Scenes are domain packs, the only sanctioned way to add vocabulary                                                      | Keep Core scene-independent                                                             | ADR 0004                         |
| 2026-10-03 | Storage is a port; enforcement stays in the graph layer                                                                 | One validation path; no adapter becomes a second authority                              | ADR 0003                               |
| 2026-10-03 | Understanding is an append-only log of state events; current state is derived                                           | "I used to think this, now I think that" must be readable back                          | ADR 0002                     |
| 2026-10-03 | Core contains only graph primitives, in four one-directional layers                                                     | Serve many scenes without Core absorbing any one of them                                | ADR 0001                                     |
