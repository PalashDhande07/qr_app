import React, { useState } from 'react';
import {
  Download,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  Link2,
  Image as ImageIcon,
  BarChart3,
} from 'lucide-react';
import { getAccessUrl, getDownloadUrl } from '../services/qrApi';

function QrPreviewCard({ record, onAccessClick }) {
  const [copied, setCopied] = useState(false);

  if (!record) {
    return (
      <section className="card preview-card preview-card--empty" aria-label="QR Preview">
        <div className="empty-preview">
          <div className="empty-qr-frame">
            <QrCode size={56} strokeWidth={1.5} />
          </div>
          <h3>Your QR Code Preview</h3>
          <p>
            Enter a link or upload a photo above to generate a high-resolution QR code
            ready for PNG/SVG download and instant mobile scanning.
          </p>
          <div className="empty-steps">
            <div className="empty-step">
              <span className="step-num">1</span>
              <span>Choose Link or Photo</span>
            </div>
            <div className="empty-step">
              <span className="step-num">2</span>
              <span>Generate QR Code</span>
            </div>
            <div className="empty-step">
              <span className="step-num">3</span>
              <span>Download or Scan to Access</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const isPhoto = record.type === 'photo';
  const accessUrl = getAccessUrl(record);

  async function handleCopyTarget() {
    try {
      await navigator.clipboard.writeText(record.targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  }

  return (
    <section className="card preview-card" aria-label="Generated QR Code Preview">
      <div className="preview-top">
        <span className={`type-badge ${isPhoto ? 'type-badge--photo' : 'type-badge--link'}`}>
          {isPhoto ? <ImageIcon size={13} /> : <Link2 size={13} />}
          <span>{isPhoto ? 'Photo QR (Cloudinary)' : 'Link QR'}</span>
        </span>

        <span className="scan-badge" title="Total redirect accesses">
          <BarChart3 size={13} />
          <span>{record.scanCount || 0} scans</span>
        </span>
      </div>

      <h3 className="preview-title">{record.title || 'Generated QR'}</h3>

      <div className="qr-stage">
        <div className="qr-frame">
          <img
            src={record.qrDataUrl}
            alt={`QR code for ${record.title}`}
            className="qr-image"
          />
        </div>
        {isPhoto && (
          <div className="photo-mini-card">
            <img
              src={record.targetUrl}
              alt={record.title}
              className="photo-mini-img"
            />
            <div className="photo-mini-text">
              <span className="photo-mini-label">Hosted Photo</span>
              <span className="photo-mini-name">
                {record.photoMeta?.originalName || record.originalValue}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="destination-box">
        <div className="destination-label">Encoded Destination</div>
        <div className="destination-row">
          <a
            href={record.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="destination-link"
            title={record.targetUrl}
          >
            {record.targetUrl}
          </a>
          <button
            type="button"
            className="copy-btn"
            onClick={handleCopyTarget}
            title="Copy target URL"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <div className="preview-actions">
        <a
          href={getDownloadUrl(record._id, 'png', 640)}
          className="btn btn--primary"
          download
        >
          <Download size={17} />
          <span>Download PNG</span>
        </a>

        <a
          href={getDownloadUrl(record._id, 'svg', 640)}
          className="btn btn--secondary"
          download
        >
          <Download size={17} />
          <span>Download SVG</span>
        </a>

        <a
          href={accessUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--outline btn--full-span"
          onClick={() => onAccessClick && onAccessClick()}
        >
          <ExternalLink size={16} />
          <span>{isPhoto ? 'Open & Access Photo via QR' : 'Open & Access Link via QR'}</span>
        </a>
      </div>
    </section>
  );
}

export default QrPreviewCard;
