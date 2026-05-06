import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import { RequestStatus } from '../types';

export const logHistory = async (
  requestId: string,
  oldStatus: RequestStatus | string | null,
  newStatus: RequestStatus | string,
  note?: string
) => {
  try {
    await addDoc(collection(db, `purchaseRequests/${requestId}/history`), {
      oldStatus,
      newStatus,
      changedAt: Date.now(),
      changedBy: auth.currentUser?.displayName || auth.currentUser?.email || 'Système',
      note: note || ''
    });
  } catch (error) {
    console.error('Erreur lors de l\'enregistrement de l\'historique', error);
  }
};
