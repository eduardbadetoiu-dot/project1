// All Firebase setup and database calls live here.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAnalytics, isSupported } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getDatabase, ref, query, orderByChild, limitToLast, onValue, get, set, update }
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const app = initializeApp({
  apiKey: 'AIzaSyCnORyOMnhaThZeMqnPXV0GjAHjUBEPTeU',
  databaseURL: 'https://slashinmoon-default-rtdb.firebaseio.com',
  authDomain: 'slashinmoon.firebaseapp.com',
  projectId: 'slashinmoon',
  storageBucket: 'slashinmoon.firebasestorage.app',
  messagingSenderId: '786260931275',
  appId: '1:786260931275:web:97e6b2d37bafbabe6ba14e',
  measurementId: 'G-6SLX6WXZ8G'
});
isSupported().then(ok => ok && getAnalytics(app)).catch(() => {});

const auth = getAuth(app);
const db = getDatabase(app);
const at = path => ref(db, path);

export async function signIn() {
  return (await signInAnonymously(auth)).user.uid;
}

// live top 50: calls back again whenever anyone's score changes
export function watchTop(onRows, onError) {
  const top = query(at('players'), orderByChild('rebirths'), limitToLast(50));
  return onValue(top, s => {
    const rows = [];
    s.forEach(c => { rows.unshift({ id: c.key, ...c.val() }); });
    onRows(rows);
  }, onError);
}

export function watchMe(id, onRow, onError) {
  return onValue(at('players/' + id), s => onRow(s.val()), onError);
}

// writes the name and the row together; the rules refuse a name someone already has
export async function signName(id, name, rebirths) {
  const key = name.toLowerCase();
  const taken = async () => (await get(at('names/' + key))).exists();
  if (await taken()) throw new Error('taken');
  try {
    await update(ref(db), {
      ['names/' + key]: id,
      ['players/' + id]: { name, key, rebirths, at: Date.now() }
    });
  } catch (e) {
    throw (await taken()) ? new Error('taken') : e;
  }
}

// the score only goes up
export async function raiseScore(id, rebirths) {
  const s = await get(at('players/' + id + '/rebirths'));
  if (s.exists() && rebirths > s.val()) await set(s.ref, rebirths);
}

export async function removePlayer(id) {
  const s = await get(at('players/' + id));
  if (s.exists()) await update(ref(db), { ['names/' + s.val().key]: null, ['players/' + id]: null });
}
