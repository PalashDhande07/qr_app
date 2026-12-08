import React, { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import GeneratorCard from './components/GeneratorCard';
import QrPreviewCard from './components/QrPreviewCard';
import QrHistorySection from './components/QrHistorySection';
import {
  createLinkQr,
  createPhotoQr,
  deleteQr,
  fetchHealth,
  fetchQrList,
} from './services/qrApi';
import { ensureUserCookie, saveQrsToCookie } from './utils/qrCookies';
import './App.css';

function App() {
  const [mode, setMode] = useState('link');
  const [health, setHealth] = useState(null);
  const [qrList, setQrList] = useState([]);
  const [activeQr, setActiveQr] = useState(null);

  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingList, setLoadingList] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    ensureUserCookie();
  }, []);

  const loadHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch {
      setHealth({ status: 'offline', cloudinaryConfigured: false });
    }
  }, []);

  const loadQrs = useCallback(async (type = filterType, search = searchQuery) => {
    setLoadingList(true);
    try {
      const res = await fetchQrList({ type, search });
      const items = res.data || [];
      setQrList(items);
      if (type === 'all' && !search.trim()) {
        saveQrsToCookie(items);
      }
      setActiveQr((prev) => {
        if (!prev) return items[0] || null;
        const refreshed = items.find((item) => item._id === prev._id);
        return refreshed || prev;
      });
    } catch (err) {
      setErrorMessage(err.message || 'Unable to connect to the QR backend API.');
    } finally {
      setLoadingList(false);
    }
  }, [filterType, searchQuery]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadQrs(filterType, searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [filterType, searchQuery, loadQrs]);

  async function handleGenerateLink(payload) {
    setIsGenerating(true);
    setErrorMessage('');
    try {
      const res = await createLinkQr(payload);
      const created = res.data;
      setActiveQr(created);
      await loadQrs(filterType, searchQuery);
      return created;
    } catch (err) {
      setErrorMessage(err.message || 'Failed to generate link QR code.');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleGeneratePhoto(payload) {
    setIsGenerating(true);
    setErrorMessage('');
    try {
      const res = await createPhotoQr(payload);
      const created = res.data;
      setActiveQr(created);
      await loadQrs(filterType, searchQuery);
      return created;
    } catch (err) {
      setErrorMessage(err.message || 'Failed to upload photo and generate QR code.');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteQr(id);
      setQrList((prev) => {
        const next = prev.filter((item) => item._id !== id);
        if (filterType === 'all' && !searchQuery.trim()) {
          saveQrsToCookie(next);
        }
        return next;
      });
      setActiveQr((prev) => (prev && prev._id === id ? null : prev));
    } catch (err) {
      setErrorMessage(err.message || 'Failed to delete QR code.');
    }
  }

  function handleAccessRefresh() {
    setTimeout(() => {
      loadQrs(filterType, searchQuery);
    }, 600);
  }

  return (
    <div className="app-shell">
      <Navbar health={health} totalCount={qrList.length} />

      <main className="container main-content">
        <section className="hero-banner">
          <div className="hero-badge">Instant Link &amp; Photo QR Studio</div>
          <h1 className="hero-title">
            Turn Any <span>Link</span> or <span>Photo</span> into a Scannable QR Code
          </h1>
          <p className="hero-subtitle">
            Generate crisp QR codes from web URLs or upload photos directly to Cloudinary.
            Download in PNG or SVG and access your content from any device.
          </p>
        </section>

        <div className="studio-grid">
          <GeneratorCard
            mode={mode}
            onModeChange={setMode}
            onGenerateLink={handleGenerateLink}
            onGeneratePhoto={handleGeneratePhoto}
            isGenerating={isGenerating}
            cloudinaryConfigured={Boolean(health?.cloudinaryConfigured)}
            errorMessage={errorMessage}
            onClearError={() => setErrorMessage('')}
          />

          <QrPreviewCard
            record={activeQr}
            onAccessClick={handleAccessRefresh}
          />
        </div>

        <QrHistorySection
          items={qrList}
          loading={loadingList}
          filterType={filterType}
          onFilterChange={setFilterType}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeId={activeQr?._id}
          onSelect={(item) => {
            setActiveQr(item);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={handleDelete}
          onAccessClick={handleAccessRefresh}
        />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>QR Studio • Link to QR &amp; Photo to QR</span>
          <span>Powered by Express, MongoDB &amp; Cloudinary</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
