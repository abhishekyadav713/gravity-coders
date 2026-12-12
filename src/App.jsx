import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Predict from './pages/Predict.jsx';
import RiskMap from './pages/RiskMap.jsx';
import BurnedArea from './pages/BurnedArea.jsx';
import Agent from './pages/Agent.jsx';
import Alerts from './pages/Alerts.jsx';
import Checklist from './pages/Checklist.jsx';
import Resources from './pages/Resources.jsx';
import About from './pages/About.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="predict" element={<Predict />} />
        <Route path="map" element={<RiskMap />} />
        <Route path="burned-area" element={<BurnedArea />} />
        <Route path="agent" element={<Agent />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="checklist" element={<Checklist />} />
        <Route path="resources" element={<Resources />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
