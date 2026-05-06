import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { PurchaseRequest, STATUS_ORDER } from '../types';
import { Link } from 'react-router-dom';
import { Plus, Search, FileText, Filter, Trash2 } from 'lucide-react';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

import { differenceInDays } from 'date-fns';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Brouillon': return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'Envoyée': return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Achetée': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default: return 'bg-gray-100 text-gray-700 border-gray-200';
  }
};

const getIsLate = (r: PurchaseRequest) => {
   if (['Achetée', 'Brouillon'].includes(r.status)) return false;
   if (r.isLate) return true;
   if (r.whatsappSendDate) {
       return differenceInDays(new Date(), new Date(r.whatsappSendDate)) >= 2;
   }
   return false;
};

export default function RequestsList() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [requestToDelete, setRequestToDelete] = useState<PurchaseRequest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const filteredRequests = requests.filter(req => {
    const matchesSearch = req.requestNumber.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          req.globalPurpose.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          req.requesterName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter ? req.status === statusFilter : true;
    return matchesSearch && matchesStatus;
  });

  const handleDeleteConfirm = async () => {
    if (!requestToDelete) return;
    setIsDeleting(true);
    try {
      // First delete history subcollection
      const histQ = query(collection(db, `purchaseRequests/${requestToDelete.id}/history`));
      const histSnap = await getDocs(histQ);
      for (const histDoc of histSnap.docs) {
        await deleteDoc(doc(db, `purchaseRequests/${requestToDelete.id}/history`, histDoc.id));
      }
      
      // Then delete the main document
      await deleteDoc(doc(db, 'purchaseRequests', requestToDelete.id));
      
      setRequestToDelete(null);
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `purchaseRequests/${requestToDelete.id}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
      {/* Header & Filters */}
      <div className="p-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded text-sm focus:ring-blue-500 focus:border-blue-500"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative border border-slate-300 rounded bg-white flex items-center">
            <Filter className="h-4 w-4 text-slate-400 ml-2.5 absolute pointer-events-none" />
            <select
              className="block w-full pl-9 pr-8 py-1.5 text-sm focus:ring-blue-500 focus:border-blue-500 bg-transparent appearance-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tous statuts</option>
              {STATUS_ORDER.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto self-end sm:self-auto">
           <span className="text-xs text-slate-500 mr-2 font-medium">{filteredRequests.length} résultat(s)</span>
           <Link
            to="/requests/new"
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Créer DA
          </Link>
        </div>
      </div>

      {/* Table Area */}
      <div className="flex-1 overflow-auto bg-white min-h-0">
        <table className="min-w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold text-slate-600 uppercase tracking-wider">Demande</th>
              <th scope="col" className="px-3 py-2 font-semibold text-slate-600 uppercase tracking-wider">Date</th>
              <th scope="col" className="px-3 py-2 font-semibold text-slate-600 uppercase tracking-wider">Statut</th>
              <th scope="col" className="px-3 py-2 text-center font-semibold text-slate-600 uppercase tracking-wider">Articles</th>
              <th scope="col" className="px-3 py-2 text-center font-semibold text-slate-600 uppercase tracking-wider">Qté Dem.</th>
              <th scope="col" className="px-3 py-2 text-center font-semibold text-slate-600 uppercase tracking-wider">Durée</th>
              <th scope="col" className="px-3 py-2 font-semibold text-slate-600 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-sm text-slate-500">Chargement...</td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-sm text-slate-500 group">
                  <div className="flex flex-col items-center justify-center space-y-2">
                     <FileText className="w-8 h-8 text-slate-300" />
                     <span>Aucune demande trouvée.</span>
                  </div>
                </td>
              </tr>
            ) : (
              filteredRequests.map((req) => {
                let totalReq = 0;
                req.items.forEach(item => {
                  totalReq += (item.quantityRequested || 0);
                });
                const duration = differenceInDays(new Date(), new Date(req.requestDate));

                return (
                <tr key={req.id} className="hover:bg-slate-50 group transition-colors">
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="font-mono font-bold text-slate-800 flex items-center gap-2">
                       <FileText className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
                       {req.requestNumber}
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="text-slate-800 font-medium">{req.requestDate}</div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span className={`px-2.5 py-1 inline-flex text-xs leading-4 font-bold uppercase rounded border ${getStatusColor(req.status)}`}>
                      {req.status}
                    </span>
                    {getIsLate(req) && (
                      <span className="ml-2 px-2 py-1 inline-flex text-xs leading-4 font-bold uppercase rounded border border-red-200 bg-red-50 text-red-700">
                        Retard
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center whitespace-nowrap text-slate-700 font-medium">
                    {req.items.length}
                  </td>
                  <td className="px-3 py-3 text-center whitespace-nowrap text-slate-700 font-bold">
                    {totalReq}
                  </td>
                  <td className="px-3 py-3 text-center whitespace-nowrap">
                    <span className="text-slate-600 font-medium">{duration} jours</span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-right font-medium">
                    <div className="flex justify-end gap-2">
                      <Link to={`/requests/${req.id}`} className="inline-flex items-center justify-center bg-white border border-slate-300 text-slate-700 hover:text-blue-600 hover:border-blue-300 px-3 py-1.5 rounded text-xs font-bold hover:bg-blue-50 transition-colors shadow-sm">
                        Voir détail
                      </Link>
                      <button 
                        onClick={() => setRequestToDelete(req)}
                        className="inline-flex items-center justify-center bg-white border border-slate-300 text-slate-500 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 px-2 py-1.5 rounded transition-colors shadow-sm"
                        title="Supprimer la demande"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
              })
            )}
          </tbody>
        </table>
      </div>
      
      <ConfirmDeleteModal 
        isOpen={requestToDelete !== null}
        request={requestToDelete}
        onClose={() => setRequestToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
}
