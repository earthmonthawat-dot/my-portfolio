import { createTheme } from '@mui/material/styles';
import { ThemeConfig, theme as antdTheme } from 'antd';

export type AppThemeMode = 'light' | 'dark';

export const appThemeTokens = {
  dark: {
    primary: '#ffffff',
    secondary: '#ffffff',
    background: '#000000',
    paper: '#000000',
    border: '#ffffff',
    text: '#ffffff',
    textSecondary: '#ffffff',
    success: '#008000',
    warning: '#ffa500',
    error: '#ff0000',
  },
  light: {
    primary: '#000000',
    secondary: '#000000',
    background: '#ffffff',
    paper: '#ffffff',
    border: '#000000',
    text: '#000000',
    textSecondary: '#000000',
    success: '#008000',
    warning: '#ffa500',
    error: '#ff0000',
  },
} as const;

export let activeThemeMode: AppThemeMode = 'light';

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
    fontFamily: 'var(--font-work-sans), sans-serif',
    h1: {
      fontFamily: 'var(--font-archivo-black), sans-serif',
      fontSize: '64px',
      fontWeight: 400,
      lineHeight: 1,
    },
    h2: {
      fontFamily: 'var(--font-archivo-black), sans-serif',
      fontSize: '48px',
      fontWeight: 400,
      lineHeight: 1.05,
    },
    h3: {
      fontFamily: 'var(--font-archivo-black), sans-serif',
      fontSize: '32px',
      fontWeight: 400,
      lineHeight: 1.1,
    },
    h4: {
      fontFamily: 'var(--font-work-sans), sans-serif',
      fontSize: '22px',
      fontWeight: 600,
      lineHeight: 1.2,
    },
    body1: {
      fontFamily: 'var(--font-work-sans), sans-serif',
      fontSize: '16px',
      lineHeight: 1.6,
    },
    body2: {
      fontFamily: 'var(--font-work-sans), sans-serif',
      fontSize: '14px',
      lineHeight: 1.5,
    },
    button: {
      textTransform: 'uppercase',
      letterSpacing: '2px',
      fontWeight: 700,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          border: `3px solid ${appThemeTokens[mode].primary}`,
          boxShadow: 'none',
          transition: 'none',
          '&:hover': {
            boxShadow: 'none',
            backgroundColor: appThemeTokens[mode].background,
            color: appThemeTokens[mode].primary,
          },
          '&:active': {
            borderWidth: 5,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: `3px solid ${appThemeTokens[mode].border}`,
          borderRadius: 0,
          boxShadow: 'none',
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
    borderRadius: 0,
    fontFamily: 'var(--font-work-sans), sans-serif',
  },
  components: {
    Menu: {
      colorItemBgSelected: appThemeTokens[mode].primary,
      colorItemTextSelected: appThemeTokens[mode].background,
      colorItemBgActive: appThemeTokens[mode].primary,
      colorActiveBarBorderSize: 0,
    },
    Card: {
      colorBorderSecondary: appThemeTokens[mode].border,
    },
  },
});

export const muiTheme = getMuiTheme('light');
export const antdThemeConfig = getAntdThemeConfig('light');
