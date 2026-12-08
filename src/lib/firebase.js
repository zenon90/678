export const firebaseConfig = {
  apiKey: 'AIzaSyA7e5bgr0jVqic6SjOXx8KZXhiai3D86S4',
  authDomain: 'zenon90-ebeb1.firebaseapp.com',
  databaseURL: 'https://zenon90-ebeb1-default-rtdb.firebaseio.com',
  projectId: 'zenon90-ebeb1',
  storageBucket: 'zenon90-ebeb1.firebasestorage.app',
  messagingSenderId: '602087080892',
  appId: '1:602087080892:web:4456d0019ce43e95eca1b9',
  measurementId: 'G-TXLZRNTSM4'
};

let appPromise = null;

async function getFirebase() {
  if (!appPromise) {
    appPromise = (async () => {
      const { initializeApp, getApps } = await import('firebase/app');
      const authMod = await import('firebase/auth');
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      return { app, authMod };
    })().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export async function signInWithProvider(provider) {
  const { app, authMod } = await getFirebase();
  const auth = authMod.getAuth(app);
  const p =
    provider === 'apple'
      ? new authMod.OAuthProvider('apple.com')
      : new authMod.GoogleAuthProvider();
  p.addScope?.('email');
  const result = await authMod.signInWithPopup(auth, p);
  const idToken = await result.user.getIdToken();
  return {
    idToken,
    provider,
    email: result.user.email || '',
    name: result.user.displayName || '',
    avatar: result.user.photoURL || ''
  };
}
