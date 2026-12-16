import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import HistoryPage from './pages/HistoryPage'
import HomePage from './pages/HomePage'
import PreviewPage from './pages/PreviewPage'
import ResultPage from './pages/ResultPage'
import ScanPage from './pages/ScanPage'
import { ScanProvider } from './state/ScanContext'

export default function App() {
  return (
    <BrowserRouter>
      <ScanProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/scan" element={<ScanPage />} />
            <Route path="/preview" element={<PreviewPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="*" element={<HomePage />} />
          </Route>
        </Routes>
      </ScanProvider>
    </BrowserRouter>
  )
}