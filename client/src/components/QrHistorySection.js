import React from 'react';
import {
  Search,
  Download,
  ExternalLink,
  Trash2,
  Link2,
  Image as ImageIcon,
  QrCode,
  Eye,
} from 'lucide-react';
import { getAccessUrl, getDownloadUrl } from '../services/qrApi';

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function QrHistorySection({
  items,
  loading,
  filterType,
  onFilterChange,
  searchQuery,
  onSearchChange,
  activeId,
  onSelect,
  onDelete,
  onAccessClick,
}) {
  return (
    <section className="history-section" aria-label="Generated QR History">
      <div className="history-header">
        <div>
          <h2 className="history-title">Saved QR Library</h2>
          <p className="history-subtitle">
            Preview, re-download, access, or manage your generated link and photo QR codes.
          </p>
        </div>

        <div className="history-controls">
          <div className="filter-pills" role="group" aria-label="Filter QR type">
            {[
              { id: 'all', label: 'All' },
              { id: 'link', label: 'Links' },
              { id: 'photo', label: 'Photos' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`filter-pill ${filterType === tab.id ? 'filter-pill--active' : ''}`}
                onClick={() => onFilterChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Search title or URL..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search QR library"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="history-empty card">
          <p>Loading QR library...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="history-empty card">
          <QrCode size={36} className="history-empty-icon" />
          <h3>No QR codes found</h3>
          <p>
            {searchQuery || filterType !== 'all'
              ? 'Try clearing your search or switching the filter.'
              : 'Generate your first Link QR or Photo QR above to see it here.'}
          </p>
        </div>
      ) : (
        <div className="history-grid">
          {items.map((item) => {
            const isPhoto = item.type === 'photo';
            const isActive = item._id === activeId;
            return (
              <article
                key={item._id}
                className={`card history-card ${isActive ? 'history-card--active' : ''}`}
              >
                <div className="history-card-top">
                  <button
                    type="button"
                    className="history-qr-thumb-btn"
                    onClick={() => onSelect(item)}
                    title="Preview this QR code"
                  >
                    <img
                      src={item.qrDataUrl}
                      alt={item.title}
                      className="history-qr-thumb"
                    />
                  </button>

                  <div className="history-card-meta">
                    <div className="history-badges">
                      <span
                        className={`type-badge ${
                          isPhoto ? 'type-badge--photo' : 'type-badge--link'
                        }`}
                      >
                        {isPhoto ? <ImageIcon size={12} /> : <Link2 size={12} />}
                        <span>{isPhoto ? 'Photo' : 'Link'}</span>
                      </span>
                      <span className="history-date">{formatDate(item.createdAt)}</span>
                    </div>

                    <h3 className="history-item-title" title={item.title}>
                      {item.title || 'Untitled QR'}
                    </h3>

                    <div className="history-item-url" title={item.targetUrl}>
                      {item.targetUrl}
                    </div>

                    <div className="history-scans">
                      {item.scanCount || 0} {item.scanCount === 1 ? 'access' : 'accesses'}
                    </div>
                  </div>
                </div>

                <div className="history-card-actions">
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => onSelect(item)}
                    title="View in preview"
                  >
                    <Eye size={14} />
                    <span>Preview</span>
                  </button>

                  <a
                    href={getDownloadUrl(item._id, 'png', 640)}
                    className="chip-btn chip-btn--blue"
                    download
                    title="Download PNG"
                  >
                    <Download size={14} />
                    <span>PNG</span>
                  </a>

                  <a
                    href={getAccessUrl(item)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="chip-btn"
                    onClick={() => onAccessClick && onAccessClick()}
                    title="Open destination"
                  >
                    <ExternalLink size={14} />
                    <span>Open</span>
                  </a>

                  <button
                    type="button"
                    className="chip-btn chip-btn--danger"
                    onClick={() => onDelete(item._id)}
                    title="Delete QR code"
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default QrHistorySection;
