import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import { StoreProvider } from './context/StoreContext';
import { installStaticApiFallback } from './utils/staticMockApi';
import './styles/store.css';
import './styles/admin.css';

const isStaticPages = import.meta.env.VITE_STATIC_MODE === 'true';
if (isStaticPages) {
  installStaticApiFallback();
}

const Router = isStaticPages ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <StoreProvider>
        <App />
      </StoreProvider>
    </Router>
  </React.StrictMode>
);
