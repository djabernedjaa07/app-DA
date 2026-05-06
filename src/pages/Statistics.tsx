import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { PurchaseRequest } from '../types';
import { format, differenceInDays } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { BarChart2, Clock, Users, FileText } from 'lucide-react';

export default function Statistics() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'purchaseRequests'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PurchaseRequest[];
      setRequests(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Chargement des statistiques...</div>;
  }

  // 1. Analyse délais bout en bout (Moyenne jours Création -> Clôture)
  let totalDelayEndToEnd = 0;
  let countEndToEnd = 0;

  // 2. Performance traitement (WhatsApp -> Achat)
  let totalDelayProcessing = 0;
  let countProcessing = 0;

  // 3. Volumétrie Mensuelle
  const monthlyDataMap: Record<string, number> = {};

  // 4. Par Unité / Demandeur
  const requesterDataMap: Record<string, number> = {};

  requests.forEach(r => {
    // End to End
    if (r.status === 'Achetée' && r.createdAt) {
      totalDelayEndToEnd += differenceInDays(new Date(r.statusUpdatedAt || Date.now()), new Date(r.createdAt));
      countEndToEnd++;
    }

    // Processing Delay (WhatsApp -> Purchase)
    if (r.status === 'Achetée' && r.whatsappSendDate) {
      totalDelayProcessing += differenceInDays(new Date(r.statusUpdatedAt || Date.now()), new Date(r.whatsappSendDate));
      countProcessing++;
    }

    // Monthly
    if (r.requestDate) {
      const monthLabel = r.requestDate.substring(0, 7); // YYYY-MM
      monthlyDataMap[monthLabel] = (monthlyDataMap[monthLabel] || 0) + 1;
    }

    // Requester
    if (r.requesterName) {
      requesterDataMap[r.requesterName] = (requesterDataMap[r.requesterName] || 0) + 1;
    }
  });

  const avgEndToEnd = countEndToEnd > 0 ? Math.round(totalDelayEndToEnd / countEndToEnd) : 0;
  const avgProcessing = countProcessing > 0 ? Math.round(totalDelayProcessing / countProcessing) : 0;

  const monthlyData = Object.entries(monthlyDataMap)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12); // Last 12 months

  const requesterData = Object.entries(requesterDataMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10); // Top 10

  return (
    <div className="flex-1 flex flex-col gap-6 overflow-hidden h-full bg-white border border-slate-200 rounded-lg shadow-sm p-6">
      
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 shrink-0">
        <BarChart2 className="w-6 h-6 text-indigo-500" />
        <h1 className="text-xl font-bold text-slate-800">Statistiques & Performances</h1>
      </div>

      <div className="flex-1 overflow-y-auto space-y-6 min-h-0">
        {/* KPI Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5"/> Délai Moyen Bout-en-Bout</div>
              <div className="text-sm text-slate-600">Création jusqu'à la clôture</div>
            </div>
            <div className="text-3xl font-black text-slate-800">{avgEndToEnd} j</div>
          </div>
          
          <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5"/> Délai de Traitement</div>
              <div className="text-sm text-indigo-700/70">Envoi WhatsApp jusqu'à l'Achat</div>
            </div>
            <div className="text-3xl font-black text-indigo-900">{avgProcessing} j</div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-72">
          {/* Volumétrie Mensuelle */}
          <div className="border border-slate-200 rounded-lg p-4 flex flex-col">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600 mb-4 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5"/> Volumétrie Mensuelle</h2>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '4px', fontSize: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="count" name="Demandes" fill="#4f46e5" radius={[2, 2, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Demandeurs */}
          <div className="border border-slate-200 rounded-lg p-4 flex flex-col">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600 mb-4 flex items-center gap-1.5"><Users className="w-3.5 h-3.5"/> Top Demandeurs</h2>
            <div className="flex-1 min-h-0 overflow-y-auto pr-2">
              <div className="space-y-3">
                {requesterData.map((data, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700 truncate max-w-[200px]">{data.name}</span>
                    <div className="flex items-center gap-3 flex-1 ml-4">
                      <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                           className="h-full bg-blue-500 rounded-full" 
                           style={{ width: `${(data.count / requesterData[0].count) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold w-6 text-right text-slate-600">{data.count}</span>
                    </div>
                  </div>
                ))}
                {requesterData.length === 0 && <div className="text-slate-400 text-sm italic">Aucune donnée</div>}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
