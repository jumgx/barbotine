// Source de js/fb.js : la petite partie de Firebase dont le jeu a besoin. Pour recompiler : npm run build.
import { initializeApp } from 'firebase/app';
import { initializeAuth, connectAuthEmulator, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, signInAnonymously, signInWithPopup, signInWithCredential, signOut, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, doc, collection, query, where, getDoc, getDocs, setDoc, deleteDoc, writeBatch, onSnapshot } from 'firebase/firestore';

window.makeDb = async cfg => {
  const app = initializeApp(cfg);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
  // TEST_LOCAL vaut false dans la version en ligne : ces lignes disparaissent alors de js/fb.js.
  if (TEST_LOCAL) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  // Garde le compte déjà connecté sur cet appareil (Google ou anonyme) ; sinon, compte anonyme.
  const ensure = async () => { await auth.authStateReady(); if (!auth.currentUser) await signInAnonymously(auth) };
  await ensure();
  let fs;
  try { fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache() }) }
  catch (e) { fs = initializeFirestore(app, { ignoreUndefinedProperties: true }) }
  if (TEST_LOCAL) connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  const snap = s => ({ id: s.id, exists: s.exists(), data: () => s.data() });
  const ref = p => { const r = doc(fs, p); return { get: async () => snap(await getDoc(r)), set: d => setDoc(r, d), delete: () => deleteDoc(r) } };
  const col = (p, w = []) => ({
    where: (a, o, b) => col(p, [...w, where(a, o, b)]),
    get: async () => ({ docs: (await getDocs(query(collection(fs, p), ...w))).docs.map(snap) }),
    onSnapshot: (f, err) => onSnapshot(query(collection(fs, p), ...w), { includeMetadataChanges: true }, s => f({ docs: s.docs.map(snap), metadata: s.metadata }), err)
  });
  const api = async (path, body) => {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/' + path + '?key=' + cfg.apiKey, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  return {
    doc: ref, collection: p => col(p), ensure,
    // Plusieurs écritures d'un coup : tout passe ou rien ne passe. { chemin: données }
    batch: writes => { const b = writeBatch(fs); for (const p in writes) b.set(doc(fs, p), writes[p]); return b.commit() },
    uid: () => auth.currentUser.uid,
    isGoogle: () => !!auth.currentUser && !auth.currentUser.isAnonymous,
    // Jeton court qui prouve l'identité du compte au serveur de notifications.
    token: () => auth.currentUser.getIdToken(),
    // Vrai si la connexion Google est activée dans la console Firebase et autorisée pour cette adresse.
    googleReady: async () => {
      if (TEST_LOCAL) return true;
      try {
        const [p] = await Promise.all([api('projects'), api('accounts:createAuthUri', { providerId: 'google.com', continueUri: 'https://' + cfg.authDomain + '/__/auth/handler' })]);
        return (p.authorizedDomains || []).includes(location.hostname);
      } catch (e) { return false }
    },
    google: async () => {
      if (TEST_LOCAL) return (await signInWithCredential(auth, GoogleAuthProvider.credential(window.testGoogle))).user.uid;
      const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return (await signInWithPopup(auth, p)).user.uid;
    },
    leaveGoogle: async () => { if (auth.currentUser && !auth.currentUser.isAnonymous) await signOut(auth); await ensure() }
  };
};
