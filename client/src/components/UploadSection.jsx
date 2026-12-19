import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import AnalysisResults from './AnalysisResults'
import { fingerprintPdf, getSavedAnalysis, saveUpload } from '../lib/uploadHistory'

function UploadSection() {
  const [file, setFile]       = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)
  const [remember, setRemember] = useState(false)
  const [storageMessage, setStorageMessage] = useState('')
  const inputRef              = useRef(null)

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0]
    if (!selected) return
    setStorageMessage('')
    setFile(null)
    setResult(null)
    if (selected.type !== 'application/pdf') {
      setError('Only PDF files are accepted.')
      return
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError('Please choose a PDF under 10 MB.')
      return
    }
    setFile(selected)
    setError(null)
    setResult(null)
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a PDF file first.')
      return
    }

    setLoading(true)
    setStorageMessage('')
    setError(null)
    setResult(null)

    try {
      let id
      try {
        id = await fingerprintPdf(file)
        const cached = await getSavedAnalysis(id)
        if (cached) {
          setResult(cached.result)
          setStorageMessage('Reopened your saved analysis. No new AI request was made.')
          return
        }
      } catch {
        // Local storage can be blocked or unavailable; analysis still works.
      }
      const formData = new FormData()
      // Key must match upload.single("newspaper") on the backend
      formData.append('newspaper', file)

      const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:7001' : '')).replace(/\/$/, '')
      const response = await fetch(`${API_URL}/api/analyze/pdf`, {
        method: 'POST',
        body: formData,
        // Do NOT set Content-Type manually — browser sets it with the boundary
      })

      const json = await response.json().catch(() => null)

      if (!response.ok || !json?.success) {
        throw new Error(json?.message || 'The server could not analyze this PDF. Please try again.')
      }

      setResult(json)
      if (remember) {
        try {
          await saveUpload({ id, file, result: json })
          setStorageMessage('PDF and notes saved in My Uploads on this browser.')
        } catch (storageError) {
          setStorageMessage(storageError.message || 'Could not save this upload locally. Your analysis is shown below.')
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  const downloadNotes = () => {
    const notes = JSON.stringify({ topics: result.data.topics }, null, 2)
    const url = URL.createObjectURL(new Blob([notes], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'upsc-analysis-notes.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="flex flex-col items-center mt-16 px-4" id="upload-section">

      <p className="mb-4 max-w-md text-center text-sm text-slate-600">PDFs up to 10 MB are processed by Google Gemini. Only upload documents you’re allowed to share, and avoid sensitive files.</p>

      {/* Upload box */}
      <div className="max-w-md w-full p-6 bg-white rounded-lg border border-gray-500/30 shadow-[0px_1px_15px_0px] shadow-black/10 text-sm">

        <label
          htmlFor="fileInput"
          className={`border-2 border-dotted p-8 mt-2 flex flex-col items-center gap-4 cursor-pointer transition
            ${file ? 'border-indigo-400 bg-indigo-50/40' : 'border-gray-400 hover:border-blue-500'}`}
        >
          <svg width="31" height="31" viewBox="0 0 31 31" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18.085 2.583H7.75a2.583 2.583 0 0 0-2.583 2.584v20.666a2.583 2.583 0 0 0 2.583 2.584h15.5a2.583 2.583 0 0 0 2.584-2.584v-15.5m-7.75-7.75 7.75 7.75m-7.75-7.75v7.75h7.75M15.5 23.25V15.5m-3.875 3.875h7.75" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>

          {file ? (
            <div className="text-center">
              <p className="text-indigo-600 font-medium text-sm truncate max-w-xs">{file.name}</p>
              <p className="text-gray-400 text-xs mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          ) : (
            <>
              <p className="text-gray-500">Drag files here to upload</p>
              <p className="text-gray-400">Or <span className="text-blue-500 underline">click here</span> to select a file</p>
            </>
          )}

          <input
            id="fileInput"
            ref={inputRef}
            type="file"
            disabled={loading}
            accept="application/pdf"
            className="hidden"
            onChange={handleFileChange}
          />
        </label>

        {/* Error message */}
        {error && (
          <p className="mt-3 text-xs text-red-500 text-center">{error}</p>
        )}

        <label className="mt-4 flex items-start gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={loading}
            className="mt-1"
          />
          <span>Save this PDF and its notes in this browser only. Avoid saving on a shared device.</span>
        </label>

        <p className="mt-2 text-xs"><Link to="/my-uploads" className="text-indigo-700 underline">Open My Uploads</Link></p>
        {storageMessage && <p role="status" className="mt-3 text-sm text-slate-700">{storageMessage}</p>}

        {/* Upload button */}
        <div className="mt-6 flex items-center justify-center">
          <button
            type="button"
            onClick={handleUpload}
            disabled={loading || !file}
            className="px-6 py-2 bg-indigo-500 hover:bg-indigo-600 active:scale-95 transition-all text-white rounded
              disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Analyzing...
              </>
            ) : 'Upload & Analyze'}
          </button>
        </div>
      </div>

      {result && (
        <button type="button" onClick={downloadNotes} className="mt-6 rounded-lg border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50">
          Download analysis notes (JSON)
        </button>
      )}
      <AnalysisResults result={result} title="UPSC Topics" />

    </div>
  )
}

export default UploadSection
