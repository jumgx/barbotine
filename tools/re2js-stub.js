// Remplace re2js (160 ko) dans js/fb.js : Firestore ne s'en sert que pour des recherches par expression régulière, absentes du jeu.
export const RE2JS = { compile() { throw new Error('re2js non inclus') } };
