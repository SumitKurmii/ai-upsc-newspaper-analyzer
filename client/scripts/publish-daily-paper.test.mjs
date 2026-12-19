import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEntry, publishEntry } from './publish-daily-paper.mjs'

const meta = { date: '2026-12-19', newspaper: 'Example Gazette', edition: 'Morning' }
const topic = {
  title: 'Constitutional bodies',
  gsPapers: ['GS II'],
  subjects: ['Polity'],
  prelims: true,
  mains: true,
  essay: false,
  importance: 4,
  reason: 'Relevant to governance.',
  sections: [{ heading: 'Exam angle', points: ['Review how the body is appointed.'] }],
  oneLineSummary: 'Know the appointment procedure.',
}
const envelope = { success: true, totalTopics: 5, data: { topics: [topic] } }

test('accepts both response formats, makes topic count authoritative, and drops private extras', () => {
  const result = structuredClone(envelope)
  result.originalPdf = 'inappropriate attachment'
  result.data.filename = 'private-name.pdf'
  result.data.topics[0].privateField = 'private notes'
  result.data.topics[0].sections[0].hidden = 'private notes'
  const published = createEntry(meta, result)
  assert.deepEqual(published.result, { success: true, totalTopics: 1, data: { topics: [topic] } })
  assert.deepEqual(createEntry(meta, { topics: [topic] }), published)
})

test('validates publication identity and paper notes', () => {
  assert.throws(() => createEntry({ ...meta, date: '2027-02-29' }, envelope), /calendar date/)
  assert.throws(() => createEntry({ ...meta, date: '2026-2-02' }, envelope), /publication date/)
  assert.throws(() => createEntry({ ...meta, edition: ' ' }, envelope), /edition/)
  assert.throws(() => createEntry(meta, { topics: [] }), /at least one/)
  assert.throws(() => createEntry(meta, { success: false, topics: [topic] }), /successful/)
  assert.throws(() => createEntry(meta, { topics: [{ ...topic, importance: 8 }] }), /Importance/)
})

test('publishes a detail and sorted manifest; rejects duplicate identities without writes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'daily-papers-test-'))
  try {
    const index = join(dir, 'index.json')
    await writeFile(index, '[]\n')
    const first = createEntry(meta, envelope)
    const id = await publishEntry(dir, first)
    const earlier = createEntry({ ...meta, date: '2026-12-11' }, envelope)
    const earlierId = await publishEntry(dir, earlier)
    const archive = JSON.parse(await readFile(index, 'utf8'))
    assert.deepEqual(archive.map(entry => entry.id), [id, earlierId])
    assert.equal(archive[0].totalTopics, 1)
    assert.equal(archive[0].result, undefined)
    assert.deepEqual(JSON.parse(await readFile(join(dir, `${id}.json`), 'utf8')), { id, ...first })
    await assert.rejects(
      publishEntry(dir, createEntry({ ...meta, newspaper: '  EXAMPLE   GAZETTE  ', edition: 'MORNING' }, envelope)),
      /already published/,
    )
    assert.deepEqual((await readdir(dir)).sort(), [`${id}.json`, `${earlierId}.json`, 'index.json'].sort())
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
