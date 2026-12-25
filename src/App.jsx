import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { EpaperProvider } from './context/EpaperContext';
import Header from './components/Header';
import BreakingNewsTicker from './components/BreakingNewsTicker';
import BottomNewsTicker from './components/BottomNewsTicker';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ReaderPage from './pages/ReaderPage';
import AdminUploadPage from './pages/AdminUploadPage';
import AdminAdsPage from './pages/AdminAdsPage';
import LatestNewsPage from './pages/LatestNewsPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import CityNewsPage from './pages/CityNewsPage';

function AppLayout() {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7]">
      {!isAdminPage && <Header />}
      {!isAdminPage && <BreakingNewsTicker />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/reader/:editionId" element={<ReaderPage />} />
        <Route path="/latest" element={<LatestNewsPage />} />
        <Route path="/latest-news" element={<LatestNewsPage />} />
        <Route path="/city" element={<CityNewsPage />} />
        <Route path="/maharashtra" element={<LatestNewsPage />} />
        <Route path="/news/:id" element={<ArticleDetailPage />} />
        <Route path="/admin" element={<AdminUploadPage />} />
        <Route path="/admin/ads" element={<AdminAdsPage />} />
      </Routes>
      {!isAdminPage && <Footer />}
      {!isAdminPage && <BottomNewsTicker />}
    </div>
  );
}

export default function App() {
  return (
    <EpaperProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </EpaperProvider>
  );
}