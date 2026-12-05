import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Check, ChevronDown, Copy, Headphones, Link2, LoaderCircle, Pause, Play, RotateCcw, Signal, Volume2, VolumeX, X } from 'lucide-react';
import { gsap } from 'gsap';
import LocomotiveScroll from 'locomotive-scroll';
import 'locomotive-scroll/dist/locomotive-scroll.css';
import { closeAudio, setVolume, startNoise, stopNoise } from './audio.js';
import { getClientId, getRoomState, request, setActiveRoomId } from './api.js';
import { extractVideoId, formatTime } from './utils.js';

const STORAGE_NAME = 'arc-display-name';
const getName = () => localStorage.getItem(STORAGE_NAME) || '';

function useEntrance(ref, deps = []) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => gsap.fromTo(ref.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }));
    return () => ctx.revert();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function Header({ simple = false }) {
  return <header className="topbar"><Link className="brand" to="/"><span className="brand-mark">A</span> ARC<span className="brand-light">STUDY</span></Link><div className="top-meta">{!simple && <><span className="edition">QUIETLY, TOGETHER</span><span className="online"><i /> ALL SYSTEMS NORMAL</span></>}</div></header>;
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
    <p className="hero-copy">A quiet space to study, listen, and get things done.<br />Together or alone.</p>
    <div className="hero-actions"><Link className="button button-primary" to="/create">CREATE A ROOM <ArrowUpRight size={15} /></Link><Link className="button button-quiet" to="/join">JOIN A ROOM <ArrowDownLeft size={15} /></Link></div>
    <div className="signal-rule" data-scroll data-scroll-speed="-0.3"><span /><i /></div>
  </section><section className="ritual-section"><div className="ritual-heading"><span className="kicker-line" /> THE ROOM IS THE RITUAL</div><div className="ritual-steps"><article className="ritual-step"><span>01 / ARRIVE</span><h2>Make a little<br /><em>space.</em></h2><p>One room. One link. Bring the lecture you came to learn.</p></article><article className="ritual-step"><span>02 / SETTLE</span><h2>Find your<br /><em>sound.</em></h2><p>Choose a soft noise floor, set your volume, and let the world fall back.</p></article><article className="ritual-step"><span>03 / BEGIN</span><h2>Stay with<br /><em>it.</em></h2><p>One shared focus session at a time. Breaks arrive when they should.</p></article></div><div className="ritual-signal" data-scroll data-scroll-speed="0.2"><span /><i /><b>TIME MOVES BETTER TOGETHER</b></div></section><footer className="home-footer"><div><b>60</b><span>MIN FOCUS</span></div><div><b>05</b><span>MIN BREAK</span></div><div><b>∞</b><span>REAL-TIME STUDY ROOMS</span></div><span className="copyright">ARC MARUMO — MMXXVI</span></footer></main>;
}

