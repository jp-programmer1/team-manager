import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

import '@/patio-ui/css/fonts.css';
import '@/components/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
      <App />
  </React.StrictMode>
);
