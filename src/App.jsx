import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Headphones, LoaderCircle, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { gsap } from 'gsap';
import LocomotiveScroll from 'locomotive-scroll';
import 'locomotive-scroll/dist/locomotive-scroll.css';
import { closeAudio, setVolume, startNoise, stopNoise } from './audio.js';
import { extractVideoId, formatTime } from './utils.js';

const SESSION_KEY = 'arc-local-session';
const FOCUS_SECONDS = 60 * 60;
const BREAK_SECONDS = 5 * 60;
const emptyTimer = () => ({ phase: 'focus', status: 'idle', session: 1, remaining: FOCUS_SECONDS, endsAt: null });

function readSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}'); } catch { return {}; }
}

function useEntrance(ref, deps = []) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => gsap.fromTo(ref.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }));
    return () => ctx.revert();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function Header({ simple = false }) {
  return <header className="topbar"><Link className="brand" to="/"><span className="brand-mark">A</span> ARC<span className="brand-light">STUDY</span></Link><div className="top-meta">{!simple && <><span className="edition">A QUIET STUDY SPACE</span><span className="online"><i /> READY WHEN YOU ARE</span></>}</div></header>;
}

function Home() {
  const hero = useRef(null); const root = useRef(null); useEntrance(hero, []);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const scroll = new LocomotiveScroll({ lenisOptions: { lerp: 0.085, smoothWheel: true, respectReducedMotion: true } });
    return () => scroll.destroy();
  }, []);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.hero h1', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.05, delay: .16, ease: 'power4.out' });
      gsap.fromTo('.hero-copy, .hero-actions', { y: 15, opacity: 0 }, { y: 0, opacity: 1, duration: .65, stagger: .12, delay: .35, ease: 'power2.out' });
    }, root.current);
    const section = root.current?.querySelector('.ritual-section');
    const reveal = section && new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(section.querySelectorAll('.ritual-step'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .65, stagger: .12, ease: 'power2.out' });
      reveal.disconnect();
    }, { threshold: .18 });
    if (section) reveal.observe(section);
    return () => { ctx.revert(); reveal?.disconnect(); };
  }, []);
  return <main className="home-shell" ref={root}><Header /><section className="hero" ref={hero}>
    <div className="hero-kicker"><span className="kicker-line" /> YOUR PERSONAL STUDY ENVIRONMENT</div>
    <h1>Find your<br /><em>focus.</em></h1>
    <p className="hero-copy">A quiet space to study, listen, and get things done.<br />Just you, your video, and a little breathing room.</p>
    <div className="hero-actions"><Link className="button button-primary" to="/create">START STUDYING <ArrowUpRight size={15} /></Link></div>
    <div className="signal-rule" data-scroll data-scroll-speed="-0.3"><span /><i /></div>
  </section><section className="ritual-section"><div className="ritual-heading"><span className="kicker-line" /> A SIMPLE STUDY RITUAL</div><div className="ritual-steps"><article className="ritual-step"><span>01 / VIDEO</span><h2>Bring what<br /><em>you’re learning.</em></h2><p>Paste a YouTube link and keep the lecture close while you work.</p></article><article className="ritual-step"><span>02 / SOUND</span><h2>Find your<br /><em>sound.</em></h2><p>Choose a soft noise floor, set your volume, and let the world fall back.</p></article><article className="ritual-step"><span>03 / FOCUS</span><h2>Stay with<br /><em>it.</em></h2><p>Follow a steady focus and break rhythm, right in your browser.</p></article></div><div className="ritual-signal" data-scroll data-scroll-speed="0.2"><span /><i /><b>LESS NOISE. MORE MOMENT.</b></div></section><footer className="home-footer"><div><b>60</b><span>MIN FOCUS</span></div><div><b>05</b><span>MIN BREAK</span></div><div><b>05</b><span>AMBIENT SOUNDS</span></div><span className="copyright">ARC MARUMO — MMXXVI</span></footer></main>;
}

