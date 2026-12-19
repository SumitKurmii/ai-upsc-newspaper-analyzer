import './App.css'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import About from './pages/About'
import Contact from './pages/Contact'
import DailyPapers from './pages/DailyPapers'
import MyUploads from './pages/MyUploads'

function App() {
  return (
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='/about' element={<About />} />
      <Route path='/contact' element={<Contact />} />
      <Route path='/daily-papers' element={<DailyPapers />} />
      <Route path='/my-uploads' element={<MyUploads />} />
    </Routes>
  )
}

export default App
