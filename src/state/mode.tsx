import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type ViewMode = 'live' | 'recorded';

interface ModeState {
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
}

const STORAGE_KEY = 'axion:view-mode';

const ModeContext = createContext<ModeState>({ mode: 'recorded', setMode: () => undefined });

function initialMode(): ViewMode {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === 'live' ? 'live' : 'recorded';
  } catch {
    return 'recorded';
  }
}

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ViewMode>(initialMode);
  const value = useMemo(
    () => ({
      mode,
      setMode: (next: ViewMode) => {
        setModeState(next);
        try {
          window.sessionStorage.setItem(STORAGE_KEY, next);
        } catch {
          /* storage can be unavailable; the view still switches */
        }
      },
    }),
    [mode],
  );
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useMode() {
  return useContext(ModeContext);
}
