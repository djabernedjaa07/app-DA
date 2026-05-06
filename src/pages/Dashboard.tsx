import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { PurchaseRequest } from '../types';
import { differenceInDays, format, subDays } from 'date-fns';
import { FileText, Clock, CheckCircle, AlertTriangle, Printer, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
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

  const total = requests.length;
  const inDraft = requests.filter(r => r.status === 'Brouillon').length;
  const sentWhatsapp = requests.filter(r => r.status === 'Envoyée').length;
  const purchased = requests.filter(r => r.status === 'Achetée').length;
  
  const getIsLate = (r: PurchaseRequest) => {
     if (['Achetée', 'Brouillon'].includes(r.status)) return false;
     if (r.isLate) return true;
     
     // Automatic delay detection: e.g. > 3 days since creation
     if (r.createdAt) {
         return differenceInDays(new Date(), new Date(r.createdAt)) >= 3;
     }
     return false;
  }
  
  const late = requests.filter(getIsLate).length;

  // Compute averages
  let totalDelay = 0;
  let countCompleted = 0;

  requests.forEach(r => {
    if (r.status === 'Achetée' && r.whatsappSendDate) {
      totalDelay += differenceInDays(new Date(r.statusUpdatedAt || Date.now()), new Date(r.whatsappSendDate));
      countCompleted++;
    }
  });

  const avgDelay = countCompleted > 0 ? Math.round(totalDelay / countCompleted) : 0;

  // Chart Data Preparation: Last 7 days counts
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i);
    return {
      name: format(d, 'dd/MM'),
      fullDate: format(d, 'yyyy-MM-dd'),
      Demandes: 0
    };
  });

  requests.forEach(r => {
    const match = last7Days.find(d => d.fullDate === r.requestDate);
    if (match) {
      match.Demandes++;
    }
  });

  return (
    <div className="flex-1 flex flex-col gap-4 overflow-hidden h-full">
      
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0 md:h-20">
          <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500">Total DA</span>
            <span className="text-2xl font-bold text-slate-800">{total}</span>
          </div>
          <div className="bg-white border border-slate-200 border-l-4 border-l-slate-400 rounded-lg p-3 flex flex-col justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500">Brouillon</span>
            <span className="text-2xl font-bold text-slate-800">{inDraft}</span>
          </div>
          <div className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-lg p-3 flex flex-col justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500">Envoyées</span>
            <span className="text-2xl font-bold text-slate-800">{sentWhatsapp}</span>
          </div>
          <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-lg p-3 flex flex-col justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500">Achetées</span>
            <span className="text-2xl font-bold text-slate-800">{purchased}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0 shrink-0 h-48">
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-slate-200 p-4 flex flex-col">
            <h2 className="text-xs font-bold uppercase tracking-wide border-b border-slate-100 pb-2 mb-3 shrink-0">Aperçu par statut</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 overflow-y-auto">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded text-center">
                <Clock className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                <div className="text-lg font-bold text-slate-700">{inDraft}</div>
                <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">Brouillon</div>
              </div>
              <div className="p-3 bg-indigo-50 border border-indigo-100 rounded text-center">
                <Smartphone className="w-5 h-5 text-indigo-500 mx-auto mb-1" />
                <div className="text-lg font-bold text-indigo-800">{sentWhatsapp}</div>
                <div className="text-[9px] font-bold text-indigo-600 uppercase tracking-wide">Sur WhatsApp</div>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded text-center">
                <CheckCircle className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                <div className="text-lg font-bold text-emerald-800">{purchased}</div>
                <div className="text-[9px] font-bold text-emerald-600 uppercase tracking-wide">Acheté</div>
              </div>
            </div>
          </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2 shrink-0">
             <h2 className="text-xs font-bold uppercase tracking-wide">Activité (7 jours)</h2>
             <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">{avgDelay}j moy.</span>
          </div>
          <div className="flex-1 min-h-0 text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} dy={10} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '4px', fontSize: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="Demandes" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Analysis Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0">
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm flex flex-col flex-1 min-h-0">
          <div className="p-3 border-b border-rose-100 flex justify-between items-center bg-rose-50/50">
            <h3 className="text-xs font-bold uppercase tracking-wide text-rose-700 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Demandes en Retard</h3>
            <Link to="/requests" className="text-[10px] text-rose-600 font-semibold hover:underline">Voir tout</Link>
          </div>
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="p-2 font-semibold text-slate-600">N° Demande</th>
                  <th className="p-2 font-semibold text-slate-600">Envoi WhatsApp</th>
                  <th className="p-2 font-semibold text-slate-600">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.filter(getIsLate).slice(0, 5).map(req => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <td className="p-2 font-mono font-bold text-slate-800">
                       <Link to={`/requests/${req.id}`} className="hover:text-blue-600 hover:underline">{req.requestNumber}</Link>
                    </td>
                    <td className="p-2 text-slate-600">{req.whatsappSendDate ? format(new Date(req.whatsappSendDate), 'dd/MM/yyyy') : '-'}</td>
                    <td className="p-2">
                       <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border border-amber-200 ${req.status === 'Envoyée' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
                         {req.status}
                       </span>
                    </td>
                  </tr>
                ))}
                {requests.filter(getIsLate).length === 0 && (
                  <tr><td colSpan={3} className="p-4 text-center text-slate-400 italic">Aucune demande en retard.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm flex flex-col flex-1 min-h-0">
          <div className="p-3 border-b border-amber-100 flex justify-between items-center bg-amber-50/50">
            <h3 className="text-xs font-bold uppercase tracking-wide text-amber-700 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Délais les plus longs (En attente)</h3>
          </div>
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="p-2 font-semibold text-slate-600">N° Demande</th>
                  <th className="p-2 font-semibold text-slate-600">Date Création</th>
                  <th className="p-2 font-semibold text-slate-600">Délai actuel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests
                  .filter(r => r.status === 'Envoyée')
                  .map(r => ({ ...r, currentDelay: differenceInDays(new Date(), new Date(r.requestDate)) }))
                  .sort((a,b) => b.currentDelay - a.currentDelay)
                  .slice(0, 5)
                  .map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <td className="p-2 font-mono font-bold text-slate-800">
                       <Link to={`/requests/${req.id}`} className="hover:text-blue-600 hover:underline">{req.requestNumber}</Link>
                    </td>
                    <td className="p-2 text-slate-600">{req.requestDate}</td>
                    <td className="p-2">
                       <span className="font-bold text-amber-600">{req.currentDelay} jours</span>
                    </td>
                  </tr>
                ))}
                {requests.filter(r => r.status === 'Envoyée').length === 0 && (
                  <tr><td colSpan={3} className="p-4 text-center text-slate-400 italic">Aucune demande en attente.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
