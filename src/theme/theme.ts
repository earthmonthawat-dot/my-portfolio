import { createTheme } from '@mui/material/styles';
import { ThemeConfig, theme as antdTheme } from 'antd';

// Shared design tokens
export const colors = {
  primary: '#6366f1', // Indigo
  secondary: '#14b8a6', // Teal
  background: '#0b0f19', // Modern solid dark background
  paper: '#111827', // Card/Paper background
  border: '#1f2937', // Subtle border
  text: '#f9fafb', // Off-white
  textSecondary: '#9ca3af', // Gray-400
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
};

// MUI Dark Theme configuration
export const muiTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: colors.primary,
    },
    secondary: {
      main: colors.secondary,
    },
    background: {
      default: colors.background,
      paper: colors.paper,
    },
    text: {
      primary: colors.text,
      secondary: colors.textSecondary,
    },
    divider: colors.border,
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
          backgroundImage: 'none', // Remove default MUI overlay gradient
          border: `1px solid ${colors.border}`,
          borderRadius: 12,
        },
      },
    },
  },
});

// Ant Design Dark Theme configuration
export const antdThemeConfig: ThemeConfig = {
  algorithm: antdTheme.darkAlgorithm,
  token: {
    colorPrimary: colors.primary,
    colorBgBase: colors.background,
    colorBgContainer: colors.paper,
    colorBgLayout: colors.background,
    colorBorderSecondary: colors.border,
    colorBorder: colors.border,
    colorTextBase: colors.text,
    colorTextSecondary: colors.textSecondary,
    borderRadius: 8,
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  components: {
    Menu: {
      colorItemBgSelected: 'rgba(99, 102, 241, 0.15)',
      colorItemTextSelected: colors.primary,
      colorItemBgActive: 'rgba(99, 102, 241, 0.1)',
      colorActiveBarBorderSize: 0, // Disable the bar
    },
    Card: {
      colorBorderSecondary: colors.border,
    },
  },
};
