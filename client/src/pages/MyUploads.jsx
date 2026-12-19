import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AnalysisResults from '../components/AnalysisResults'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { deleteSavedUpload, getOriginalPdf, listSavedUploads } from '../lib/uploadHistory'

export default function MyUploads() {
  const [items, setItems] = useState(null)
  const [selected, setSelected] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    listSavedUploads().then((uploads) => {
      if (live) setItems(uploads)
    }).catch(() => {
      if (live) {
        setError('Could not load My Uploads. Check whether this browser allows local storage.')
        setItems([])
      }
    })
    return () => { live = false }
  }, [])

  async function download(item) {
    setError('')
    try {
      const pdf = await getOriginalPdf(item.id)
      if (!pdf) throw new Error('The saved PDF could not be found on this browser.')
      const href = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = href
      link.download = item.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(href), 30000)
    } catch (err) {
      setError(err.message || 'Could not download the saved PDF.')
    }
  }

  async function remove(id) {
    setBusy(true)
    setError('')
    try {
      await deleteSavedUpload(id)
      setItems((uploads) => uploads.filter((item) => item.id !== id))
      setSelected((current) => current?.id === id ? null : current)
      setConfirm(null)
    } catch {
      setError('Could not delete the saved upload.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">My Uploads</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-600">
          PDFs and notes you choose to save stay in this browser profile. They are not published or synced
          to other devices and can disappear if you clear site data.
        </p>
        <Link to="/#upload-section" className="mt-4 inline-block text-sm font-medium text-indigo-700 underline">Analyze a new PDF</Link>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {items === null && <p role="status" className="mt-8 text-slate-600">Loading saved uploads…</p>}
        {items?.length === 0 && !error && (
          <p className="mt-8 rounded-lg bg-slate-50 p-5 text-sm text-slate-600">
            Nothing saved yet. Check the save option when you analyze a PDF.
          </p>
        )}
        {items?.length > 0 && (
          <ul className="mt-8 space-y-3" aria-label="Saved uploads">
            {items.map((item) => (
              <li key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-all font-semibold text-slate-800">{item.name}</h2>
                    <p className="mt-1 text-xs text-slate-600">
                      {new Date(item.savedAt).toLocaleDateString()} · {(item.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <button type="button" className="text-indigo-700 underline" onClick={() => setSelected(item)} aria-pressed={selected?.id === item.id}>Open notes</button>
                    <button type="button" className="text-indigo-700 underline" onClick={() => download(item)}>Download PDF</button>
                    <button type="button" className="text-red-700 underline" disabled={busy} onClick={() => setConfirm(item.id)}>Delete</button>
                  </div>
                </div>
                {confirm === item.id && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm" role="group" aria-label="Confirm deletion">
                    <span>Remove this PDF and its notes from this browser?</span>
                    <button type="button" className="text-red-700 underline" disabled={busy} onClick={() => remove(item.id)}>Delete permanently</button>
                    <button type="button" className="text-slate-700 underline" disabled={busy} onClick={() => setConfirm(null)}>Cancel</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {selected && <AnalysisResults result={selected.result} title={`Saved notes: ${selected.name}`} />}
      </main>
      <Footer />
    </>
  )
}
