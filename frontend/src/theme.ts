import { createTheme, ThemeOptions } from '@mui/material/styles';
import { CssBaseline } from '@mui/material'; // Ensure baseline styles
import { amber, deepOrange, grey } from '@mui/material/colors';

// Load Inter font via @font-face (can also be loaded in CSS)

const themeOptions: ThemeOptions = {
  palette: {
    mode: 'dark',
    primary: {
      main: '#90caf9', // soft blue
    },
    secondary: {
      main: '#f48fb1', // pink accent
    },
    background: {
      default: '#121212',
      paper: '#1e1e1e',
    },
    // optional subtle accents
    warning: {
      main: amber[700],
    },
    error: {
      main: deepOrange.A400,
    },
    text: {
      primary: grey[100],
      secondary: grey[400],
    },
  },
  typography: {
    fontFamily: `'Inter', 'Roboto', 'Helvetica', 'Arial', sans-serif`,
    h1: {
      fontSize: '2.5rem',
      fontWeight: 600,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
    },
  },
  components: {
    // Add subtle micro‑animations for buttons and links
    MuiButton: {
      styleOverrides: {
        root: {
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          background: 'rgba(255,255,255,0.02)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.04)',
        },
        rounded: {
          borderRadius: '12px',
        },
      },
    },
  },
};

export const theme = createTheme(themeOptions);

// Export a helper to extend the theme with glassmorphism utilities if needed
