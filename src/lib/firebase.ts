import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type UserCredential,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

interface CapacitorBridgeWindow {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      FirebaseAuthentication?: {
        signInWithGoogle: (options?: {
          skipNativeAuth?: boolean;
          useCredentialManager?: boolean;
        }) => Promise<{ credential?: { idToken?: string; accessToken?: string } }>;
        signOut?: () => Promise<void>;
      };
      GoogleAuth?: {
        initialize?: (options?: { clientId?: string; scopes?: string[] }) => Promise<void>;
        signIn: () => Promise<{ authentication?: { idToken?: string; accessToken?: string } }>;
        signOut?: () => Promise<void>;
      };
      SocialLogin?: {
        login: (options: {
          provider: 'google';
          options?: Record<string, unknown>;
        }) => Promise<{ result?: { idToken?: string; accessToken?: { token?: string } } }>;
        logout?: (options: { provider: 'google' }) => Promise<void>;
      };
    };
  };
}

export function isNativeCapacitorPlatform(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as CapacitorBridgeWindow).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in was cancelled. Tap Continue with Google to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in window. Please allow popups for FemCura and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Authentication yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while signing in. Check your internet connection and try again.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Could not complete Google sign-in. Please try again.';
}

async function signInWithNativeCapacitorGoogle(): Promise<UserCredential> {
  const plugins = (window as unknown as CapacitorBridgeWindow).Capacitor?.Plugins;

  // 1. Recommended native plugin: @capacitor-firebase/authentication
  if (plugins?.FirebaseAuthentication?.signInWithGoogle) {
    const result = await plugins.FirebaseAuthentication.signInWithGoogle({
      skipNativeAuth: false,
    });
    const idToken = result?.credential?.idToken;
    const accessToken = result?.credential?.accessToken;
    if (!idToken && !accessToken) {
      throw new Error('Google sign-in did not return a valid token.');
    }
    const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken ?? null);
    return signInWithCredential(auth, credential);
  }

  // 2. Alternate native plugin: @codetrix-studio/capacitor-google-auth
  if (plugins?.GoogleAuth?.signIn) {
    const result = await plugins.GoogleAuth.signIn();
    const idToken = result?.authentication?.idToken;
    const accessToken = result?.authentication?.accessToken;
    if (!idToken && !accessToken) {
      throw new Error('Google sign-in did not return a valid token.');
    }
    const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken ?? null);
    return signInWithCredential(auth, credential);
  }

  // 3. Alternate native plugin: @capgo/capacitor-social-login
  if (plugins?.SocialLogin?.login) {
    const res = await plugins.SocialLogin.login({ provider: 'google', options: {} });
    const idToken = res?.result?.idToken;
    const accessToken = res?.result?.accessToken?.token;
    if (!idToken && !accessToken) {
      throw new Error('Google sign-in did not return a valid token.');
    }
    const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken ?? null);
    return signInWithCredential(auth, credential);
  }

  throw new Error(
    'Native Android Google Sign-In plugin is not linked in this APK yet. Install @capacitor-firebase/authentication, add google-services.json, and run npx cap sync android (see ANDROID_APK_GUIDE.md).',
  );
}

export async function signInWithGoogle(): Promise<UserCredential> {
  if (isNativeCapacitorPlatform()) {
    return signInWithNativeCapacitorGoogle();
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser(): Promise<void> {
  if (isNativeCapacitorPlatform()) {
    const plugins = (window as unknown as CapacitorBridgeWindow).Capacitor?.Plugins;
    try {
      await plugins?.FirebaseAuthentication?.signOut?.();
      await plugins?.GoogleAuth?.signOut?.();
    } catch {
      // Proceed with Firebase JS sign-out
    }
  }
  await signOut(auth);
}
