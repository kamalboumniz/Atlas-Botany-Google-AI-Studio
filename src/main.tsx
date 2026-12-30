import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { ensureLocaleLoaded } from './data/locales/runtime';
import type { Language } from './types';
import './index.css';

const VALID_LANGS: Language[] = ['en', 'fr', 'de', 'es', 'zh', 'ar'];

function detectInitialLang(): Language {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q && VALID_LANGS.includes(q as Language)) return q as Language;
    const saved = window.localStorage.getItem('atlasbotany_lang');
    if (saved && VALID_LANGS.includes(saved as Language)) return saved as Language;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function mountApp() {
  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  );
}

const initialLang = detectInitialLang();
if (initialLang === 'en') {
  mountApp();
} else {
  void ensureLocaleLoaded(initialLang).finally(mountApp);
}
