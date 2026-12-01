import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);

// Years, classes and general settings are needed on almost every screen, so they are loaded once.
export function MetaProvider({ children }) {
  const { user } = useAuth();
  const [meta, setMeta] = useState({ years: [], classes: [], settings: null, loading: true });

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [years, classes, settings] = await Promise.all([api('/settings/years'), api('/settings/classes'), api('/settings/general')]);
      setMeta({ years, classes, settings, loading: false });
    } catch {
      setMeta((m) => ({ ...m, loading: false }));
    }
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const value = useMemo(
    () => ({
      ...meta,
      activeYear: meta.years.find((y) => y.isActive) || null,
      reload: load,
      classById: (id) => meta.classes.find((c) => c._id === id),
    }),
    [meta, load]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useMeta = () => useContext(Ctx);
