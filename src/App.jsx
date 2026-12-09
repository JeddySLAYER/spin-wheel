import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/Layout/AppLayout.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { WheelProvider } from './context/WheelContext.jsx'
import ConfigurationPage from './pages/ConfigurationPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import ManualPage from './pages/ManualPage.jsx'
import WheelPage from './pages/WheelPage.jsx'

export default function App() {
  return (
    <ThemeProvider>
      <WheelProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<ConfigurationPage />} />
              <Route path="roue" element={<WheelPage />} />
              <Route path="historique" element={<HistoryPage />} />
              <Route path="manuel" element={<ManualPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </WheelProvider>
    </ThemeProvider>
  )
}
