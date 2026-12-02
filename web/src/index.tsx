import '@fontsource/open-sans/400.css';
import '@fontsource/open-sans/700.css';
import '@ogcio/design-system-react/styles.css';
import '@ogcio/theme-govie/theme.css';
import './cteic-theme.css';

import { createTheme, ThemeProvider } from '@mui/material/styles';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './app';
import { makeStore } from './store';

const muiTheme = createTheme({
  palette: { primary: { main: '#062033' }, secondary: { main: '#9acd32' } },
  typography: { fontFamily: "'Open Sans', Arial, sans-serif" },
});

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element missing');
}

createRoot(root).render(
  <StrictMode>
    <Provider store={makeStore()}>
      <ThemeProvider theme={muiTheme}>
        <App />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
);
