import React from 'react';
import { QrCode, Cloud, Database, ShieldCheck } from 'lucide-react';

function Navbar({ health, totalCount }) {
  const dbLabel =
    health?.database === 'mongodb' ? 'MongoDB Connected' : 'Local Store Active';
  const cloudinaryReady = Boolean(health?.cloudinaryConfigured);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <QrCode size={22} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-title">QR Studio</div>
            <div className="brand-subtitle">Link &amp; Photo to QR Platform</div>
          </div>
        </div>

        <div className="status-pills" aria-label="System integration status">
          <div
            className={`status-pill ${
              health?.status === 'ok' ? 'status-pill--ok' : 'status-pill--warn'
            }`}
            title="Backend Database Mode"
          >
            <Database size={14} />
            <span>{health ? dbLabel : 'Connecting API...'}</span>
          </div>

          <div
            className={`status-pill ${
              cloudinaryReady ? 'status-pill--blue' : 'status-pill--warn'
            }`}
            title={
              cloudinaryReady
                ? 'Cloudinary credentials loaded from server .env'
                : 'Add CLOUDINARY_* credentials in server/.env for Photo to QR'
            }
          >
            <Cloud size={14} />
            <span>
              {cloudinaryReady ? 'Cloudinary Ready' : 'Cloudinary Env Needed'}
            </span>
          </div>

          <div
            className="status-pill status-pill--neutral"
            title="Your generated QR codes are scoped to your browser cookies"
          >
            <ShieldCheck size={14} />
            <span>{totalCount} Saved in Cookie Session</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
