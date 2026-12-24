import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {
  GoogleAuthProvider,
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {doc, getDoc, serverTimestamp, writeBatch} from 'firebase/firestore';
import {auth, db, testConnection} from '../lib/firebase';
import {ADMIN_OWNER_EMAIL} from '../types';

interface AdminAuthContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  isAdmin: boolean;
  adminLockExists: boolean;
  canClaimFirstAdmin: boolean;
  signInAdminWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  claimSingleAdminLock: () => Promise<void>;
}

const AuthContext = createContext<AdminAuthContextValue | null>(null);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminLockExists, setAdminLockExists] = useState(true);

  useEffect(() => {
    void testConnection();
  }, []);

  const loadAdminStatus = useCallback(async (user: FirebaseUser | null) => {
    if (!user) {
      setIsAdmin(false);
      setAdminLockExists(true);
      return;
    }

    try {
      const lockSnap = await getDoc(doc(db, 'system', 'adminLock'));
      setAdminLockExists(lockSnap.exists());

      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      setIsAdmin(adminSnap.exists());
    } catch {
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadAdminStatus(user);
      setAuthReady(true);
    });
    return unsub;
  }, [loadAdminStatus]);

  const signInAdminWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({prompt: 'select_account'});
    const cred = await signInWithPopup(auth, provider);
    await loadAdminStatus(cred.user);
  }, [loadAdminStatus]);

  const signOutAdmin = useCallback(async () => {
    await signOut(auth);
  }, []);

  const claimSingleAdminLock = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('Silakan masuk dengan Google terlebih dahulu.');
    if (!user.emailVerified || user.email !== ADMIN_OWNER_EMAIL) {
      throw new Error('Hanya akun pemilik terverifikasi yang dapat mengaktifkan Admin tunggal.');
    }
    const batch = writeBatch(db);
    batch.set(doc(db, 'system', 'adminLock'), {
      uid: user.uid,
      email: user.email,
      lockedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admins', user.uid), {
      uid: user.uid,
      email: user.email,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    await loadAdminStatus(user);
  }, [loadAdminStatus]);

  const canClaimFirstAdmin =
    !adminLockExists &&
    Boolean(firebaseUser?.emailVerified && firebaseUser.email === ADMIN_OWNER_EMAIL);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        isAdmin,
        adminLockExists,
        canClaimFirstAdmin,
        signInAdminWithGoogle,
        signOutAdmin,
        claimSingleAdminLock,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AdminAuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }
  return ctx;
}
