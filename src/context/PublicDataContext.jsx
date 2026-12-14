import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicPublishedRecords } from '../services/dataService';

const PublicDataContext = createContext(null);
const RECENT_KEY = 'tn_public_recent_districts_v2';
const FAV_KEY = 'tn_public_fav_districts_v2';

export function PublicDataProvider({ children }) {
  const [records, setRecords] = useState([]);
  const [source, setSource] = useState('loading');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date().toISOString());

  const [recentDistricts, setRecentDistricts] = useState(() => {
    try {
      const r = localStorage.getItem(RECENT_KEY);
      return r ? JSON.parse(r) : [];
    } catch {
      return [];
    }
  });

  const [favDistricts, setFavDistricts] = useState(() => {
    try {
      const f = localStorage.getItem(FAV_KEY);
      return f ? JSON.parse(f) : ['dist-chennai'];
    } catch {
      return ['dist-chennai'];
    }
  });

  const refreshPublicData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPublicPublishedRecords();
      setRecords(res.records);
      setSource(res.source);
      setLastUpdated(new Date().toISOString());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  const recordDistrictVisit = useCallback((districtId) => {
    setRecentDistricts((prev) => {
      const next = [districtId, ...prev.filter((id) => id !== districtId)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFavouriteDistrict = useCallback((districtId) => {
    setFavDistricts((prev) => {
      const next = prev.includes(districtId)
        ? prev.filter((id) => id !== districtId)
        : [...prev, districtId];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <PublicDataContext.Provider
      value={{
        records,
        source,
        loading,
        lastUpdated,
        refreshPublicData,
        recentDistricts,
        favDistricts,
        recordDistrictVisit,
        toggleFavouriteDistrict,
      }}
    >
      {children}
    </PublicDataContext.Provider>
  );
}

export function usePublicData() {
  const ctx = useContext(PublicDataContext);
  if (!ctx) throw new Error('usePublicData must be used inside PublicDataProvider');
  return ctx;
}
