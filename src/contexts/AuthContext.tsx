import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { Currency, Language } from '../types';

export interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signingIn: boolean;
  ensureAuthInitialized: () => Promise<void>;
  signInWithGoogle: (preferredLang?: Language, preferredCurrency?: Currency) => Promise<User | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function checkAdminStatus(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  const [{ BOOTSTRAPPED_ADMIN_EMAIL, db }, { doc, getDoc }] = await Promise.all([
    import('../firebase'),
    import('firebase/firestore'),
  ]);
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch (error) {
    console.warn('Admin status check returned non-admin for', path, error);
    return false;
  }
}

async function ensureCustomerProfileExists(
  user: User,
  preferredLang: Language = 'en',
  preferredCurrency: Currency = 'EUR'
): Promise<void> {
  if (!user.emailVerified) return;
  const [{ OperationType, db, handleFirestoreError }, { doc, getDoc, serverTimestamp, setDoc }] =
    await Promise.all([import('../firebase'), import('firebase/firestore')]);
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: (user.displayName || '').slice(0, 80),
        preferredLang,
        preferredCurrency,
        savedProductIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const initPromiseRef = useRef<Promise<void> | null>(null);

  const ensureAuthInitialized = useCallback(async () => {
    if (initPromiseRef.current) {
      await initPromiseRef.current;
      return;
    }
    initPromiseRef.current = (async () => {
      const [{ auth }, { onAuthStateChanged }] = await Promise.all([
        import('../firebase'),
        import('firebase/auth'),
      ]);
      await new Promise<void>((resolve) => {
        let resolved = false;
        unsubscribeRef.current = onAuthStateChanged(auth, async (nextUser) => {
          setUser(nextUser);
          if (nextUser) {
            const admin = await checkAdminStatus(nextUser);
            setIsAdmin(admin);
          } else {
            setIsAdmin(false);
          }
          setAuthReady(true);
          if (!resolved) {
            resolved = true;
            resolve();
          }
        });
      });
    })();
    await initPromiseRef.current;
  }, []);

  // Defer Firebase Auth bootstrap until first user interaction or post-load delay
  // so initial mobile paint, LCP, and TBT stay free of Firebase SDK download & parse
  useEffect(() => {
    let started = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const interactionEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll'];

    const cleanupListeners = () => {
      for (const evt of interactionEvents) {
        window.removeEventListener(evt, trigger);
      }
      if (timerId !== null) {
        globalThis.clearTimeout(timerId);
        timerId = null;
      }
    };

    const trigger = () => {
      if (started) return;
      started = true;
      cleanupListeners();
      void ensureAuthInitialized();
    };

    for (const evt of interactionEvents) {
      window.addEventListener(evt, trigger, { passive: true, once: true });
    }
    timerId = globalThis.setTimeout(trigger, 6500);

    return () => {
      cleanupListeners();
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [ensureAuthInitialized]);

  const signInWithGoogle = useCallback(
    async (preferredLang: Language = 'en', preferredCurrency: Currency = 'EUR') => {
      setSigningIn(true);
      setAuthError(null);
      try {
        await ensureAuthInitialized();
        const [{ auth, googleProvider }, { signInWithPopup }] = await Promise.all([
          import('../firebase'),
          import('firebase/auth'),
        ]);
        const credential = await signInWithPopup(auth, googleProvider);
        const signedInUser = credential.user;
        await ensureCustomerProfileExists(signedInUser, preferredLang, preferredCurrency);
        const admin = await checkAdminStatus(signedInUser);
        setIsAdmin(admin);
        return signedInUser;
      } catch (error: unknown) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: string }).code)
            : '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          return null;
        }
        setAuthError(
          error instanceof Error ? error.message : 'Unable to sign in with Google right now.'
        );
        return null;
      } finally {
        setSigningIn(false);
      }
    },
    [ensureAuthInitialized]
  );

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    const [{ auth }, { signOut }] = await Promise.all([
      import('../firebase'),
      import('firebase/auth'),
    ]);
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authError,
        signingIn,
        ensureAuthInitialized,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
