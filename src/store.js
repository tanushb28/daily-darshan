import { createClient } from '@supabase/supabase-js';
import { addDays, todayIST } from './games.js';

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY);
const unwrap = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

export const signIn = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }).then(unwrap);
export const loadProfile = (id) => supabase.from('profiles').select('display_name, invite_code').eq('id', id).single().then(unwrap);
export const addFriend = (code) => supabase.rpc('add_friend', { code }).then(unwrap);

export async function loadScores(userId) {
  const rows = unwrap(await supabase.from('submissions').select('game_id, puzzle_date, points, label')
    .eq('user_id', userId).gte('puzzle_date', addDays(todayIST(), -30)));
  return Object.fromEntries(rows.map((r) => [`${r.game_id}|${r.puzzle_date}`, r]));
}

export async function saveScore({ game, date, points, label, raw }) {
  const { error } = await supabase.from('submissions').insert({ game_id: game.id, puzzle_date: date, points, label, raw_text: raw });
  if (error) throw new Error(error.code === '23505' ? `You’ve already saved ${game.name} for ${date}.` : error.message);
}

export const loadBoard = (gameId, from, to) => supabase.from('submissions')
  .select('user_id, points, label, profiles(display_name)')
  .eq('game_id', gameId).gte('puzzle_date', from).lte('puzzle_date', to).then(unwrap);
