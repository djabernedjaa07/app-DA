import { create } from 'zustand';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CompanySettings } from '../types';

interface SettingsState {
  settings: CompanySettings | null;
  loading: boolean;
  initialized: boolean;
  fetchSettings: () => Promise<void>;
  saveSettings: (newSettings: CompanySettings) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loading: false,
  initialized: false,

  fetchSettings: async () => {
    if (get().initialized) return;
    set({ loading: true });
    try {
      const docRef = doc(db, 'settings', 'global');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        set({ settings: docSnap.data() as CompanySettings });
      }
      set({ initialized: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'settings/global');
    } finally {
      set({ loading: false });
    }
  },

  saveSettings: async (newSettings: CompanySettings) => {
    set({ loading: true });
    try {
      const docRef = doc(db, 'settings', 'global');
      const finalSettings = { ...newSettings, updatedAt: Date.now() };
      await setDoc(docRef, finalSettings, { merge: true });
      set({ settings: finalSettings as CompanySettings });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/global');
    } finally {
      set({ loading: false });
    }
  }
}));
