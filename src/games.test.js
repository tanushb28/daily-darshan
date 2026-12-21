import test from 'node:test';
import assert from 'node:assert/strict';
import { parseShare } from './games.js';

// Real share texts from 21 December 2026
const samples = {
  wordle: ['Wordle 2,011 5/6\n\n🟨⬛⬛⬛⬛\n🟨⬛🟩⬛⬛\n⬛🟩🟩⬛⬛\n⬛🟩🟩🟩🟩\n🟩🟩🟩🟩🟩', 2],
  chainle: ['Chainle #123 · 3,262 🔗\nBeat 55% of players\n🟥🟨🟨🟧🟩\nhttps://chainle.io', 3262],
  krillion: ['Krillion #158 🦐\n440\n\n🏮🏮🐟🦑🦑🦑🦑', 440],
  farflung: ['Farflung #78 · 210/500 km\nRare · Rare · Rare · Miss · Miss\nhttps://farflung.game/s/vhwszh?c=8rzkxg5', 210],
  connections: ['Connections\nPuzzle #1289\n🟪🟪🟪🟪\n🟨🟨🟨🟨\n🟦🟩🟩🟩\n🟩🟦🟩🟩\n🟦🟦🟩🟩\n🟩🟩🟩🟩\n🟦🟦🟦🟦', 2],
  minutecryptic: ['Minute Cryptic - 21 December, 2026\n"Perplexed by inconclusive study about mass, power, and energy" (7)\n🟣🟣🟣🟣🟣🟣🟣🟣🟣🟣\n🏆 0 hints – 2 under the community par (33,340 solvers so far).\nhttps://www.minutecryptic.com/?utm_source=share', 10],
};

for (const [id, [text, points]] of Object.entries(samples)) {
  test(id, () => {
    const r = parseShare(text, '2026-12-21');
    assert.deepEqual([r.game.id, r.date, r.points], [id, '2026-12-21', points]);
  });
}

test('rejects future puzzles', () => assert.throws(() => parseShare('Wordle 2,012 3/6', '2026-12-21')));
