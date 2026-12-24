// Configuration publique du projet Firebase "barbotine" (l'accès est contrôlé par firestore.rules).
window.BARBOTINE_FIREBASE = {
  apiKey: "AIzaSyA74A5y5X5t2usxh77tuPVMkeyAjMCMuBM",
  authDomain: "barbotine.firebaseapp.com",
  projectId: "barbotine",
  storageBucket: "barbotine.firebasestorage.app",
  messagingSenderId: "275301986775",
  appId: "1:275301986775:web:cf4ce7ff4f76d106261b92"
};

// Notifications (Web Push via le Worker Cloudflare). "worker" = adresse du Worker une fois en ligne ; vide = désactivé.
// La clé "vapid" est publique ; la clé privée correspondante est seulement dans le Worker.
window.BARBOTINE_PUSH = {
  worker: "https://barbotine-push.atelier-barbotine.workers.dev/",
  vapid: "BJCUDbi0atc6Vn8xv2bWoaJGvYPxRej_S9fRldacRh4ALlSBWZr4nPb-22pZp9G85kQXSNbuY4matmM7izcWkTg"
};
