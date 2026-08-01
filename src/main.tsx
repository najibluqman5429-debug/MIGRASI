import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Pendaftaran Service Worker yang dinamik untuk mengelakkan ralat origin mismatch
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = '/sw.js'; 
    
    navigator.serviceWorker.register(swUrl)
      .then(reg => {
        console.log('SERQI Engine: Offline mode ready at', reg.scope);
      })
      .catch(err => {
        console.warn('SERQI Engine: PWA feature limited', err.message);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
