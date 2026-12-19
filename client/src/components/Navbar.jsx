import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

const links = [
  ['/', 'Home'],
  ['/daily-papers', 'Daily Papers'],
  ['/my-uploads', 'My Uploads'],
  ['/about', 'About'],
]

function Navbar() {
  const [open, setOpen] = useState(false)
  const linkClass = ({ isActive }) =>
    `rounded-md px-2.5 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'}`

  return (
    <nav aria-label="Main navigation" className="relative z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3 md:px-10 lg:px-16">
      <Link to="/" onClick={() => setOpen(false)}>
        <img src="/favicon.png" width="150" alt="UPSC Newspaper Analyzer" />
      </Link>
      <div className="hidden items-center gap-2 md:flex">
        {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={linkClass}>{label}</NavLink>)}
        <a href="/#upload-section" className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Analyze PDF</a>
      </div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-navigation" className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium md:hidden">
        Menu
      </button>
      <div id="mobile-navigation" className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col gap-1 border-b border-slate-200 bg-white p-3 shadow-md md:hidden`}>
        {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={linkClass}>{label}</NavLink>)}
        <a href="/#upload-section" onClick={() => setOpen(false)} className="rounded-md px-2.5 py-2 text-sm font-medium text-indigo-700">Analyze PDF</a>
      </div>
    </nav>
  )
}

export default Navbar
