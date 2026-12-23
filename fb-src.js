// Source de fb.js. Pour recompiler (firebase 13.5.0) :
//   npx esbuild fb-src.js --bundle --minify --format=iife --charset=utf8 --legal-comments=eof --outfile=fb.js
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithPopup, signOut, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, doc, collection, query, where, getDoc, getDocs, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

window.makeDb = async cfg => {
  const app = initializeApp(cfg), auth = getAuth(app);
  // Garde le compte déjà connecté sur cet appareil (Google ou anonyme) ; sinon, compte anonyme.
  const ensure = async () => { await auth.authStateReady(); if (!auth.currentUser) await signInAnonymously(auth) };
  await ensure();
  let fs;
  try { fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache() }) }
  catch (e) { fs = initializeFirestore(app, { ignoreUndefinedProperties: true }) }
  const snap = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
  const ref = p => { const r = doc(fs, p); return { get: async () => snap(await getDoc(r)), set: d => setDoc(r, d), delete: () => deleteDoc(r) } };
  const col = (p, w = []) => ({
    where: (a, o, b) => col(p, [...w, where(a, o, b)]),
    doc: id => ref(p + '/' + id),
    get: async () => { const s = await getDocs(query(collection(fs, p), ...w)); return { docs: s.docs.map(snap), metadata: s.metadata } },
    onSnapshot: (f, err) => onSnapshot(query(collection(fs, p), ...w), { includeMetadataChanges: true }, s => f({ docs: s.docs.map(snap), metadata: s.metadata }), err)
  });
  const api = async (path, body) => {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/' + path + '?key=' + cfg.apiKey, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  return {
    doc: ref, collection: p => col(p), ensure,
    // Vrai si la connexion Google est activée dans la console Firebase et autorisée pour cette adresse.
    googleReady: async () => {
      try {
        const [p] = await Promise.all([api('projects'), api('accounts:createAuthUri', { providerId: 'google.com', continueUri: 'https://' + cfg.authDomain + '/__/auth/handler' })]);
        return (p.authorizedDomains || []).includes(location.hostname);
      } catch (e) { return false }
    },
    google: async () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return (await signInWithPopup(auth, p)).user.uid },
    leaveGoogle: async () => { if (auth.currentUser && !auth.currentUser.isAnonymous) await signOut(auth); await ensure() }
  };
};
