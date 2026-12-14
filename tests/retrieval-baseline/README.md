# Hybrid retrieval baseline (#72)

The fixture has 24 concepts and claims, 11 edges, and 37 hand-labelled queries
about machine learning, databases, and networking. It covers direct lookups,
two-character Chinese terms, paraphrases, mixed Chinese/English, one-hop graph
neighbours, and questions with no relevant node. Grade 2 is a direct answer,
grade 1 is useful context, and unlisted nodes have grade 0.

The test runs the in-memory hybrid retriever with deterministic embeddings through
`retrieveWith`, the entry point used by `recall`. It reads the scored order at
depth 1 with a limit of 10. The fixture uses deterministic creation times and
has no recorded learner state. Ranking metrics are macro-averaged over the 33
answerable queries. Recall and MRR count both positive grades, MRR uses the
first relevant node in the returned list, and nDCG@10 uses gains of 3 and 1.
The four no-answer queries report empty responses and total results separately.

| Query group | Queries | Recall@1 | Recall@3 | Recall@5 | Recall@10 | MRR | nDCG@10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All answerable | 33 | 0.490 | 0.780 | 0.803 | 0.803 | 0.783 | 0.758 |
| Direct | 8 | 0.729 | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| Two-character Chinese | 7 | 0.512 | 0.643 | 0.714 | 0.714 | 0.714 | 0.662 |
| Paraphrase | 8 | 0.313 | 0.438 | 0.438 | 0.438 | 0.417 | 0.392 |
| Mixed Chinese/English | 7 | 0.393 | 0.964 | 1.000 | 1.000 | 0.929 | 0.951 |
| Graph neighbour | 3 | 0.500 | 1.000 | 1.000 | 1.000 | 1.000 | 0.864 |

| Warm latency samples | p50 | p95 | Empty no-answer responses | Results across no-answer queries |
| ---: | ---: | ---: | ---: | ---: |
| 555 | 3.283 ms | 3.955 ms | 3/4 | 5 |

Query terms split Chinese runs into overlapping two-character windows, so a
Chinese question matches a node that shares a word with it rather than only one
that contains the whole question. That is what lets the parameter-update
paraphrase reach gradient clipping through its `训练` tag, and it lifted
paraphrases from 0.313 to 0.438 Recall@10. The same matching moved one mixed
query the other way: `DNS 缓存多久才过期？` now shares `缓存` with the HTTP cache
node, which ranks first, ahead of the DNS TTL claim at rank 2.

Paraphrases are still the weakest group. Four of eight retrieve no relevant
node: they share no word with the node in either language, and only a model
that knows the meaning could connect them. The compound-index paraphrase still
finds only the related general index node. Two-character Chinese is the next
weakest group. `日志` misses WAL and recovery, and `过期` misses DNS TTL and
HTTP caching, because their nodes say it only in English. Three of the four
no-answer queries now return nothing; the iPhone query still returns five
irrelevant nodes. They used to bring back the newest node every time, because a
signal that scored zero still counted as a reason besides recency. The fixed-frequencies query reaches positional encoding at
rank 2 through its edge to the sinusoidal encoding claim.

Latency was last measured on a slower machine than the first baseline
(0.995 ms p50 and 1.441 ms p95 there); before and after the bigram change it
measured the same within noise on that machine.

## Regenerate

```sh
pnpm exec tsc -b
EPISTEME_WRITE_BASELINE=1 pnpm exec vitest run tests/retrieval-baseline.test.ts
```

In PowerShell, set `$env:EPISTEME_WRITE_BASELINE = '1'` before running Vitest and
clear it afterwards with `Remove-Item Env:EPISTEME_WRITE_BASELINE`. Update the
tables from the generated `baseline.json` when refreshing the reference.

The test times one query at a time after three untimed passes, with 15 measured
passes and nearest-rank percentiles. Normal runs require ranking metrics to
hold overall and for each category, with no ranking tolerance. They also
require at least as many empty no-answer responses and at most as many results
across those queries. Latency is recorded but not compared by default, because
the baseline was measured on one machine and CI runners differ. Set
`EPISTEME_CHECK_LATENCY=1` to compare it on the same machine; each percentile may
then increase by the greater of 25% or 0.5 ms.
