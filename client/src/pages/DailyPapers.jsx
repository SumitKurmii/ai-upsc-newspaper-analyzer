import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AnalysisResults from '../components/AnalysisResults'

const archivePath = `${import.meta.env.BASE_URL}daily-paper-archive/`
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' })
const formatDate = date => dateFormat.format(new Date(`${date}T00:00:00Z`))
const fieldStyle = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800'

async function fetchArchiveFile(filename, signal) {
  const response = await fetch(`${archivePath}${filename}`, { signal })
  if (!response.ok) throw new Error('Daily Papers is temporarily unavailable.')
  return response.json()
}

function isListing(paper) {
  return paper && typeof paper.id === 'string' && /^\d{4}-\d{2}-\d{2}-\d+$/.test(paper.id)
    && typeof paper.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(paper.date)
    && Number.isFinite(Date.parse(`${paper.date}T00:00:00Z`))
    && typeof paper.newspaper === 'string' && typeof paper.edition === 'string'
    && Number.isInteger(paper.totalTopics) && paper.totalTopics > 0
}

export default function DailyPapers() {
  const [archive, setArchive] = useState(null)
  const [archiveError, setArchiveError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [date, setDate] = useState('')
  const [newspaper, setNewspaper] = useState('')
  const [edition, setEdition] = useState('')
  const [active, setActive] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailError, setDetailError] = useState(false)
  const [detailAttempt, setDetailAttempt] = useState(0)

  useEffect(() => {
    const abort = new AbortController()
    fetchArchiveFile('index.json', abort.signal).then((value) => {
      if (!Array.isArray(value) || !value.every(isListing)) throw new Error('Invalid archive index.')
      if (!abort.signal.aborted) setArchive(value)
    }).catch(() => { if (!abort.signal.aborted) setArchiveError(true) })
    return () => abort.abort()
  }, [attempt])

  useEffect(() => {
    if (!active) return
    const abort = new AbortController()
    fetchArchiveFile(`${active.id}.json`, abort.signal).then((paper) => {
      const result = paper?.result
      if (paper?.id !== active.id || result?.success !== true || !Array.isArray(result.data?.topics)
        || result.totalTopics !== active.totalTopics || result.data.topics.length !== active.totalTopics) {
        throw new Error('Invalid paper notes.')
      }
      if (!abort.signal.aborted) setDetail(result)
    }).catch(() => { if (!abort.signal.aborted) setDetailError(true) })
    return () => abort.abort()
  }, [active, detailAttempt])

  const selectPaper = paper => {
    if (active?.id === paper.id) return
    setDetail(null)
    setDetailError(false)
    setActive(paper)
  }

  const papers = archive ?? []
  const newspapers = [...new Set(papers.map(paper => paper.newspaper))].sort()
  const editions = [...new Set(papers.map(paper => paper.edition))].sort()
  const ordered = papers.filter(paper =>
    (!date || paper.date === date) && (!newspaper || paper.newspaper === newspaper) && (!edition || paper.edition === edition))
  const reset = () => { setDate(''); setNewspaper(''); setEdition('') }

  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[65vh] max-w-5xl px-4 pb-16 pt-12 sm:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Daily Papers</h1>
        <p className="mt-2 text-slate-600">
          Open previously analyzed editions and read their UPSC notes. No PDF upload or new analysis needed.
        </p>
        {archiveError ? (
          <div role="alert" className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            Couldn’t load the archive.{' '}
            <button type="button" className="underline" onClick={() => { setArchiveError(false); setAttempt(attempt + 1) }}>Try again</button>
          </div>
        ) : !archive ? (
          <p role="status" className="mt-8 text-slate-600">Loading papers…</p>
        ) : !papers.length ? (
          <p className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-5 text-slate-700">No editions have been published yet.</p>
        ) : (
          <section className="mt-8" aria-label="Paper archive">
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                Publication date
                <input type="date" className={fieldStyle} value={date} onChange={e => setDate(e.target.value)} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                Newspaper
                <select className={fieldStyle} value={newspaper} onChange={e => setNewspaper(e.target.value)}>
                  <option value="">All newspapers</option>
                  {newspapers.map(name => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                Edition
                <select className={fieldStyle} value={edition} onChange={e => setEdition(e.target.value)}>
                  <option value="">All editions</option>
                  {editions.map(name => <option key={name}>{name}</option>)}
                </select>
              </label>
              {(date || newspaper || edition) && <button type="button" className="px-3 py-2 text-sm text-indigo-700 underline" onClick={reset}>Clear filters</button>}
            </div>
            {ordered.length ? (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {ordered.map(paper => (
                  <li key={paper.id}>
                    <button type="button" onClick={() => selectPaper(paper)} aria-pressed={active?.id === paper.id}
                      className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-left hover:border-indigo-400 aria-pressed:border-indigo-500 aria-pressed:bg-indigo-50">
                      <span className="block font-semibold text-slate-900">{paper.newspaper} · {paper.edition}</span>
                      <span className="block text-sm text-slate-600">{formatDate(paper.date)} · {paper.totalTopics} {paper.totalTopics === 1 ? 'topic' : 'topics'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-5 text-slate-600">No published edition matches these filters.</p>}
          </section>
        )}
        {active && (
          <section className="mt-8" aria-label="Saved edition notes">
            {detailError ? (
              <p role="alert" className="text-red-800">Couldn’t open these notes.{' '}
                <button type="button" className="underline" onClick={() => { setDetailError(false); setDetailAttempt(detailAttempt + 1) }}>Try again</button>
              </p>
            ) : detail ? (
              <AnalysisResults result={detail} title={`${active.newspaper} · ${active.edition} · ${formatDate(active.date)}`} />
            ) : (
              <p role="status" className="text-slate-600">Opening saved notes…</p>
            )}
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}
