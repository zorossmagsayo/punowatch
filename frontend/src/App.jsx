import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import ProtectedLayout from './Components/ProtectedLayout.jsx'
import Login from './Pages/Login.jsx'
import Dashboard from './Pages/Dashboard.jsx'
import Sites from './Pages/Sites.jsx'
import Species from './Pages/Species.jsx'
import PlantingActivities from './Pages/PlantingActivities.jsx'
import MonitoringVisits from './Pages/MonitoringVisits.jsx'
import SurvivalRanking from './Pages/SurvivalRanking.jsx'
import HistoryPage from './Pages/History.jsx'

// Only the environment officer can open these pages. Everyone else goes to Plantings.
function OfficerOnly({ children }) {
  const { user } = useAuth()
  return user?.role === 'officer' ? children : <Navigate to="/planting-activities" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<OfficerOnly><Dashboard /></OfficerOnly>} />
        <Route path="/sites" element={<OfficerOnly><Sites /></OfficerOnly>} />
        <Route path="/species" element={<OfficerOnly><Species /></OfficerOnly>} />
        <Route path="/planting-activities" element={<PlantingActivities />} />
        <Route path="/monitoring-visits" element={<MonitoringVisits />} />
        <Route path="/survival-ranking" element={<OfficerOnly><SurvivalRanking /></OfficerOnly>} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="*" element={<p className="muted">Page not found.</p>} />
      </Route>
    </Routes>
  )
}
