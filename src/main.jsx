import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import './styles/modernist.css';
import './styles/app.css';
import './styles/motion.css';
import App from './App';

// /admin (employees) and /news (all posts) are loaded only on those pages.
const AdminApp = lazy(() => import('./admin/AdminApp'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const path = window.location.pathname.replace(/\/+$/, '') || '/';
const Page = path === '/admin' ? AdminApp : path === '/news' ? NewsPage : App;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </React.StrictMode>,
);
