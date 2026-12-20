import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import '../fonts.js';
import '../index.css';
import './panel.css';
import PanelApp from './PanelApp.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <PanelApp />
    </HelmetProvider>
  </StrictMode>,
);
