// One entry per game: how to recognise a paste, read it, and turn it into points (higher is better).
const ANCHOR = '2026-12-21'; // the day the puzzle numbers below were live
const DAY = 86400000;
const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];

export const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
const num = (s) => Number(s.replace(/,/g, ''));
const fail = (msg) => { throw new Error(msg); };
const need = (match, msg) => match || fail(msg);

export const puzzleNo = (game, date) =>
  game.anchorNo && game.anchorNo + (Date.parse(date) - Date.parse(ANCHOR)) / DAY;

// Puzzle number in the text decides the day; without one, assume today.
function dateFromNo(text, anchorNo, today) {
  const m = text.match(/(?:#|expedition\s*|wordle\s+)(\d[\d,]*)/i);
  return m ? addDays(ANCHOR, num(m[1]) - anchorNo) : today;
}

export const GAMES = [
  {
    id: 'wordle', name: 'Wordle', anchorNo: 2011, match: /^wordle\b/im,
    url: 'https://www.nytimes.com/games/wordle/index.html',
    read(text) {
      const m = need(text.match(/wordle\s+[\d,]+\s+([1-6X])\/6/i), 'Couldn’t find a line like “Wordle 2,011 5/6”.');
      const g = m[1].toUpperCase();
      return { points: g === 'X' ? 0 : 7 - Number(g), label: `${g}/6` };
    },
  },
  {
    id: 'connections', name: 'Connections', anchorNo: 1289, match: /^connections\b/im,
    url: 'https://www.nytimes.com/games/connections',
    read(text) {
      const rows = text.split('\n').map((l) => [...l.trim()]).filter((r) => r.length === 4 && r.every((c) => '🟨🟩🟦🟪'.includes(c)));
      const solved = rows.filter((r) => new Set(r).size === 1).length;
      const mistakes = rows.length - solved;
      if (solved < 4 && mistakes < 4) fail('The grid looks incomplete. Copy the whole result.');
      return solved === 4
        ? { points: 5 - mistakes, label: mistakes ? `${mistakes} mistake${mistakes > 1 ? 's' : ''}` : 'Perfect' }
        : { points: 0, label: 'Missed' };
    },
  },
  {
    id: 'minutecryptic', name: 'Minute Cryptic', match: /^minute\s*cryptic/im,
    url: 'https://www.minutecryptic.com/',
    date(text) {
      const m = need(text.match(/(\d{1,2})\s+([a-z]+),?\s+(\d{4})/i), 'Couldn’t find the date in this paste.');
      const month = MONTHS.indexOf(m[2].toLowerCase()) + 1;
      if (!month) fail('Couldn’t read the date in this paste.');
      return `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    },
    read(text) {
      const m = need(text.match(/^[^\p{L}\p{N}"“]*(\d+)\s+hints?\b/imu), 'Couldn’t find how many hints you used.');
      const hints = Number(m[1]);
      return { points: Math.max(0, 10 - hints), label: `${hints} hint${hints === 1 ? '' : 's'}` };
    },
  },
  {
    id: 'krillion', name: 'Krillion', anchorNo: 158, match: /^krillion\b/im,
    url: 'https://www.krillion.io/',
    read(text) {
      const m = need(text.match(/^\s*(\d[\d,]*)\s*$/m), 'Couldn’t find your score.');
      return { points: num(m[1]), label: m[1] };
    },
  },
  {
    id: 'chainle', name: 'Chainle', anchorNo: 123, match: /^chainle\b/im,
    url: 'https://chainle.io/',
    read(text) {
      const m = need(text.match(/^chainle\s*#\d+\s*·\s*(\d[\d,]*)/im), 'Couldn’t find your Chainle score.');
      return { points: num(m[1]), label: `${m[1]}/5000` };
    },
  },
  {
    id: 'farflung', name: 'Farflung', anchorNo: 78, match: /^farflung\b/im,
    url: 'https://farflung.game/',
    read(text) {
      const m = need(text.match(/(\d+)\s*(?:km)?\s*\/\s*500/i) || text.match(/(\d+)\s*km/i), 'Couldn’t find a distance out of 500 km.');
      return { points: Number(m[1]), label: `${m[1]} km` };
    },
  },
];

// Returns { game, date, points, label, raw } or throws a message fit to show the player.
export function parseShare(raw, today = todayIST()) {
  const text = raw.replace(/\uFE0F/g, '').trim();
  const game = need(GAMES.find((g) => g.match.test(text)), 'No game recognised. Paste the full share text.');
  const result = game.read(text);
  const date = game.date ? game.date(text) : dateFromNo(text, game.anchorNo, today);
  if (date > today) fail('That puzzle is dated in the future.');
  return { game, date, raw, ...result };
}
