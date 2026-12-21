import { useEffect, useRef, useState } from 'react';
import { GAMES, addDays, parseShare, puzzleNo, todayIST } from './games.js';
import { addFriend, loadBoard, loadProfile, loadScores, saveScore, signIn, supabase } from './store.js';

// Drop PNGs into public/logos/. Until a file exists, the tile shows the game's initial.
function Logo({ name }) {
  const [missing, setMissing] = useState(false);
  const file = name.toLowerCase().replace(' ', '-');
  return missing
    ? <span className="logo blank" aria-hidden="true">{name[0]}</span>
    : <img className="logo" src={`${import.meta.env.BASE_URL}logos/${file}.png`} alt="" onError={() => setMissing(true)} />;
}

function Scene() {
  return <img className="scene" src={`${import.meta.env.BASE_URL}scene.png`} alt="" />;
}

function PasteForm({ only, scores, onSave }) {
  const [text, setText] = useState('');
  let found, error;
  if (text.trim()) {
    try {
      found = parseShare(text);
      if (only && found.game !== only) error = `That’s a ${found.game.name} result, not ${only.name}.`;
      else if (scores[`${found.game.id}|${found.date}`]) error = `You’ve already saved ${found.game.name} for ${found.date}.`;
    } catch (e) { error = e.message; }
  }
  return (
    <>
      <textarea aria-label="Your share text" rows="6" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your result here" />
      <p className="preview" role="status">
        {error ?? (found && `${found.game.name}, ${found.date}: ${found.label}, ${found.points} points`)}
      </p>
      <button className="primary" disabled={!found || !!error} onClick={() => onSave(found)}>Save result</button>
    </>
  );
}

function Board({ game, me }) {
  const [span, setSpan] = useState('day');
  const [result, setResult] = useState({});
  const today = todayIST();
  const from = span === 'day' ? today : addDays(today, -((new Date(today).getUTCDay() + 6) % 7));
  useEffect(() => {
    let live = true;
    loadBoard(game.id, from, today)
      .then((rows) => live && setResult({ from, rows }))
      .catch((e) => live && setResult({ from, error: e.message }));
    return () => { live = false; };
  }, [game.id, from, today]);

  const players = {};
  for (const r of (result.from === from && result.rows) || []) {
    const p = (players[r.user_id] ??= { id: r.user_id, name: r.profiles.display_name, points: 0, played: 0, label: r.label });
    p.points += r.points;
    p.played += 1;
  }
  const ranked = Object.values(players).sort((a, b) => b.points - a.points);

  return (
    <>
      <div className="tabs">
        {[['day', 'Today'], ['week', 'This week']].map(([id, name]) => (
          <button key={id} aria-pressed={span === id} onClick={() => setSpan(id)}>{name}</button>
        ))}
      </div>
      {result.from !== from ? <p>Loading…</p> : result.error ? <p>{result.error}</p> : !ranked.length ? <p>No results yet.</p> : (
        <ol className="board">
          {ranked.map((p, i) => (
            <li key={p.id}>
              <span>{i + 1}. {p.id === me ? 'You' : p.name}<small>{span === 'day' ? p.label : `${p.played} played`}</small></span>
              <b>{p.points} pts</b>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function Friends({ code, onAdd }) {
  const [entry, setEntry] = useState('');
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/join/${code}`;
  return (
    <div className="menu">
      <p className="hint">{link}</p>
      <button className="primary" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy invite link'}</button>
      <textarea aria-label="Friend’s link or code" rows="1" placeholder="Friend’s link or code" value={entry} onChange={(e) => setEntry(e.target.value)} />
      <button disabled={!entry.trim()} onClick={() => onAdd(entry.trim().split('/').pop())}>Add friend</button>
      <button onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div>
  );
}

// An invite link is remembered so it survives the trip through Google sign-in.
const joined = window.location.pathname.match(/^\/join\/(\w+)/);
if (joined) {
  localStorage.setItem('dd:invite', joined[1]);
  window.history.replaceState(null, '', '/');
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [scores, setScores] = useState({});
  const [invite, setInvite] = useState(() => localStorage.getItem('dd:invite'));
  const [sheet, setSheet] = useState(null); // { game?, view }
  const dialog = useRef(null);
  const today = todayIST();
  const uid = user?.id;

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!uid) return;
    Promise.all([loadProfile(uid), loadScores(uid)])
      .then(([p, s]) => { setProfile(p); setScores(s); })
      .catch((e) => alert(e.message));
  }, [uid]);
  useEffect(() => { if (sheet && !dialog.current?.open) dialog.current?.showModal(); }, [sheet]);

  const save = async (result) => {
    try {
      await saveScore(result);
      setScores(await loadScores(uid));
      setSheet({ game: result.game, view: 'board' });
    } catch (e) { alert(e.message); }
  };
  const clearInvite = () => { localStorage.removeItem('dd:invite'); setInvite(null); };
  const befriend = async (code) => {
    try { alert(`You’re now friends with ${await addFriend(code)}.`); }
    catch (e) { alert(e.message); }
    clearInvite();
  };
  const { game, view } = sheet ?? {};

  const header = (
    <>
      <header>
        <div>
          <h1>Daily<br />Darshan</h1>
          <p className="date">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}</p>
        </div>
        <Scene />
      </header>
      <p className="scribble">games, friends,<br />bragging rights</p>
    </>
  );

  if (!user) {
    return (
      <main>
        {header}
        {user === null && <button className="primary paste-any" onClick={() => signIn().catch((e) => alert(e.message))}>Sign in with Google</button>}
      </main>
    );
  }

  return (
    <main>
      {header}
      {invite && (
        <div className="menu paste-any">
          <p>You have a friend invite.</p>
          <button className="primary" onClick={() => befriend(invite)}>Add friend</button>
          <button onClick={clearInvite}>Not now</button>
        </div>
      )}

      <div className="grid">
        {GAMES.map((g) => {
          const done = scores[`${g.id}|${today}`];
          return (
            <button key={g.id} className={done ? 'tile done' : 'tile'} onClick={() => setSheet({ game: g, view: 'menu' })}>
              <Logo name={g.name} />
              <span className="name">{g.name}</span>
              <span className="status">{done ? done.label : g.anchorNo ? `#${puzzleNo(g, today)}` : 'Today’s clue'}</span>
            </button>
          );
        })}
      </div>

      <button className="primary paste-any" onClick={() => setSheet({ view: 'paste' })}>Paste a result</button>
      <button className="paste-any" disabled={!profile} onClick={() => setSheet({ view: 'friends' })}>Friends</button>

      <dialog ref={dialog} onClose={() => setSheet(null)} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        {sheet && (
          <div className="sheet">
            <div className="sheet-head">
              <h2>{game?.name ?? (view === 'friends' ? 'Friends' : 'Paste a result')}</h2>
              <button aria-label="Close" onClick={() => dialog.current.close()}>✕</button>
            </div>
            {view === 'menu' && (
              <div className="menu">
                <a className="primary" href={game.url} target="_blank" rel="noreferrer">Play game</a>
                <button onClick={() => setSheet({ game, view: 'paste' })}>Paste score</button>
                <button onClick={() => setSheet({ game, view: 'board' })}>View leaderboard</button>
              </div>
            )}
            {view === 'paste' && <PasteForm only={game} scores={scores} onSave={save} />}
            {view === 'board' && <Board game={game} me={uid} />}
            {view === 'friends' && <Friends code={profile.invite_code} onAdd={befriend} />}
          </div>
        )}
      </dialog>
    </main>
  );
}
