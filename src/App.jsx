import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Download,
  ExternalLink,
  FileSearch,
  Globe2,
  Info,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Menu,
  Pause,
  Quote,
  ScanSearch,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Type,
  X,
} from 'lucide-react';

const PLATFORMS = [
  { id: 'auto', label: 'Automatisch', mark: '✦' },
  { id: 'tiktok', label: 'TikTok', mark: 'T' },
  { id: 'facebook', label: 'Facebook', mark: 'f' },
  { id: 'instagram', label: 'Instagram', mark: '◎' },
  { id: 'youtube', label: 'YouTube', mark: '▶' },
  { id: 'x', label: 'X', mark: 'X' },
];

const MOVE_INFO = [
  {
    id: 'stop',
    number: '01',
    title: 'Stop',
    english: 'Stop',
    icon: Pause,
    description: 'Atme kurz durch. Nicht teilen, bevor du weißt, wer die Information ausspricht.',
  },
  {
    id: 'investigate',
    number: '02',
    title: 'Quelle prüfen',
    english: 'Investigate the source',
    icon: ScanSearch,
    description: 'Wer steht hinter dem Account? Lateral nach Wikipedia, Impressum und unabhängigen Quellen suchen.',
  },
  {
    id: 'coverage',
    number: '03',
    title: 'Bessere Berichterstattung',
    english: 'Find better coverage',
    icon: Search,
    description: 'Nicht nur diesen Post lesen. Nach besserer Berichterstattung und dem Konsens suchen.',
  },
  {
    id: 'context',
    number: '04',
    title: 'Originalkontext',
    english: 'Trace the original context',
    icon: FileSearch,
    description: 'Video, Bild oder Zitat zum Original zurückverfolgen – was wurde herausgeschnitten?',
  },
];

const VERDICT_META = {
  supported: { label: 'Gut belegt', headline: 'Die Belege tragen die Aussage.', tone: 'positive' },
  misleading: { label: 'Kontext prüfen', headline: 'Die Aussage braucht mehr Kontext.', tone: 'warning' },
  unsupported: { label: 'Nicht belegt', headline: 'Für diese Aussage fehlen Belege.', tone: 'negative' },
  false: { label: 'Widerlegt', headline: 'Die vorliegenden Belege widersprechen der Aussage.', tone: 'negative' },
  unclear: { label: 'Noch nicht verifiziert', headline: 'Ein klarer Blick braucht mehr Kontext.', tone: 'neutral' },
};

