import { createTheme } from '@mui/material/styles';
import { ThemeConfig, theme as antdTheme } from 'antd';

export type AppThemeMode = 'light' | 'dark';

export const appThemeTokens = {
  dark: {
    primary: '#e2a6a3',
    secondary: '#a8c1d8',
    background: '#111419',
    paper: '#1b2026',
    border: '#414951',
    text: '#f1f2f4',
    textSecondary: '#b5bdc6',
    success: '#81b99a',
    warning: '#e8bd76',
    error: '#e58a87',
  },
  light: {
    primary: '#a74346',
    secondary: '#547590',
    background: '#f2f5f7',
    paper: '#fbfcfd',
    border: '#d5dfe7',
    text: '#20242a',
    textSecondary: '#5f6872',
    success: '#39785b',
    warning: '#a16b24',
    error: '#b6403d',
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
          borderRadius: 14,
          border: `1px solid ${appThemeTokens[mode].border}`,
          boxShadow: 'none',
          fontWeight: 650,
          letterSpacing: '0.02em',
          textTransform: 'none',
          transition: 'transform 180ms ease, background-color 180ms ease, border-color 180ms ease',
          '&:hover': {
            boxShadow: 'none',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: `linear-gradient(145deg, ${mode === 'dark' ? 'rgba(37, 41, 47, 0.82)' : 'rgba(255, 255, 255, 0.78)'}, ${mode === 'dark' ? 'rgba(27, 32, 38, 0.72)' : 'rgba(244, 247, 249, 0.72)'})`,
          border: `1px solid ${appThemeTokens[mode].border}`,
          borderRadius: 20,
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
    borderRadius: 14,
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
    Button: {
      borderRadius: 14,
      fontWeight: 650,
      controlHeight: 42,
    },
    Input: {
      activeBorderColor: appThemeTokens[mode].secondary,
      hoverBorderColor: appThemeTokens[mode].secondary,
    },
  },
});

export const muiTheme = getMuiTheme('light');
export const antdThemeConfig = getAntdThemeConfig('light');
