import { readFile, writeFile, rm, rename } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'

const archiveDirectory = fileURLToPath(new URL('../public/daily-paper-archive/', import.meta.url))

function checkedText(value, label, max, allowEmpty = false) {
  if (typeof value !== 'string' || value.length > max || (!allowEmpty && !value.trim())) {
    throw new Error(`Invalid ${label} (expected ${allowEmpty ? 'at most' : '1–'}${max} characters).`)
  }
  return value.trim()
}

function checkedArray(value, label, limit, convert) {
  if (!Array.isArray(value) || value.length > limit) throw new Error(`Invalid ${label} array.`)
  return value.map(convert)
}

export function createEntry({ date, newspaper, edition }, result) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '1900-01-01') {
    throw new Error('Enter a publication date in YYYY-MM-DD format.')
  }
  const day = new Date(`${date}T00:00:00.000Z`)
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
    throw new Error('Enter a valid calendar date.')
  }
  newspaper = checkedText(newspaper, 'newspaper', 100)
  edition = checkedText(edition, 'edition', 100)
  const key = value => encodeURIComponent(value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' '))
  const identity = [date, key(newspaper), key(edition)].join(':')
  if (!result || typeof result !== 'object' || result.success === false) {
    throw new Error('Use JSON from a successful analysis.')
  }
  const topics = checkedArray(result.data?.topics ?? result.topics, 'topics', 100, (topic) => {
    if (!topic || typeof topic !== 'object') throw new Error('Invalid topic.')
    const tags = (value, label) => checkedArray(value, label, 20, tag => checkedText(tag, label, 100))
    const flag = value => {
      if (typeof value !== 'boolean') throw new Error('Invalid Prelims/Mains/Essay flag.')
      return value
    }
    if (!Number.isInteger(topic.importance) || topic.importance < 1 || topic.importance > 5) {
      throw new Error('Importance must be an integer from 1 to 5.')
    }
    return {
      title: checkedText(topic.title, 'topic title', 300),
      gsPapers: tags(topic.gsPapers, 'GS paper'),
      subjects: tags(topic.subjects, 'subject'),
      prelims: flag(topic.prelims),
      mains: flag(topic.mains),
      essay: flag(topic.essay),
      importance: topic.importance,
      reason: checkedText(topic.reason, 'reason', 1500, true),
      oneLineSummary: checkedText(topic.oneLineSummary, 'summary', 1500, true),
      sections: checkedArray(topic.sections, 'sections', 30, section => ({
        heading: checkedText(section?.heading, 'section heading', 300),
        points: checkedArray(section?.points, 'points', 50, point => checkedText(point, 'point', 3000)),
      })),
    }
  })
  if (!topics.length) throw new Error('The analysis must contain at least one topic.')
  return { identity, date, newspaper, edition, result: { success: true, totalTopics: topics.length, data: { topics } } }
}

export async function publishEntry(directory, entry) {
  const manifestPath = join(directory, 'index.json')
  const archive = JSON.parse(await readFile(manifestPath, 'utf8'))
  if (!Array.isArray(archive)) throw new Error('Invalid archive index.')
  if (archive.some(paper => paper.identity === entry.identity)) {
    throw new Error('This date, newspaper and edition are already published.')
  }
  const sequence = Math.max(0, ...archive.map(paper => Number(paper.id.split('-').at(-1)))) + 1
  if (!Number.isSafeInteger(sequence)) throw new Error('Invalid archive IDs.')
  const id = `${entry.date}-${sequence}`
  const { result, ...metadata } = entry
  const record = { id, ...metadata, totalTopics: result.totalTopics }
  const detailPath = join(directory, `${id}.json`)
  const stringify = value => `${JSON.stringify(value, null, 2)}\n`
  const temporaryManifest = join(directory, `.index-${process.pid}.tmp`)
  await writeFile(detailPath, stringify({ id, ...entry }), { flag: 'wx' })
  try {
    const next = [...archive, record].sort((a, b) => b.date.localeCompare(a.date) || a.newspaper.localeCompare(b.newspaper) || a.edition.localeCompare(b.edition))
    await writeFile(temporaryManifest, stringify(next), { flag: 'wx' })
    await rename(temporaryManifest, manifestPath)
  } catch (error) {
    await Promise.all([rm(detailPath), rm(temporaryManifest, { force: true })])
    throw error
  }
  return id
}

async function main() {
  const [date, newspaper, edition, source, ...rest] = process.argv.slice(2)
  if (!date || !newspaper || !edition || !source || rest.length) {
    throw new Error('Usage: node client/scripts/publish-daily-paper.mjs YYYY-MM-DD "Newspaper" "Edition" reviewed-notes.json')
  }
  if (!source.toLowerCase().endsWith('.json')) throw new Error('Use a reviewed .json file, not a PDF.')
  const result = JSON.parse(await readFile(source, 'utf8'))
  const entry = createEntry({ date, newspaper, edition }, result)
  const id = await publishEntry(archiveDirectory, entry)
  console.log(`Added ${id}. Review the two archive files before committing.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
