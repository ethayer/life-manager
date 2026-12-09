import '@fontsource-variable/inter';
import '@fontsource-variable/newsreader';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { SageThemeProvider } from './components/SageThemeProvider';
import { SessionProvider } from './components/SessionProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <SageThemeProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </SageThemeProvider>
    </SessionProvider>
  </StrictMode>,
);
