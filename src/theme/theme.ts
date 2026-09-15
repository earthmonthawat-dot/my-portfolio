import { createTheme } from '@mui/material/styles';
import { ThemeConfig, theme as antdTheme } from 'antd';

export type AppThemeMode = 'light' | 'dark';

export const appThemeTokens = {
  dark: {
    primary: '#6366f1',
    secondary: '#14b8a6',
    background: '#0b0f19',
    paper: '#111827',
    border: '#1f2937',
    text: '#f9fafb',
    textSecondary: '#9ca3af',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
  },
  light: {
    primary: '#4f46e5',
    secondary: '#0f766e',
    background: '#f3f6fb',
    paper: '#ffffff',
    border: '#dfe5ef',
    text: '#111827',
    textSecondary: '#6b7280',
    success: '#059669',
    warning: '#d97706',
    error: '#dc2626',
  },
} as const;

export let activeThemeMode: AppThemeMode = 'dark';

export const colors = new Proxy({ ...appThemeTokens.dark }, {
  get(target, prop) {
    const value = appThemeTokens[activeThemeMode][prop as keyof typeof appThemeTokens.dark];
    if (typeof value !== 'undefined') {
      return value;
    }

    return Reflect.get(target, prop);
  },
});

export const getThemeColors = (mode: AppThemeMode) => appThemeTokens[mode];

export const setThemeMode = (mode: AppThemeMode) => {
  activeThemeMode = mode;
  Object.assign(colors, appThemeTokens[mode]);
};

export const applyThemeColors = (mode: AppThemeMode) => {
  setThemeMode(mode);
};

export const getMuiTheme = (mode: AppThemeMode) => createTheme({
  palette: {
    mode,
    primary: {
      main: appThemeTokens[mode].primary,
    },
    secondary: {
      main: appThemeTokens[mode].secondary,
    },
    background: {
      default: appThemeTokens[mode].background,
      paper: appThemeTokens[mode].paper,
    },
    text: {
      primary: appThemeTokens[mode].text,
      secondary: appThemeTokens[mode].textSecondary,
    },
    divider: appThemeTokens[mode].border,
  },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    h1: {
      fontWeight: 800,
    },
    h2: {
      fontWeight: 700,
    },
    h3: {
      fontWeight: 700,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: `1px solid ${appThemeTokens[mode].border}`,
          borderRadius: 12,
        },
      },
    },
  },
});

export const getAntdThemeConfig = (mode: AppThemeMode): ThemeConfig => ({
  algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: appThemeTokens[mode].primary,
    colorBgBase: appThemeTokens[mode].background,
    colorBgContainer: appThemeTokens[mode].paper,
    colorBgLayout: appThemeTokens[mode].background,
    colorBorderSecondary: appThemeTokens[mode].border,
    colorBorder: appThemeTokens[mode].border,
    colorTextBase: appThemeTokens[mode].text,
    colorTextSecondary: appThemeTokens[mode].textSecondary,
    borderRadius: 8,
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  components: {
    Menu: {
      colorItemBgSelected: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(79, 70, 229, 0.08)',
      colorItemTextSelected: appThemeTokens[mode].primary,
      colorItemBgActive: mode === 'dark' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(79, 70, 229, 0.06)',
      colorActiveBarBorderSize: 0,
    },
    Card: {
      colorBorderSecondary: appThemeTokens[mode].border,
    },
  },
});

export const muiTheme = getMuiTheme('dark');
export const antdThemeConfig = getAntdThemeConfig('dark');
