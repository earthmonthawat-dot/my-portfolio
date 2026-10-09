'use client';

import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { ConfigProvider } from 'antd';
import { applyThemeColors, getAntdThemeConfig, getMuiTheme, setThemeMode, type AppThemeMode } from './theme';

interface AppThemeState {
  mode: AppThemeMode;
}

interface SetThemeAction {
  type: 'set';
  payload: AppThemeMode;
}

interface ToggleThemeAction {
  type: 'toggle';
}

type AppThemeAction = SetThemeAction | ToggleThemeAction;

interface AppThemeContextValue {
  mode: AppThemeMode;
  setMode: (mode: AppThemeMode) => void;
  toggleMode: () => void;
}

const AppThemeContext = createContext<AppThemeContextValue>({
  mode: 'light',
  setMode: () => undefined,
  toggleMode: () => undefined,
});

export const useAppTheme = () => useContext(AppThemeContext);

interface AppThemeProviderProps {
  children: React.ReactNode;
}

const getInitialTheme = (): AppThemeMode => {
  if (typeof window === 'undefined') {
    return 'light';
  }

  const savedMode = window.localStorage.getItem('portfolio-theme-rawblock');
  return savedMode === 'light' || savedMode === 'dark' ? savedMode : 'light';
};

function themeReducer(state: AppThemeState, action: AppThemeAction): AppThemeState {
  switch (action.type) {
    case 'set':
      return { mode: action.payload };
    case 'toggle':
      return { mode: state.mode === 'dark' ? 'light' : 'dark' };
    default:
      return state;
  }
}

export default function AppThemeProvider({ children }: AppThemeProviderProps) {
  const [state, dispatch] = useReducer(themeReducer, undefined, () => ({ mode: getInitialTheme() }));

  useEffect(() => {
    document.documentElement.dataset.theme = state.mode;
    document.documentElement.style.colorScheme = state.mode;
    window.localStorage.setItem('portfolio-theme-rawblock', state.mode);
    applyThemeColors(state.mode);
  }, [state.mode]);

  const value = useMemo<AppThemeContextValue>(
    () => ({
      mode: state.mode,
      setMode: (mode) => {
        setThemeMode(mode);
        dispatch({ type: 'set', payload: mode });
      },
      toggleMode: () => {
        const nextMode = state.mode === 'dark' ? 'light' : 'dark';
        setThemeMode(nextMode);
        dispatch({ type: 'toggle' });
      },
    }),
    [state.mode],
  );

  const muiTheme = useMemo(() => getMuiTheme(state.mode), [state.mode]);
  const antdThemeConfig = useMemo(() => getAntdThemeConfig(state.mode), [state.mode]);

  return (
    <AppThemeContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>
        <CssBaseline />
        <ConfigProvider theme={antdThemeConfig}>
          {children}
        </ConfigProvider>
      </MuiThemeProvider>
    </AppThemeContext.Provider>
  );
}
