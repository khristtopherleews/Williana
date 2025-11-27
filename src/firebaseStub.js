// Minimal Firebase stub to replace real Firebase imports after removal
export const auth = {
    // No-op signOut
    signOut: () => Promise.resolve(),
};
export const db = {};
export const storage = {};
// Auth functions
export const signInWithEmailAndPassword = (email, password) => Promise.resolve({ user: { uid: 'stub-user', email } });
export const createUserWithEmailAndPassword = (email, password) => Promise.resolve({ user: { uid: 'stub-user', email } });
export const sendPasswordResetEmail = (email) => Promise.resolve();
export const fetchSignInMethodsForEmail = (email) => Promise.resolve(['password']);
export const signInWithPopup = (provider) => Promise.resolve({ user: { uid: 'stub-user' } });
export const GoogleAuthProvider = class { };
export const onAuthStateChanged = (authObj, callback) => {
    // Immediately invoke with null (no user) for stub
    callback(null);
    return () => { };
};
export const getMessaging = () => ({ onMessage: () => { } });
export const getToken = () => Promise.resolve('stub-token');
export const getAnalytics = () => ({})
export const isSupported = () => Promise.resolve(false);
