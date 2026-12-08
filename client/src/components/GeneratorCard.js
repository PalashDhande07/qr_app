import React, { useRef, useState } from 'react';
import {
  Link2,
  Image as ImageIcon,
  UploadCloud,
  Sparkles,
  SlidersHorizontal,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

const COLOR_PRESETS = [
  { label: 'Navy Ink', value: '#0F172A' },
  { label: 'Cobalt Blue', value: '#2563EB' },
  { label: 'Royal Blue', value: '#1E3A8A' },
  { label: 'Ocean', value: '#0369A1' },
];

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function GeneratorCard({
  mode,
  onModeChange,
  onGenerateLink,
  onGeneratePhoto,
  isGenerating,
  cloudinaryConfigured,
  errorMessage,
  onClearError,
}) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [showStylePanel, setShowStylePanel] = useState(false);
  const [foregroundColor, setForegroundColor] = useState('#0F172A');
  const [errorCorrectionLevel, setErrorCorrectionLevel] = useState('M');
  const [width, setWidth] = useState(400);

  const fileInputRef = useRef(null);

  function handleFileSelection(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return;
    }
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setSelectedFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    onClearError();
  }

  function clearSelectedFile() {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setSelectedFile(null);
    setPhotoPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    onClearError();

    const stylePayload = {
      title,
      foregroundColor,
      backgroundColor: '#FFFFFF',
      width,
      errorCorrectionLevel,
    };

    if (mode === 'link') {
      const created = await onGenerateLink({ url, ...stylePayload });
      if (created) {
        setUrl('');
        setTitle('');
      }
      return;
    }

    if (!selectedFile) return;
    const created = await onGeneratePhoto({ file: selectedFile, ...stylePayload });
    if (created) {
      clearSelectedFile();
      setTitle('');
    }
  }

  return (
    <section className="card generator-card" aria-label="QR Code Generator">
      <div className="card-header">
        <div>
          <h2 className="card-title">Create New QR Code</h2>
          <p className="card-desc">
            Convert any web link or uploaded photo into a scannable, downloadable QR.
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="mode-tabs" role="tablist" aria-label="QR source type">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'link'}
          className={`mode-tab ${mode === 'link' ? 'mode-tab--active' : ''}`}
          onClick={() => {
            onModeChange('link');
            onClearError();
          }}
        >
          <Link2 size={17} />
          <span>Link to QR</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'photo'}
          className={`mode-tab ${mode === 'photo' ? 'mode-tab--active' : ''}`}
          onClick={() => {
            onModeChange('photo');
            onClearError();
          }}
        >
          <ImageIcon size={17} />
          <span>Photo to QR</span>
        </button>
      </div>

      {mode === 'photo' && !cloudinaryConfigured && (
        <div className="notice notice--warning" role="status">
          <AlertCircle size={18} />
          <div>
            <strong>Cloudinary credentials missing in server/.env</strong>
            <span>
              Add <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and{' '}
              <code>CLOUDINARY_API_SECRET</code> in <code>server/.env</code> and restart the
              backend to upload photos.
            </span>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="notice notice--error" role="alert">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="generator-form">
        {mode === 'link' ? (
          <div className="form-group">
            <label htmlFor="qr-url-input" className="form-label">
              Destination URL <span className="required-star">*</span>
            </label>
            <div className="input-with-icon">
              <Link2 size={18} className="input-icon" />
              <input
                id="qr-url-input"
                type="text"
                className="form-input form-input--with-icon"
                placeholder="https://your-website.com/landing-page"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
            <p className="field-hint">
              Works with any http:// or https:// URL. Missing protocol defaults to https://.
            </p>
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">
              Upload Photo (Hosted on Cloudinary) <span className="required-star">*</span>
            </label>

            {!selectedFile ? (
              <div
                className={`dropzone ${isDragging ? 'dropzone--active' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <div className="dropzone-icon">
                  <UploadCloud size={28} />
                </div>
                <div className="dropzone-title">
                  Drag &amp; drop a photo here, or <span>browse file</span>
                </div>
                <div className="dropzone-meta">
                  Supports JPG, PNG, WEBP, GIF, AVIF up to 10 MB
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                />
              </div>
            ) : (
              <div className="file-preview-box">
                <img
                  src={photoPreviewUrl}
                  alt="Selected upload preview"
                  className="file-preview-thumb"
                />
                <div className="file-preview-info">
                  <div className="file-preview-name">{selectedFile.name}</div>
                  <div className="file-preview-meta">
                    <CheckCircle2 size={14} />
                    <span>{formatBytes(selectedFile.size)} • Ready for Cloudinary</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={clearSelectedFile}
                  aria-label="Remove selected photo"
                  title="Remove photo"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="qr-title-input" className="form-label">
            Label / Title <span className="optional-tag">(Optional)</span>
          </label>
          <input
            id="qr-title-input"
            type="text"
            className="form-input"
            placeholder={
              mode === 'link'
                ? 'e.g. Product Launch Page'
                : 'e.g. Event Banner or Menu Photo'
            }
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* Style Customization Toggle */}
        <div className="style-accordion">
          <button
            type="button"
            className="style-toggle-btn"
            onClick={() => setShowStylePanel((prev) => !prev)}
          >
            <span className="style-toggle-label">
              <SlidersHorizontal size={15} />
              Customize QR Appearance
            </span>
            <span className="style-toggle-summary">
              <span
                className="color-dot"
                style={{ backgroundColor: foregroundColor }}
              />
              {width}px • Level {errorCorrectionLevel}
            </span>
          </button>

          {showStylePanel && (
            <div className="style-panel">
              <div className="style-row">
                <span className="style-label">QR Foreground Color</span>
                <div className="color-presets">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      className={`color-chip ${
                        foregroundColor.toUpperCase() === preset.value
                          ? 'color-chip--active'
                          : ''
                      }`}
                      onClick={() => setForegroundColor(preset.value)}
                      title={preset.label}
                    >
                      <span
                        className="color-swatch"
                        style={{ backgroundColor: preset.value }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                  <label className="color-picker-wrap" title="Custom color">
                    <input
                      type="color"
                      value={foregroundColor}
                      onChange={(e) => setForegroundColor(e.target.value)}
                    />
                    <span>Custom</span>
                  </label>
                </div>
              </div>

              <div className="style-grid-2">
                <div>
                  <label htmlFor="qr-size-select" className="style-label">
                    Resolution
                  </label>
                  <select
                    id="qr-size-select"
                    className="form-select"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                  >
                    <option value={320}>Standard (320px)</option>
                    <option value={400}>Crisp HD (400px)</option>
                    <option value={640}>Print Ready (640px)</option>
                    <option value={1024}>Ultra High (1024px)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="qr-ecl-select" className="style-label">
                    Error Correction
                  </label>
                  <select
                    id="qr-ecl-select"
                    className="form-select"
                    value={errorCorrectionLevel}
                    onChange={(e) => setErrorCorrectionLevel(e.target.value)}
                  >
                    <option value="L">Low (7%)</option>
                    <option value="M">Medium (15%)</option>
                    <option value="Q">Quartile (25%)</option>
                    <option value="H">High (30%)</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="btn btn--primary btn--full"
          disabled={
            isGenerating ||
            (mode === 'link' ? !url.trim() : !selectedFile)
          }
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="spin" />
              <span>
                {mode === 'photo'
                  ? 'Uploading to Cloudinary & Generating...'
                  : 'Generating QR Code...'}
              </span>
            </>
          ) : (
            <>
              <Sparkles size={18} />
              <span>
                {mode === 'photo'
                  ? 'Upload Photo & Generate QR'
                  : 'Generate Link QR Code'}
              </span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}

export default GeneratorCard;
