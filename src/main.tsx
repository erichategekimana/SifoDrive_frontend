import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App.tsx';
import { I18nService } from './core/services/I18nService';

const rootEl = document.getElementById('root')!;

// Load only the active locale chunk before initial paint so the entry bundle stays lean
I18nService.getInstance()
  .init()
  .finally(() => {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
