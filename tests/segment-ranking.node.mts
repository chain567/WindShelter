import test from 'node:test'
import assert from 'node:assert/strict'
import { rankRoutes } from '../src/segments/rankRoutes.ts'
import type { Scenario, Segment } from '../src/segments/types'

function segment(id: string, walkSeconds: number, meanWindMps: number): Segment {
  return { id, label: id, path: [], walkSeconds, meanWindMps }
}
function sample(): Scenario {
  return { label: 'Test', source: 'demo', routes: [
    { id: 'A', label: 'A', segments: [segment('A1',100,4), segment('A2',120,4)] },
    { id: 'B', label: 'B', segments: [segment('B1',110,2), segment('B2',30,8), segment('B3',122,2)] },
  ] }
}
for (const [budget, id] of [[30,'A'], [41,'A'], [42,'B'], [60,'B']] as const) {
  test('budget '+budget, () => assert.equal(rankRoutes(sample(), budget).recommendedId, id))
}
test('weighted average and segment warnings', () => {
  const [a,b] = rankRoutes(sample(), 60).summaries
  assert.equal(b.averageWindMps, 704/262)
  assert.deepEqual(a.windySegmentIds, [])
  assert.deepEqual(b.windySegmentIds, ['B2'])
})
test('zero and threshold', () => {
  const s = sample()
  s.routes[1].segments[0].meanWindMps = 0
  s.routes[1].segments[1].meanWindMps = 7
  const r = rankRoutes(s, 60)
  assert.equal(r.status, 'ranked')
  assert.deepEqual(r.summaries[1].windySegmentIds, ['B2'])
})
test('missing wind retains fastest', () => {
  const s = sample()
  s.routes[1].segments[1].meanWindMps = null
  const r = rankRoutes(s, 60)
  assert.equal(r.status, 'insufficient-data')
  assert.equal(r.fastestId, 'A')
  assert.equal(r.recommendedId, null)
})
test('equal wind prefers faster route', () => {
  const s = sample()
  for (const seg of s.routes[1].segments) seg.meanWindMps = 4
  assert.equal(rankRoutes(s,60).recommendedId,'A')
})
test('empty scenario', () => {
  assert.deepEqual(rankRoutes({...sample(), routes: []}, 0), {
    summaries: [], status:'insufficient-data', fastestId:null, recommendedId:null,
  })
})
test('missing duration prevents comparison', () => {
  const s = sample()
  s.routes[0].segments[0].walkSeconds = null
  const r = rankRoutes(s,60)
  assert.equal(r.fastestId,'B')
  assert.equal(r.recommendedId,null)
})
