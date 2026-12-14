import { openTestSession } from './test-session.js'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { CognitiveSession } from '@episteme/application'
import { isOpenConflict } from '@episteme/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * Only `suspected` and `open` are open conflicts. A conflict the learner marks `resolved` has been worked through:
 * it no longer asks for attention, counts as open, or stops anything being built on.
 */

let directory: string
let session: CognitiveSession

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'episteme-conflict-'))
  session = await openTestSession({ filePath: join(directory, 'graph.db') })
})

afterEach(async () => {
  await session.close()
  await rm(directory, { recursive: true, force: true })
})

const QUESTION = 'why does attention need position information'

describe('a resolved conflict', () => {
  it('is open only while suspected or open', () => {
    expect(['none', 'suspected', 'open', 'resolved', undefined].map(isOpenConflict)).toEqual([
      false,
      true,
      true,
      false,
      false,
    ])
  })

  it('leaves progress and recall once the learner moves it from open to resolved', async () => {
    const node = await session.addNode({
      label: 'Attention needs position information',
      kind: 'claim',
    })
    const nodeId = node.nodeId
    await session.record(nodeId, { confidence: 'low', conflict: 'open' })

    const open = session.progress()
    expect(open.withOpenConflict).toBe(1)
    expect(open.items.find((item) => item.nodeId === nodeId)).toMatchObject({
      openConflicts: ['open'],
      attention: 'conflict',
    })
    expect((await session.recall(QUESTION)).known[0]?.openConflicts).toEqual(['open'])
    expect((await session.recallSummary(QUESTION)).entries[0]?.openConflict).toBe(true)

    await session.record(nodeId, { conflict: 'resolved' })

    const resolved = session.progress()
    expect(resolved.withOpenConflict).toBe(0)
    expect(resolved.items.find((item) => item.nodeId === nodeId)).toMatchObject({
      openConflicts: [],
      attention: 'shaky',
    })
    expect((await session.recall(QUESTION)).known[0]?.openConflicts).toEqual([])
    expect((await session.recallSummary(QUESTION)).entries[0]?.openConflict).toBeUndefined()
  })
})

describe('a conflict an agent proposes', () => {
  const agent = { proposedBy: 'actor_agent_test', rationale: 'they said two things that disagree' }

  it('may be raised as suspected or open', async () => {
    const node = await session.addNode({ label: 'Attention is order-blind', kind: 'claim' })
    for (const level of ['suspected', 'open']) {
      const outcome = await session.propose(
        { kind: 'state', target: node.nodeId, dimension: 'conflict', level },
        agent,
      )
      expect(outcome.ok).toBe(true)
    }
  })

  it('is refused when it would settle or deny the conflict, while the person may still record either', async () => {
    const node = await session.addNode({ label: 'Attention is order-blind', kind: 'claim' })
    for (const level of ['resolved', 'none']) {
      const outcome = await session.propose(
        { kind: 'state', target: node.nodeId, dimension: 'conflict', level },
        agent,
      )
      expect(outcome).toMatchObject({ ok: false, refusal: { code: 'conflict_not_suggestible' } })
    }
    expect(session.pendingSuggestions()).toEqual([])

    await session.record(node.nodeId, { conflict: 'open' })
    await session.record(node.nodeId, { conflict: 'resolved' })
    await session.record(node.nodeId, { conflict: 'none' })
    expect(session.progress().withOpenConflict).toBe(0)
  })
})