function SessionSetup() {
  const navigate = useNavigate(); const form = useRef(null); useEntrance(form, []);
  const [name, setName] = useState(''); const [url, setUrl] = useState(''); const [error, setError] = useState('');
  function submit(e) {
    e.preventDefault(); setError('');
    const videoId = url.trim() ? extractVideoId(url) : null;
    if (url.trim() && !videoId) { setError('That link doesn’t look like a supported YouTube URL.'); return; }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: name.trim() || 'Personal Study', videoId }));
    navigate('/study');
  }
  return <main className="entry-shell"><Header simple /><Link to="/" className="back-link"><ArrowLeft size={14} /> BACK TO HOME</Link><section className="entry-card" ref={form}>
    <div className="entry-label"><span>SESSION SETUP</span><span>01 — 01</span></div><h1>Make a little<br />space.</h1><p>Choose a name and add a YouTube lecture if you like.</p>
    <form onSubmit={submit}>
      <label>SESSION NAME <input autoFocus value={name} onChange={e => setName(e.target.value)} maxLength={48} placeholder="e.g. Late night linear algebra" /></label>
      <label>YOUTUBE VIDEO <div className="input-wrap"><span className="link-glyph">▶</span><input value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste a YouTube link (optional)" /></div><small>youtube.com · youtu.be · shorts</small></label>
      {error && <div className="form-error">{error}</div>}
      <button className="button button-primary form-submit">ENTER STUDY SPACE <ArrowUpRight size={15} /></button>
    </form><div className="entry-note">YOUR SESSION STAYS IN THIS BROWSER</div>
  </section><div className="corner-mark">ARC / 01</div></main>;
}

function YouTubePlayer({ videoId, onChange }) {
  const mount = useRef(null); const player = useRef(null); const [replaceOpen, setReplaceOpen] = useState(false); const [newUrl, setNewUrl] = useState(''); const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    function build() {
      if (cancelled || !mount.current || !videoId || !window.YT?.Player) return;
      mount.current.innerHTML = '<div id="yt-player"></div>';
      player.current = new window.YT.Player('yt-player', { videoId, playerVars: { playsinline: 1, rel: 0, modestbranding: 1 }, events: { onError: () => setError('This video is unavailable or embedding is disabled.') } });
    }
    if (!window.YT?.Player) {
      const prior = document.querySelector('script[data-youtube-api]');
      if (!prior) { const tag = document.createElement('script'); tag.src = 'https://www.youtube.com/iframe_api'; tag.dataset.youtubeApi = 'true'; document.head.appendChild(tag); }
      const old = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { old?.(); build(); };
      const poll = setInterval(() => { if (window.YT?.Player) { clearInterval(poll); build(); } }, 200);
      return () => { cancelled = true; clearInterval(poll); player.current?.destroy?.(); };
    }
    build(); return () => { cancelled = true; player.current?.destroy?.(); };
  }, [videoId]);
  function replace(e) {
    e.preventDefault(); const id = extractVideoId(newUrl);
    if (!id) return setError('Enter a valid YouTube video URL.');
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...readSession(), videoId: id }));
    setError(''); setReplaceOpen(false); onChange(id);
  }
  return <div className="player-wrap"><div className="player-heading"><span><i /> STUDY VIDEO</span><button onClick={() => setReplaceOpen(v => !v)} className="tiny-action">CHANGE VIDEO <span>⌄</span></button></div>
    <div className="player-frame">{videoId ? <><div ref={mount} className="youtube-mount" />{error && <div className="player-error"><span>{error}</span><button onClick={() => setError('')}>DISMISS</button></div>}</> : <div className="empty-video"><div className="play-ghost"><Play size={20} fill="currentColor" /></div><span>NO VIDEO SELECTED</span><small>Paste a YouTube link to add a lecture to your session.</small><button className="button button-outline" onClick={() => setReplaceOpen(true)}>ADD A VIDEO <ArrowUpRight size={14} /></button></div>}</div>
    {replaceOpen && <form className="replace-video" onSubmit={replace}><input autoFocus value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="Paste YouTube URL" /><button type="submit">LOAD</button><button type="button" className="icon-action" onClick={() => setReplaceOpen(false)}><X size={14} /></button></form>}
  </div>;
}

