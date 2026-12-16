import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, MemoryRouter } from 'react-router-dom';
// Demo build: hash URLs on file:// and http(s); an in-memory router inside sandboxed previews (about:srcdoc has no usable base URL).
const realUrl = /^(file|https?):/.test(location.href);
const Router = import.meta.env.VITE_DEMO ? (realUrl ? HashRouter : MemoryRouter) : BrowserRouter;
import './index.css';
import { applyTheme } from './theme';
applyTheme();
import App from './App';
import { AuthProvider } from './auth';
import { RsvpProvider, SavedProvider } from './saved';
import { Toaster } from '@/components/ui/sonner';

if (import.meta.env.VITE_DEMO) (await import('./demo')).installDemo();
createRoot(document.getElementById('root')).render(
  <StrictMode><Router><AuthProvider><SavedProvider><RsvpProvider><App /><Toaster /></RsvpProvider></SavedProvider></AuthProvider></Router></StrictMode>,
);
