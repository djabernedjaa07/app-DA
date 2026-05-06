/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RequestsList from './pages/RequestsList';
import RequestForm from './pages/RequestForm';
import RequestView from './pages/RequestView';
import PurchasesTracking from './pages/PurchasesTracking';
import Settings from './pages/Settings';
import Statistics from './pages/Statistics';
import Login from './pages/Login';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (usr) => {
      setUser(usr);
      setLoading(false);
      
      if (usr) {
        // Migration: Update old status 'Envoyée WhatsApp' to 'Envoyée' in database
        try {
          const q = query(collection(db, 'purchaseRequests'), where('status', '==', 'Envoyée WhatsApp'));
          const snapshot = await getDocs(q);
          snapshot.forEach(async (document) => {
            await updateDoc(doc(db, 'purchaseRequests', document.id), {
              status: 'Envoyée'
            });
          });
        } catch (error) {
          console.error("Migration error:", error);
        }
      }
    });
    return unsub;
  }, []);

  if (loading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-gray-50 text-gray-500">Chargement...</div>;
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="requests" element={<RequestsList />} />
          <Route path="requests/new" element={<RequestForm />} />
          <Route path="requests/:id/edit" element={<RequestForm />} />
          <Route path="requests/:id" element={<RequestView />} />
          <Route path="tracking" element={<PurchasesTracking />} />
          <Route path="settings" element={<Settings />} />
          <Route path="statistics" element={<Statistics />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