function RoomEntry({ joining }) {
  const navigate = useNavigate(); const form = useRef(null); useEntrance(form, []);
  const [name, setName] = useState(''); const [displayName, setDisplayName] = useState(getName()); const [url, setUrl] = useState(''); const [roomId, setRoomId] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  useEffect(() => { if (joining) { const id = new URLSearchParams(location.search).get('room'); if (id) setRoomId(id); } }, [joining]);
  async function submit(e) {
    e.preventDefault(); setError(''); const cleanName = displayName.trim() || 'STUDENT'; localStorage.setItem(STORAGE_NAME, cleanName); setLoading(true);
    try {
      if (joining) {
        const result = await request('join-room', { roomId, displayName: cleanName });
        if (!result.ok) { setError(result.error); setLoading(false); return; }
        setActiveRoomId(result.room.id);
        navigate(`/room/${result.room.id}`);
      } else {
        const videoId = url.trim() ? extractVideoId(url) : null;
        if (url.trim() && !videoId) { setError('That link doesn’t look like a supported YouTube URL.'); setLoading(false); return; }
        const result = await request('create-room', { name, videoId, displayName: cleanName });
        if (!result.ok) { setError(result.error); setLoading(false); return; }
        setActiveRoomId(result.room.id);
        navigate(`/room/${result.room.id}`);
      }
    } catch { setError('Unable to reach the room server. Please try again.'); setLoading(false); }
  }
  return <main className="entry-shell"><Header simple /><Link to="/" className="back-link"><ArrowLeft size={14} /> BACK TO HOME</Link><section className="entry-card" ref={form}>
    <div className="entry-label"><span>ROOM SETUP</span><span>01 — 02</span></div><h1>{joining ? 'Join the room.' : 'Make a little<br />space.'}</h1><p>{joining ? 'Enter a room code or use a shared room link.' : 'Set the scene. Your room will be ready in a moment.'}</p>
    <form onSubmit={submit}>
      {!joining && <label>ROOM NAME <input autoFocus value={name} onChange={e => setName(e.target.value)} maxLength={48} placeholder="e.g. Late night linear algebra" /></label>}
      {!joining && <label>YOUTUBE VIDEO <div className="input-wrap"><Link2 size={15} /><input value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste a YouTube link (optional)" /></div><small>youtube.com · youtu.be · shorts</small></label>}
      {joining && <label>ROOM CODE <input autoFocus value={roomId} onChange={e => setRoomId(e.target.value.toUpperCase())} maxLength={8} placeholder="e.g. A7K2PX" required /></label>}
      <label>YOUR NAME <input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={20} placeholder="How should we call you?" required={!displayName.trim()} /></label>
      {error && <div className="form-error">{error}</div>}
      <button className="button button-primary form-submit" disabled={loading || (joining && !roomId.trim())}>{loading ? <><LoaderCircle className="spin" size={15} /> CONNECTING…</> : <>{joining ? 'JOIN STUDY ROOM' : 'CREATE STUDY ROOM'} <ArrowUpRight size={15} /></>}</button>
    </form><div className="entry-note"><Signal size={13} /> TEMPORARY ROOMS · NO ACCOUNT REQUIRED</div>
  </section><div className="corner-mark">ARC / 01</div></main>;
}

function YouTubePlayer({ videoId, host, onChange }) {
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
  function replace(e) { e.preventDefault(); const id = extractVideoId(newUrl); if (!id) return setError('Enter a valid YouTube video URL.'); setError(''); setReplaceOpen(false); onChange(id); }
  return <div className="player-wrap"><div className="player-heading"><span><i /> ROOM VIDEO</span>{host && <button onClick={() => setReplaceOpen(v => !v)} className="tiny-action">CHANGE VIDEO <ChevronDown size={13} /></button>}</div>
    <div className="player-frame">{videoId ? <><div ref={mount} className="youtube-mount" />{error && <div className="player-error"><span>{error}</span><button onClick={() => setError('')}>DISMISS</button></div>}</> : <div className="empty-video"><div className="play-ghost"><Play size={20} fill="currentColor" /></div><span>NO VIDEO SELECTED</span><small>{host ? 'Change video to add a YouTube lecture.' : 'The host can add a YouTube video.'}</small>{host && <button className="button button-outline" onClick={() => setReplaceOpen(true)}>ADD A VIDEO <ArrowUpRight size={14} /></button>}</div>}</div>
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
  return <div className="noise-panel"><div className="panel-heading"><span><Headphones size={14} /> AMBIENT</span><span className="audio-ready">{active ? active.toUpperCase() : 'OFF'}</span></div><div className="sound-options" ref={optionsRef}>{sounds.map(s => <button key={s.id} title={`${s.name}${s.id === 'interstellar' ? ' · layered orbital tones' : s.id === 'focus' ? ' · soft filtered focus texture' : ''}`} className={`sound-choice ${active === s.id ? 'active' : ''}`} onClick={() => toggle(s.id)}><span className="sound-glyph">{s.short}</span><span>{s.name}</span>{active === s.id && <i />}</button>)}</div><div className="volume-row"><button className="icon-action" aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button><input aria-label="Ambient volume" type="range" min="0" max="1" step=".01" value={muted ? 0 : volume} onChange={e => changeVolume(e.target.value)} /><span>{Math.round((muted ? 0 : volume) * 100)}%</span></div>{error && <div className="audio-error">{error}</div>}</div>;
}

function TimerNotch({ timer, host, onUpdate }) {
  const [now, setNow] = useState(Date.now()); const phaseWas = useRef(timer.phase); const notchRef = useRef(null);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, []);
  useEffect(() => { if (phaseWas.current !== timer.phase) { phaseWas.current = timer.phase; if (navigator.vibrate) navigator.vibrate(100); if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(notchRef.current, { y: -4, opacity: .72 }, { y: 0, opacity: 1, duration: .5, ease: 'power2.out' }); } }, [timer.phase]);
  const remaining = timer.status === 'running' && timer.endsAt ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.remaining;
  const event = timer.status === 'running' ? 'timer-pause' : timer.status === 'idle' ? 'timer-start' : 'timer-resume';
  const runAction = async (action) => { const result = await request(action); if (result.ok) onUpdate(result.room); };
  return <section ref={notchRef} className={`timer-notch ${timer.phase} ${timer.status === 'running' ? 'running' : ''}`}><div className="timer-topline"><span><i /> {timer.phase === 'focus' ? 'FOCUS SESSION' : 'REST INTERVAL'}</span><span>SESSION {String(timer.session).padStart(2, '0')} / {timer.phase.toUpperCase()}</span></div><div className="timer-main"><time>{formatTime(remaining)}</time><div className="timer-actions">{host && <><button title={timer.status === 'running' ? 'Pause session' : 'Start or resume session'} onClick={() => runAction(event)}>{timer.status === 'running' ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</button><button title="Reset session" onClick={() => runAction('timer-reset')}><RotateCcw size={14} /></button></>}</div></div><div className="timer-foot"><span>{timer.status === 'running' ? 'STAY WITH THE MOMENT' : timer.status === 'paused' ? 'SESSION PAUSED' : 'READY WHEN YOU ARE'}</span><span>{timer.status === 'running' ? '● LIVE' : '○ STANDBY'}</span></div></section>;
}

function Participants({ participants, currentId }) {
  return <div className="participants"><div className="panel-heading"><span>IN THE ROOM</span><span className="participant-count">{String(participants.length).padStart(2, '0')} STUDYING</span></div><div className="avatar-row">{participants.slice(0, 6).map((p, i) => <span title={`${p.name}${p.id === currentId ? ' · you' : ''}`} key={p.id} className={`avatar avatar-${i % 4}`}>{(p.name || '?').slice(0, 1).toUpperCase()}</span>)}<span className="participant-names">{participants.map(p => p.id === currentId ? 'YOU' : p.name.toUpperCase()).join(' · ')}</span></div></div>;
}

function StudyRoom() {
  const { id } = useParams(); const navigate = useNavigate(); const [room, setRoom] = useState(null); const [me, setMe] = useState(null); const [error, setError] = useState(''); const [copied, setCopied] = useState(false); const [loading, setLoading] = useState(true); const [confirmExit, setConfirmExit] = useState(false); const root = useRef(null);
  useEntrance(root, [!!room]);
  useEffect(() => {
    let mounted = true;
    let timerId;
    let busy = false;
    setActiveRoomId(id);
    async function sync(join = false) {
      if (busy) return false;
      busy = true;
      if (!getName()) { localStorage.setItem(STORAGE_NAME, 'STUDENT'); }
      const result = join
        ? await request('join-room', { roomId: id, displayName: getName() || 'STUDENT' })
        : await getRoomState(id);
      busy = false;
      if (!mounted) return false;
      if (!result.ok) {
        setLoading(false);
        if (result.status === 401 && !join) return sync(true);
        if (join || result.status === 404) setError(result.error);
        return false;
      }
      setRoom(result.room);
      const participant = result.participant || result.room.participants.find(p => p.id === getClientId());
      if (participant) setMe(participant);
      setLoading(false); return true;
    }
    sync(true).then(ok => { if (ok && mounted) timerId = setInterval(() => sync(false), 5000); });
    return () => { mounted = false; clearInterval(timerId); request('leave-room', { roomId: id }); closeAudio(); setActiveRoomId(null); };
  }, [id]);
  const host = !!me?.host; const doExit = useCallback(async () => { await request('leave-room', { roomId: id }); closeAudio(); navigate('/'); }, [navigate, id]);
  async function copyLink() { try { await navigator.clipboard.writeText(`${location.origin}/join?room=${room.id}`); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setError('Could not copy automatically. Copy this URL from your address bar.'); } }
  function changeVideo(videoId) { request('video-updated', { videoId }).then(r => { if (r.ok) setRoom(r.room); else setError(r.error); }); }
  if (loading) return <main className="loading-screen"><div className="brand-mark">A</div><div className="loading-label">ENTERING ROOM…</div></main>;
  if (error && !room) return <main className="error-screen"><Header simple /><div className="error-box"><div className="error-symbol">×</div><h1>Can’t enter this room.</h1><p>{error}</p><Link className="button button-primary" to="/join">TRY ANOTHER ROOM <ArrowUpRight size={14} /></Link></div></main>;
  if (!room) return null;
  return <main className="study-screen" ref={root}><div className="study-grain" /><header className="study-header"><Link className="brand" to="/"><span className="brand-mark">A</span> ARC<span className="brand-light">STUDY</span></Link><div className="room-title"><span>ROOM</span><b>{room.name}</b><code>{room.id}</code></div><button className="exit-button" onClick={() => host ? setConfirmExit(true) : doExit()}><span>LEAVE ROOM</span><X size={15} /></button></header>
    <div className="timer-position"><TimerNotch timer={room.timer} host={host} onUpdate={setRoom} /></div>
    <section className="study-content"><div className="room-overline"><span>STUDY SPACE / {room.id}</span><span className="secure-dot"><i /> PRIVATE SESSION</span></div><YouTubePlayer key={room.videoId || 'empty'} videoId={room.videoId} host={host} onChange={changeVideo} />
      <div className="study-bottom"><NoiseControls /><Participants participants={room.participants} currentId={getClientId()} /><div className="room-actions"><button className="copy-button" onClick={copyLink}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'LINK COPIED' : 'COPY ROOM LINK'}</button><span>{host ? 'YOU ARE HOST' : 'SHARED SESSION'}</span></div></div>
    </section><div className="study-footer"><span>ARC MARUMO — STUDY WITH INTENTION</span><span>GOOD WORK, IN GOOD COMPANY <span className="red-dot">●</span></span></div>{error && room && <div className="toast-error" onClick={() => setError('')}>{error} <X size={13} /></div>}
    {confirmExit && <div className="confirm-backdrop" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><div className="confirm-tag">LEAVING THE ROOM</div><button className="confirm-close" aria-label="Close confirmation" onClick={() => setConfirmExit(false)}><X size={15} /></button><h2 id="confirm-title">Take a moment?</h2><p>{room.participants.length > 1 ? 'Your host role will pass to another person in the room.' : 'This room and its session will close when you leave.'}</p><div className="confirm-actions"><button className="button button-quiet" onClick={() => setConfirmExit(false)}>STAY HERE</button><button className="button button-primary" onClick={doExit}>LEAVE ROOM <ArrowUpRight size={14} /></button></div></section></div>}
  </main>;
}

export default function App() {
  return <Routes><Route path="/" element={<Home />} /><Route path="/create" element={<RoomEntry joining={false} />} /><Route path="/join" element={<RoomEntry joining />} /><Route path="/room/:id" element={<StudyRoom />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
