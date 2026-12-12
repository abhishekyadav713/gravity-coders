import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEMO_ALERTS } from '../data/demoData.js';

const AppContext = createContext(null);

// Holds (a) the demo user role and (b) alert changes made while running in demo-data mode,
// so every page shows consistent numbers. In connected mode the backend is the source of truth.
export function AppProvider({ children }) {
  const [role, setRole] = useState('viewer'); // 'viewer' | 'officer'
  const [demoAlerts, setDemoAlerts] = useState(DEMO_ALERTS);

  const updateDemoAlert = useCallback((id, patch) => {
    setDemoAlerts((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }, []);

  const addDemoAlert = useCallback((alert) => {
    setDemoAlerts((list) => [alert, ...list]);
  }, []);

  const value = useMemo(
    () => ({ role, setRole, canManage: role === 'officer', demoAlerts, updateDemoAlert, addDemoAlert }),
    [role, demoAlerts, updateDemoAlert, addDemoAlert]
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
