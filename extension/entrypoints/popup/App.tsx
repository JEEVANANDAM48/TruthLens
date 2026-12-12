import { useEffect, useState } from 'react';

const TRUTHLENS_WEB_BASE =
  import.meta.env.WXT_TRUTHLENS_APP_URL || 'http://127.0.0.1:5173';

export default function App() {
  const [activeUrl, setActiveUrl] = useState<string>('');
  const [selectedText, setSelectedText] = useState<string>('');
  const [statusNote, setStatusNote] = useState<string>('');

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentUrl = tabs[0]?.url ?? '';
      if (currentUrl.startsWith('http://') || currentUrl.startsWith('https://')) {
        setActiveUrl(currentUrl);
      }
    });
  }, []);

  const openInTruthLens = async (category: 'url' | 'text', value: string) => {
    if (!value.trim()) {
      setStatusNote('Provide a valid URL or text snippet before sending.');
      return;
    }
    await chrome.storage.local.set({
      pendingSubmission: {
        category,
        value: value.trim(),
        capturedAt: new Date().toISOString(),
      },
    });
    await chrome.tabs.create({
      url: `${TRUTHLENS_WEB_BASE}/app/analyze`,
    });
  };

  return (
    <div className="tl-container">
      <div className="tl-header">
        <div className="tl-brand">
          Truth<span>Lens</span>
        </div>
        <span className="tl-badge">MV3 Privacy-First</span>
      </div>

      <div className="tl-card">
        <span className="tl-label">Active Tab URL (Explicit Check)</span>
        <div className="tl-url">
          {activeUrl || 'No public http(s) tab selected.'}
        </div>
        <button
          type="button"
          className="tl-btn"
          disabled={!activeUrl}
          onClick={() => openInTruthLens('url', activeUrl)}
        >
          Inspect URL in TruthLens
        </button>
      </div>

      <div className="tl-card">
        <label htmlFor="snippet" className="tl-label">
          Inspect Message or Selected Snippet
        </label>
        <textarea
          id="snippet"
          rows={3}
          className="tl-textarea"
          value={selectedText}
          onChange={(e) => setSelectedText(e.target.value)}
          placeholder="Paste suspicious text or right-click highlighted text on any page..."
        />
        <button
          type="button"
          className="tl-btn tl-btn-secondary"
          onClick={() => openInTruthLens('text', selectedText)}
        >
          Send Snippet to Intelligence Center
        </button>
      </div>

      {statusNote ? <p className="tl-note">{statusNote}</p> : null}

      <p className="tl-note">
        Minimal permissions only: TruthLens never collects browsing history or reads pages
        without your explicit click.
      </p>
    </div>
  );
}