function domainOf(value) {
  if (!value) return '';
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function formatDate(value) {
  if (!value) return '';
  try {
    return new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(
      new Date(value),
    );
  } catch {
    return '';
  }
}

function EmptyReport() {
  return (
    <div className="empty-report">
      <div className="empty-report-visual" aria-hidden="true">
        <span className="orbit orbit-one" />
        <span className="orbit orbit-two" />
        <span className="scan-core"><ScanSearch size={28} strokeWidth={1.6} /></span>
      </div>
      <span className="report-kicker">DEIN PRÜFBERICHT</span>
      <h3>Dein Kontext.<br />Dein erster Blick.</h3>
      <p>Nach dem Check siehst du hier, was geprüft wurde, welche Belege fehlen und was du selbst nachprüfen kannst.</p>
      <div className="mini-moves">
        {MOVE_INFO.map((move) => (
          <div className="mini-move" key={move.id}>
            <span>{move.number}</span>
            <div>
              <strong>{move.title}</strong>
              <small>{move.english}</small>
            </div>
            <ChevronRight size={15} />
          </div>
        ))}
      </div>
      <div className="empty-note"><Info size={15} /> Keine automatische Weiterleitung aufs Teilen.</div>
    </div>
  );
}

function LoadingReport() {
  return (
    <div className="loading-report" aria-live="polite">
      <div className="loading-icon"><LoaderCircle className="spin" size={30} /></div>
      <span className="report-kicker">SIFT ARBEITET</span>
      <h3>Einen Moment<br />zur Orientierung.</h3>
      <p>Wir schauen auf Quelle, Berichterstattung und Originalkontext – nicht nur auf den ersten Eindruck.</p>
      <div className="loading-steps">
        {MOVE_INFO.map((move, index) => (
          <div className={`loading-step loading-step-${index}`} key={move.id}>
            <span className="loading-step-dot" />
            <span>{move.title}</span>
            <LoaderCircle className="spin" size={14} />
          </div>
        ))}
      </div>
      <div className="empty-note"><LockKeyhole size={14} /> Deine Eingabe wird nicht veröffentlicht.</div>
    </div>
  );
}

function Report({ report, onReset, onCopy }) {
  const meta = VERDICT_META[report.verdict] || VERDICT_META.unclear;
  const moves = report.moves || MOVE_INFO.map((move) => ({ ...move, status: 'pending', text: '' }));
  const domain = domainOf(report.page?.url || report.input?.url);
  return (
    <div className="report-content">
      <div className="report-topline">
        <span className="report-kicker">DEIN PRÜFBERICHT</span>
        <span className="report-date"><Clock3 size={13} /> {formatDate(report.createdAt)}</span>
      </div>
      <div className={`verdict-badge verdict-${meta.tone}`}>
        <span className="verdict-dot" />
        {meta.label}
      </div>
      <h3 className="verdict-headline">{meta.headline}</h3>
      <p className="report-summary">{report.summary}</p>
      <div className="report-meta">
        <span><Globe2 size={14} /> {domain || 'Text / Caption'}</span>
        <span><Sparkles size={14} /> {report.aiUsed ? 'KI + Recherche' : 'SIFT-Assistent'}</span>
      </div>
      {report.aiUsed && (
        <div className="confidence-block">
          <div><span>Beleglage</span><strong>{Math.round((report.confidence || 0) * 100)} %</strong></div>
          <div className="confidence-track"><span style={{ width: `${Math.round((report.confidence || 0) * 100)}%` }} /></div>
          <small>Eine Einschätzung der Beleglage, keine Gewissheit.</small>
        </div>
      )}

      <section className="report-section">
        <div className="section-label"><span>01</span> DIE VIER MOVES</div>
        <div className="report-moves">
          {moves.map((move) => {
            const MoveIcon = MOVE_INFO.find((item) => item.id === move.id)?.icon || Circle;
            return (
              <div className={`report-move ${move.status === 'pending' ? 'is-pending' : ''}`} key={move.id || move.english}>
                <div className="move-icon">{move.status === 'pending' ? <Circle size={15} /> : <Check size={15} />}</div>
                <div className="move-copy">
                  <div className="move-title-row">
                    <strong>{move.title || move.english}</strong>
                    <span>{move.number}</span>
                  </div>
                  <small>{move.english}</small>
                  {move.text && <p>{move.text}</p>}
                </div>
                <MoveIcon className="move-watermark" size={18} strokeWidth={1.4} />
              </div>
            );
          })}
        </div>
      </section>

      {report.evidence?.length > 0 && (
        <section className="report-section">
          <div className="section-label"><span>02</span> QUELLEN & BELEGE</div>
          <div className="evidence-list">
            {report.evidence.map((item, index) => {
              const content = (
                <>
                  <div className="evidence-icon">{item.type === 'Quelle' ? <Globe2 size={16} /> : <Search size={16} />}</div>
                  <div className="evidence-copy">
                    <span className="evidence-type">{item.type || 'Beleg'} · {index + 1}</span>
                    <strong>{item.title}</strong>
                    {item.detail && <p>{item.detail}</p>}
                  </div>
                  {item.url && <ExternalLink size={15} className="evidence-link-icon" />}
                </>
              );
              return item.url ? (
                <a className="evidence-item" href={item.url} target="_blank" rel="noreferrer" key={`${item.url}-${index}`}>
                  {content}
                </a>
              ) : (
                <div className="evidence-item" key={`evidence-${index}`}>{content}</div>
              );
            })}
          </div>
          <p className="section-footnote">Suchtreffer sind Orientierung, keine automatisch verifizierte Bestätigung.</p>
        </section>
      )}

      {report.caveats?.length > 0 && (
        <div className="report-callout warning-callout">
          <AlertTriangle size={17} />
          <div>
            <strong>Was du wissen solltest</strong>
            <ul>{report.caveats.map((caveat, index) => <li key={index}>{caveat}</li>)}</ul>
          </div>
        </div>
      )}

      {report.needsUser?.length > 0 && (
        <div className="report-callout next-callout">
          <Info size={17} />
          <div>
            <strong>Für den nächsten Schritt</strong>
            <ul>{report.needsUser.map((item, index) => <li key={index}>{item}</li>)}</ul>
          </div>
        </div>
      )}

      <p className="report-disclaimer">{report.disclaimer}</p>
      <div className="report-actions">
        <button className="button button-light" type="button" onClick={onReset}>Neue Prüfung <ArrowRight size={16} /></button>
        <button className="icon-button report-copy" type="button" onClick={onCopy} aria-label="Bericht kopieren" title="Bericht kopieren"><CopyIcon /></button>
      </div>
    </div>
  );
}

function CopyIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

async function readSharedContent() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('shared');
  if (token && token !== '1') {
    try {
      const response = await fetch(`/api/share/${encodeURIComponent(token)}`, { cache: 'no-store' });
      if (response.ok) return await response.json();
    } catch {
      // The service-worker share cache is tried below.
    }
  }
  try {
    const response = await fetch('/__fakecheck_share', { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      return data.shared || data;
    }
  } catch {
    // A regular browser navigation has no share payload.
  }
  const url = params.get('url') || '';
  const text = params.get('text') || params.get('title') || '';
  return url || text ? { url, text, title: params.get('title') || '' } : null;
}

export default function App() {
  const [mode, setMode] = useState('url');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [platform, setPlatform] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const reportRef = useRef(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // The app still works without install/share-target support.
      });
    }
    fetch('/api/health')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) setAiConfigured(Boolean(data.aiConfigured)); })
      .catch(() => {});
    const onInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setNotice('FakeCheck wurde installiert.');
    };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const isShareRoute = window.location.pathname === '/share-target' || new URLSearchParams(window.location.search).has('shared');
    if (!isShareRoute) return;
    let active = true;
    readSharedContent().then((shared) => {
      if (!active) return;
      if (shared && (shared.url || shared.text || shared.title)) {
        const sharedUrl = shared.url || '';
        const sharedText = shared.text || shared.title || '';
        if (sharedUrl && !sharedText) {
          setMode('url');
          setUrl(sharedUrl);
        } else {
          setMode('text');
          setText(sharedText ? `${sharedText}${sharedUrl && !sharedText.includes(sharedUrl) ? `\n${sharedUrl}` : ''}` : sharedUrl);
        }
        setNotice('Inhalt aus dem Teilen-Menü übernommen. Jetzt prüfen.');
      } else {
        setNotice('Teilen wird von diesem Browser noch nicht unterstützt. Du kannst Link oder Text hier einfügen.');
      }
      window.history.replaceState({}, '', '/');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const installApp = async () => {
    if (!deferredPrompt) {
      setNotice('Installation über das Browsermenü: „Zum Startbildschirm hinzufügen“ oder „App installieren“.');
      return;
    }
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (mode === 'url' && !url.trim()) {
      setError('Füge zuerst einen öffentlichen Link ein.');
      return;
    }
    if (mode === 'text' && !text.trim()) {
      setError('Füge zuerst einen Text, ein Zitat oder eine Caption ein.');
      return;
    }
    setLoading(true);
    setReport(null);
    const payload = mode === 'url' ? { url: url.trim(), platform } : { text: text.trim(), platform };
    try {
      const response = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Die Prüfung ist fehlgeschlagen.');
      setReport(data);
      window.setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 120);
    } catch (submitError) {
      setError(submitError.message || 'Die Prüfung ist fehlgeschlagen. Bitte versuche es erneut.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setReport(null);
    setError('');
    setLoading(false);
    setUrl('');
    setText('');
    setMode('url');
    setPlatform('auto');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyReport = async () => {
    if (!report) return;
    const sources = (report.evidence || []).filter((item) => item.url).map((item) => `${item.title}: ${item.url}`).join('\n');
    const value = `FakeCheck · SIFT-Bericht\n\n${report.summary}\n\n${(report.moves || []).map((move) => `${move.number || ''} ${move.title}: ${move.text || ''}`).join('\n')}\n\n${sources ? `Quellen:\n${sources}\n\n` : ''}${report.disclaimer || ''}`;
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Bericht kopiert.');
    } catch {
      setNotice('Kopieren wird von diesem Browser nicht unterstützt.');
    }
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#pruefen" aria-label="FakeCheck Startseite">
          <span className="brand-mark"><ShieldCheck size={22} strokeWidth={1.8} /></span>
          <span className="brand-name">fakecheck<span className="brand-dot">.</span></span>
          <span className="brand-tag">SIFT</span>
        </a>
        <nav className={`main-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Hauptnavigation">
          <a href="#pruefen" onClick={() => setMobileOpen(false)}>Prüfen</a>
          <a href="#methode" onClick={() => setMobileOpen(false)}>SIFT-Methode</a>
          <a href="#sicherheit" onClick={() => setMobileOpen(false)}>Sicherheit</a>
        </nav>
        <div className="header-actions">
          <span className="mode-indicator"><span className={aiConfigured ? 'status-dot is-active' : 'status-dot'} />{aiConfigured ? 'KI aktiv' : 'SIFT aktiv'}</span>
          <button className="install-button" type="button" onClick={installApp}><Download size={16} /> <span>Installieren</span></button>
          <button className="menu-button" type="button" onClick={() => setMobileOpen((open) => !open)} aria-label={mobileOpen ? 'Menü schließen' : 'Menü öffnen'}>{mobileOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> DEIN RUHIGER MOMENT IM FEED</div>
            <h1>Nicht teilen.<br /><em>Erst prüfen.</em></h1>
            <p>Ein kleiner Helfer für den Social-Media-Urwald. FakeCheck zerlegt Inhalte in vier nachvollziehbare Moves – für mehr Kontext statt Bauchgefühl.</p>
          </div>
          <div className="hero-aside">
            <div className="hero-stat"><strong>04</strong><span>Moves<br />für den Check</span></div>
            <div className="hero-stat"><strong>100<span>%</span></strong><span>transparente<br />Prüfschritte</span></div>
            <div className="hero-stat"><strong>0</strong><span>Konten<br />nötig</span></div>
          </div>
        </section>

        <section className="checker-grid" id="pruefen">
          <div className="checker-card">
            <div className="card-heading">
              <div>
                <span className="card-kicker">NEUE PRÜFUNG</span>
                <h2>Was möchtest du prüfen?</h2>
              </div>
              <span className="step-badge">01 / EINGABE</span>
            </div>

            <div className="input-tabs" role="tablist" aria-label="Art der Eingabe">
              <button className={mode === 'url' ? 'active' : ''} type="button" role="tab" aria-selected={mode === 'url'} onClick={() => { setMode('url'); setError(''); }}><Link2 size={17} /> Link einfügen</button>
              <button className={mode === 'text' ? 'active' : ''} type="button" role="tab" aria-selected={mode === 'text'} onClick={() => { setMode('text'); setError(''); }}><Type size={17} /> Text / Zitat</button>
            </div>

            <div className="platform-picker">
              <span className="field-label">Wo hast du den Inhalt gesehen?</span>
              <div className="platform-options">
                {PLATFORMS.map((item) => (
                  <button className={`platform-chip platform-${item.id} ${platform === item.id ? 'selected' : ''}`} type="button" key={item.id} onClick={() => setPlatform(item.id)} aria-pressed={platform === item.id}>
                    <span className="platform-mark">{item.mark}</span>{item.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              {mode === 'url' ? (
                <label className="field-label input-label" htmlFor="content-url">Öffentlicher Link</label>
              ) : (
                <label className="field-label input-label" htmlFor="content-text">Text, Zitat oder Caption</label>
              )}
              <div className={`input-shell ${mode === 'text' ? 'text-input-shell' : ''}`}>
                {mode === 'url' ? <Link2 size={19} /> : <Quote size={19} />}
                {mode === 'url' ? (
                  <input id="content-url" type="url" inputMode="url" placeholder="https://tiktok.com/@…/video/…" value={url} onChange={(event) => setUrl(event.target.value)} autoComplete="off" />
                ) : (
                  <textarea id="content-text" placeholder="Füge die Behauptung, das Zitat oder die Caption hier ein …" value={text} onChange={(event) => setText(event.target.value)} rows={5} />
                )}
              </div>
              <div className="form-footer">
                <span className="privacy-note"><LockKeyhole size={14} /> Kein Login. Kein Tracking.</span>
                <button className="button button-primary" type="submit" disabled={loading}>
                  {loading ? <><LoaderCircle className="spin" size={17} /> SIFT läuft …</> : <>SIFT-Check starten <ArrowRight size={17} /></>}
                </button>
              </div>
              {error && <div className="form-error" role="alert"><AlertTriangle size={16} /> {error}</div>}
            </form>
            <div className="share-hint"><Share2 size={16} /><span><strong>Direkt aus TikTok, Facebook & Co.</strong> Installiere FakeCheck und wähle es im Teilen-Menü als Ziel.</span></div>
          </div>

          <aside className={`report-panel ${report ? 'has-report' : ''} ${loading ? 'is-loading' : ''}`} ref={reportRef} aria-live="polite">
            {loading ? <LoadingReport /> : report ? <Report report={report} onReset={reset} onCopy={copyReport} /> : <EmptyReport />}
          </aside>
        </section>

        <section className="method-section" id="methode">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> DIE METHODIK</div>
              <h2>Vier Moves statt<br /><em>Bauchgefühl.</em></h2>
            </div>
            <p>Nach Mike Caulfields SIFT-Methode geht es nicht um eine lange Checkliste, sondern um konkrete Aktionen: stoppen, lateral prüfen, bessere Quellen finden und zum Original zurückgehen.</p>
          </div>
          <div className="method-grid">
            {MOVE_INFO.map((move) => {
              const Icon = move.icon;
              return (
                <article className="method-card" key={move.id}>
                  <div className="method-card-top"><span className="method-number">{move.number}</span><span className="method-icon"><Icon size={21} strokeWidth={1.5} /></span></div>
                  <h3>{move.title}</h3>
                  <span className="method-english">{move.english}</span>
                  <p>{move.description}</p>
                </article>
              );
            })}
          </div>
          <div className="method-source">
            <BookOpen size={19} />
            <p><strong>Nach dem Original von Mike Caulfield.</strong> SIFT (The Four Moves), Hapgood, 19. Juni 2019. Die vier Moves bilden die Grundlage dieses Prüfstands.</p>
            <a href="https://hapgood.us/2019/06/19/sift-the-four-moves/" target="_blank" rel="noreferrer">Original lesen <ArrowUpRight size={15} /></a>
            <span className="license-badge">CC BY 4.0</span>
          </div>
        </section>

        <section className="safety-section" id="sicherheit">
          <div className="safety-intro">
            <span className="card-kicker">SICHERHEIT BY DESIGN</span>
            <h2>Prüfen, ohne<br />die Kontrolle abzugeben.</h2>
            <p>FakeCheck zeigt den Prüfstand offen. Du entscheidest, ob und was du teilst.</p>
          </div>
          <div className="safety-cards">
            <article><span><LockKeyhole size={20} /></span><h3>Privat bleiben</h3><p>Kein Login, keine Profile und keine Werbetracker in dieser App.</p></article>
            <article><span><CheckCircle2 size={20} /></span><h3>Belege zeigen</h3><p>Jede Einschätzung macht sichtbar, worauf sie sich stützt – und was offen bleibt.</p></article>
            <article><span><Share2 size={20} /></span><h3>Teilen ohne Umwege</h3><p>Als installierte PWA kann FakeCheck auf unterstützten Systemen direkt im Teilen-Menü erscheinen.</p></article>
          </div>
        </section>

        <section className="install-cta">
          <div><span className="cta-icon"><ShieldCheck size={25} /></span><div><span className="card-kicker">DEIN HELFER FÜR DEN FEED</span><h2>Einfach installieren. Ruhiger prüfen.</h2></div></div>
          <button className="button button-primary" type="button" onClick={installApp}><Download size={17} /> FakeCheck installieren <ArrowRight size={16} /></button>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#pruefen"><span className="brand-mark"><ShieldCheck size={19} /></span><span className="brand-name">fakecheck<span className="brand-dot">.</span></span></a>
        <p>Mit Sorgfalt. Nicht mit Bauchgefühl.</p>
        <a href="https://hapgood.us/2019/06/19/sift-the-four-moves/" target="_blank" rel="noreferrer">Über SIFT <ArrowUpRight size={14} /></a>
      </footer>

      {notice && <div className="toast" role="status"><CheckCircle2 size={17} />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Hinweis schließen"><X size={15} /></button></div>}
    </div>
  );
}
