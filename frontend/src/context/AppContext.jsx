import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { locationApi, rulesApi } from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Location state
  const [location, setLocation] = useState({
    countryCode: 'IN',
    countryName: 'India',
    stateCode: null,
    stateName: null,
    city: null,
    detected: false,
  });

  // Reference data
  const [violations, setViolations] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [states, setStates] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Active tab: 'chat' | 'calculator' | 'rules'
  const [activeTab, setActiveTab] = useState('chat');

  // Load reference data on mount
  useEffect(() => {
    async function loadRefData() {
      try {
        const [v, vh, s] = await Promise.all([
          rulesApi.getViolations(),
          rulesApi.getVehicles(),
          locationApi.states('IN'),
        ]);
        setViolations(v.data?.filter(v => v.code !== 'ALL') || []);
        setVehicles(vh.data?.filter(v => v.code !== 'ALL') || []);
        setStates(s.data || []);
        setDataLoaded(true);
      } catch (err) {
        console.warn('Ref data load failed (offline?):', err.message);
        setDataLoaded(true);
      }
    }
    loadRefData();
  }, []);

  // Auto-detect location
  useEffect(() => {
    async function detectLocation() {
      try {
        const result = await locationApi.detect();
        if (result.detected && result.countryCode === 'IN') {
          setLocation(prev => ({
            ...prev,
            stateCode: result.stateCode || null,
            stateName: result.stateName || null,
            city: result.city || null,
            detected: true,
          }));
        }
      } catch { /* silent fail */ }
    }
    detectLocation();
  }, []);

  // Online/offline tracking
  useEffect(() => {
    const online = () => setIsOnline(true);
    const offline = () => setIsOnline(false);
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, []);

  const updateLocation = useCallback((loc) => {
    setLocation(prev => ({ ...prev, ...loc }));
  }, []);

  return (
    <AppContext.Provider value={{
      location, updateLocation,
      violations, vehicles, states,
      isOnline, dataLoaded,
      activeTab, setActiveTab,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
