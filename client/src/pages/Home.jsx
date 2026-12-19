import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import UploadSection from '../components/UploadSection'
import IntroSection from '../components/IntroSection'
import Footer from '../components/Footer'

function Home() {
  return (
    <>
      <Navbar />
      <IntroSection />
      <aside className="mx-auto mt-10 flex max-w-3xl flex-col items-start justify-between gap-4 rounded-xl border border-indigo-100 bg-indigo-50 px-5 py-5 sm:flex-row sm:items-center" style={{ width: 'calc(100% - 2rem)' }}>
        <div>
          <h2 className="font-semibold text-slate-900">Looking for a paper we’ve already analyzed?</h2>
          <p className="mt-1 text-sm text-slate-700">Open saved Prelims and Mains notes without uploading a PDF.</p>
        </div>
        <Link to="/daily-papers" className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Browse Daily Papers
        </Link>
      </aside>
      <UploadSection />
      <Footer />
    </>
  )
}

export default Home