const sounds = [{ id: 'white', name: 'WHITE NOISE', short: 'W' }, { id: 'brown', name: 'BROWN NOISE', short: 'B' }, { id: 'space', name: 'SPACE NOISE', short: 'S' }, { id: 'interstellar', name: 'INTERSTELLAR', short: 'I' }, { id: 'focus', name: 'FOCUS NOISE', short: 'F' }];
function NoiseControls() {
  const [active, setActive] = useState(null); const [volume, setVol] = useState(.55); const [muted, setMuted] = useState(false); const [error, setError] = useState(''); const optionsRef = useRef(null);
  useEffect(() => { if (!active || !optionsRef.current) return; const selected = optionsRef.current.querySelector('.sound-choice.active'); if (!selected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; gsap.fromTo(selected, { scale: .94, y: 3 }, { scale: 1, y: 0, duration: .28, ease: 'back.out(2)' }); }, [active]);
  async function toggle(id) {
    setError(''); if (active === id) { stopNoise(); setActive(null); return; }
    try { await startNoise(id, muted ? 0 : volume); setActive(id); } catch (e) { setError(e.message || 'Audio could not be started.'); }
  }
  function changeVolume(value) { const v = Number(value); setVol(v); setVolume(muted ? 0 : v); }
  function toggleMute() { const next = !muted; setMuted(next); setVolume(next ? 0 : volume); }
  return <div className="noise-panel"><div className="panel-heading"><span><Headphones size={14} /> AMBIENT SOUND</span><span className="audio-ready">{active ? active.toUpperCase() : 'OFF'}</span></div><div className="sound-options" ref={optionsRef}>{sounds.map(s => <button key={s.id} title={`${s.name}${s.id === 'interstellar' ? ' · layered orbital tones' : s.id === 'focus' ? ' · soft filtered focus texture' : ''}`} className={`sound-choice ${active === s.id ? 'active' : ''}`} onClick={() => toggle(s.id)}><span className="sound-glyph">{s.short}</span><span>{s.name}</span>{active === s.id && <i />}</button>)}</div><div className="volume-row"><button className="icon-action" aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button><input aria-label="Ambient volume" type="range" min="0" max="1" step=".01" value={muted ? 0 : volume} onChange={e => changeVolume(e.target.value)} /><span>{Math.round((muted ? 0 : volume) * 100)}%</span></div>{error && <div className="audio-error">{error}</div>}</div>;
}

function advanceTimer(timer, now = Date.now()) {
  if (timer.status !== 'running' || !timer.endsAt || timer.endsAt > now) return timer;
  const next = { ...timer };
  while (next.endsAt <= now) {
    next.phase = next.phase === 'focus' ? 'break' : 'focus';
    if (next.phase === 'focus') next.session += 1;
    next.remaining = next.phase === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;
    next.endsAt += next.remaining * 1000;
  }
  return next;
}

function TimerNotch({ timer, onChange }) {
  const [now, setNow] = useState(Date.now()); const phaseWas = useRef(timer.phase); const notchRef = useRef(null);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, []);
  useEffect(() => { if (phaseWas.current !== timer.phase) { phaseWas.current = timer.phase; if (navigator.vibrate) navigator.vibrate(100); if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(notchRef.current, { y: -4, opacity: .72 }, { y: 0, opacity: 1, duration: .5, ease: 'power2.out' }); } }, [timer.phase]);
  const remaining = timer.status === 'running' && timer.endsAt ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.remaining;
  function toggle() {
    if (timer.status === 'running') onChange({ ...timer, remaining, endsAt: null, status: 'paused' });
    else onChange({ ...timer, status: 'running', endsAt: Date.now() + timer.remaining * 1000 });
  }
  function reset() { onChange(emptyTimer()); }
  return <section ref={notchRef} className={`timer-notch ${timer.phase} ${timer.status === 'running' ? 'running' : ''}`}><div className="timer-topline"><span><i /> {timer.phase === 'focus' ? 'FOCUS SESSION' : 'REST INTERVAL'}</span><span>SESSION {String(timer.session).padStart(2, '0')} / {timer.phase.toUpperCase()}</span></div><div className="timer-main"><time>{formatTime(remaining)}</time><div className="timer-actions"><button title={timer.status === 'running' ? 'Pause session' : 'Start or resume session'} onClick={toggle}>{timer.status === 'running' ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</button><button title="Reset session" onClick={reset}><RotateCcw size={14} /></button></div></div><div className="timer-foot"><span>{timer.status === 'running' ? 'STAY WITH THE MOMENT' : timer.status === 'paused' ? 'SESSION PAUSED' : 'READY WHEN YOU ARE'}</span><span>{timer.status === 'running' ? '● LIVE' : '○ STANDBY'}</span></div></section>;
}

function StudyRoom() {
  const [session, setSession] = useState(readSession); const [videoId, setVideoId] = useState(() => readSession().videoId || null); const [timer, setTimer] = useState(emptyTimer); const [confirmExit, setConfirmExit] = useState(false); const root = useRef(null);
  useEntrance(root, []);
  useEffect(() => { if (timer.status !== 'running') return undefined; const id = setInterval(() => setTimer(current => advanceTimer(current)), 500); return () => clearInterval(id); }, [timer.status]);
  useEffect(() => () => closeAudio(), []);
  function changeVideo(id) { setVideoId(id); setSession(current => ({ ...current, videoId: id })); }
  function exit() { closeAudio(); sessionStorage.removeItem(SESSION_KEY); location.assign('/'); }
  return <main className="study-screen" ref={root}><div className="study-grain" /><header className="study-header"><Link className="brand" to="/"><span className="brand-mark">A</span> ARC<span className="brand-light">STUDY</span></Link><div className="room-title"><span>PERSONAL SESSION</span><b>{session.name || 'Personal Study'}</b></div><button className="exit-button" onClick={() => setConfirmExit(true)}><span>EXIT SESSION</span><X size={15} /></button></header>
    <div className="timer-position"><TimerNotch timer={timer} onChange={setTimer} /></div>
    <section className="study-content"><div className="room-overline"><span>YOUR STUDY SPACE</span><span className="secure-dot"><i /> LOCAL SESSION</span></div><YouTubePlayer key={videoId || 'empty'} videoId={videoId} onChange={changeVideo} />
      <div className="study-bottom"><NoiseControls /><div className="local-session-note"><span className="session-orbit">A</span><span>YOUR FOCUS<br />STAYS IN THIS BROWSER</span></div></div>
    </section><div className="study-footer"><span>ARC MARUMO — STUDY WITH INTENTION</span><span>YOUR OWN PACE <span className="red-dot">●</span></span></div>
    {confirmExit && <div className="confirm-backdrop" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><div className="confirm-tag">EXITING YOUR SESSION</div><button className="confirm-close" aria-label="Close confirmation" onClick={() => setConfirmExit(false)}><X size={15} /></button><h2 id="confirm-title">Ready to leave?</h2><p>Your timer and ambient sound will stop when you exit.</p><div className="confirm-actions"><button className="button button-quiet" onClick={() => setConfirmExit(false)}>KEEP STUDYING</button><button className="button button-primary" onClick={exit}>EXIT SESSION <ArrowUpRight size={14} /></button></div></section></div>}
  </main>;
}

export default function App() {
  return <Routes><Route path="/" element={<Home />} /><Route path="/create" element={<SessionSetup />} /><Route path="/study" element={<StudyRoom />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
