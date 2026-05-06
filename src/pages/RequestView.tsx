import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, collection, query, orderBy, getDocs, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { PurchaseRequest, STATUS_ORDER, PurchaseRequestHistory } from '../types';
import { useSettingsStore } from '../store/settingsStore';
import { Printer, Edit, ArrowLeft, Camera, Clock, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { logHistory } from '../lib/history';
import { generatePurchaseRequestPDF } from '../lib/pdfGenerator';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

export default function RequestView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings, fetchSettings } = useSettingsStore();
  const [request, setRequest] = useState<PurchaseRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<PurchaseRequestHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handlePrint = () => {
    if (request) {
      generatePurchaseRequestPDF(request, settings);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!request || !id) return;
    setIsDeleting(true);
    try {
      // Delete history
      const histQ = query(collection(db, `purchaseRequests/${id}/history`));
      const histSnap = await getDocs(histQ);
      for (const histDoc of histSnap.docs) {
        await deleteDoc(doc(db, `purchaseRequests/${id}/history`, histDoc.id));
      }
      
      // Delete main document
      await deleteDoc(doc(db, 'purchaseRequests', id));
      
      navigate('/requests');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `purchaseRequests/${id}`);
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    const loadRequest = async () => {
      try {
        if (id) {
          const docRef = doc(db, 'purchaseRequests', id);
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            setRequest(snap.data() as PurchaseRequest);
          }
          const histQ = query(collection(db, `purchaseRequests/${id}/history`), orderBy('changedAt', 'desc'));
          const histSnap = await getDocs(histQ);
          setHistory(histSnap.docs.map(d => ({ id: d.id, ...d.data() } as PurchaseRequestHistory)));
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadRequest();
  }, [id, fetchSettings]);

  const updateStatus = async (newStatus: PurchaseRequest['status'], dateField?: keyof PurchaseRequest) => {
    if (!id || !request || newStatus === request.status) return;
    try {
      const oldStatus = request.status;
      const updates: any = { status: newStatus, statusUpdatedAt: Date.now() };
      if (dateField) {
        updates[dateField] = Date.now();
      }
      await updateDoc(doc(db, 'purchaseRequests', id), updates);
      setRequest({ ...request, ...updates });
      await logHistory(id, oldStatus, newStatus, dateField ? `Changement lié à: ${dateField}` : undefined);
      
      const histQ = query(collection(db, `purchaseRequests/${id}/history`), orderBy('changedAt', 'desc'));
      const histSnap = await getDocs(histQ);
      setHistory(histSnap.docs.map(d => ({ id: d.id, ...d.data() } as PurchaseRequestHistory)));
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `purchaseRequests/${id}`);
    }
  };

  const handleWhatsApp = () => {
    if (!request) return;
    const itemsList = request.items.map(item => `- ${item.quantityRequested}x ${item.itemName}`).join('\n');
    const text = `*Demande d'Achat ${request.requestNumber}*\n` +
      `*Demandeur :* ${request.requesterName}\n` +
      `*Service :* ${request.unitName || 'N/A'}\n` +
      `*Objet :* ${request.globalPurpose}\n\n` +
      `*Articles (${request.items.length}) :*\n${itemsList}\n\n` +
      `*Fournisseur suggéré :* ${request.supplierName || 'Aucun'}`;
      
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    if (request.status !== 'Achetée') {
      updateStatus('Envoyée', 'whatsappSendDate');
    } else {
      updateStatus('Achetée', 'whatsappSendDate');
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Chargement...</div>;
  if (!request) return <div className="p-8 text-red-500 text-sm">Demande introuvable.</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-20 print:max-w-none print:m-0 print:p-0 print:space-y-0">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white p-3 rounded-lg shadow-sm border border-slate-200 gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/requests')} className="text-slate-500 hover:text-slate-900 border p-1.5 rounded bg-slate-50 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex gap-4 items-center">
            <div>
              <h1 className="text-lg font-bold text-slate-800 leading-tight">{request.requestNumber}</h1>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{request.status}</div>
            </div>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setShowHistory(!showHistory)} className="px-2 py-1 flex items-center gap-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded text-xs font-semibold transition-colors">
            <Clock className="w-3.5 h-3.5" /> Historique
          </button>
          
          <button onClick={() => navigate(`/requests/${id}/edit`)} className="px-2 py-1 flex items-center gap-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded text-xs font-semibold transition-colors">
            <Edit className="w-3.5 h-3.5" /> Modifier
          </button>
          
          <button onClick={() => handlePrint()} className="px-2 py-1 flex items-center gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm rounded text-xs font-semibold transition-colors">
            <Printer className="w-3.5 h-3.5" /> Imprimer
          </button>

          <button onClick={() => handleWhatsApp()} className="px-2 py-1 flex items-center gap-1.5 bg-pink-100 text-pink-700 hover:bg-pink-200 border border-pink-200 rounded text-xs font-semibold transition-colors">
            <Camera className="w-3.5 h-3.5" /> WhatsApp
          </button>

          <button onClick={() => setShowDeleteModal(true)} className="px-2 py-1 flex items-center gap-1.5 bg-rose-100 text-rose-700 hover:bg-rose-200 border border-rose-200 rounded text-xs font-semibold transition-colors ml-2">
            <Trash2 className="w-3.5 h-3.5" /> Supprimer
          </button>
        </div>
      </div>

      {showHistory && (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 print:hidden text-sm">
          <h3 className="font-bold border-b border-slate-100 pb-2 mb-3">Historique des statuts</h3>
          <div className="space-y-3">
            {history.map(h => (
              <div key={h.id} className="flex gap-4 items-start pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                <div className="w-32 text-xs text-slate-500 font-mono mt-0.5">{format(new Date(h.changedAt), 'dd/MM/yyyy HH:mm')}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {h.oldStatus && <span className="line-through text-slate-400 text-xs">{h.oldStatus}</span>}
                    {h.oldStatus && <span className="text-slate-300">→</span>}
                    <span className="font-bold text-slate-800 text-xs bg-slate-100 px-2 py-0.5 rounded">{h.newStatus}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 uppercase">Par: {h.changedBy}</div>
                  {h.note && <div className="text-xs text-slate-600 mt-1 italic">Note: {h.note}</div>}
                </div>
              </div>
            ))}
            {history.length === 0 && <div className="text-slate-500 text-xs">Aucun historique disponible.</div>}
          </div>
        </div>
      )}

      <div className="bg-white mt-6 rounded-lg shadow-sm border border-slate-200 overflow-hidden print:hidden">
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Détails de la demande</h3>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Date:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.requestDate} {request.requestTime && `à ${request.requestTime}`}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Service:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.unitName || 'Non spécifié'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Demandeur:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.requesterName || 'Non spécifié'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Lieu de livraison:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.deliveryLocation || 'Non spécifié'}</span>
                  </div>
                  {request.deliveryDate && (
                     <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Délai souhaité:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{new Date(request.deliveryDate).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Informations Fournisseur</h3>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Fournisseur:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.supplierName || 'Non spécifié'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Contact:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.supplierContact || 'Non spécifié'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-medium">Responsable:</span>
                    <span className="col-span-2 text-slate-800 font-semibold">{request.responsiblePerson || 'Non spécifié'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Objet de la demande</h3>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
               <p className="text-slate-800 font-medium whitespace-pre-wrap">{request.globalPurpose}</p>
               {request.comments && (
                 <div className="mt-3 pt-3 border-t border-slate-200">
                   <p className="text-slate-600 text-sm italic">{request.comments}</p>
                 </div>
               )}
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Articles demandés ({request.items.length})</h3>
            <div className="border border-slate-200 rounded-lg overflow-hidden md:overflow-x-visible overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3 border-b border-slate-200">N°</th>
                    <th className="px-4 py-3 border-b border-slate-200">Désignation</th>
                    <th className="px-4 py-3 border-b border-slate-200">Unité</th>
                    <th className="px-4 py-3 border-b border-slate-200 text-center">Stock</th>
                    <th className="px-4 py-3 border-b border-slate-200 text-center">Cons/Mois</th>
                    <th className="px-4 py-3 border-b border-slate-200 text-center text-indigo-600 font-bold">Qté Dem.</th>
                    <th className="px-4 py-3 border-b border-slate-200">Observations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {request.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-600">{item.lineNumber}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">{item.itemName}</td>
                      <td className="px-4 py-3 text-slate-600">{item.unitMeasure || '-'}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{item.availableStock !== undefined && item.availableStock !== null && item.availableStock !== '' ? item.availableStock : '-'}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{item.monthlyConsumption !== undefined && item.monthlyConsumption !== null && item.monthlyConsumption !== '' ? item.monthlyConsumption : '-'}</td>
                      <td className="px-4 py-3 text-center font-black text-indigo-600 text-base">{item.quantityRequested}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs italic">{item.observation || '-'}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50">
                    <td colSpan={5} className="px-4 py-3 text-right font-bold text-slate-600">TOTAL ARTICLES</td>
                    <td className="px-4 py-3 text-center font-black text-indigo-700 text-lg">
                      {request.items.reduce((acc, item) => acc + (item.quantityRequested || 0), 0)}
                    </td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          {request.purchaseMotivation && request.purchaseMotivation.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Motifs d'achat</h3>
              <div className="flex flex-wrap gap-2">
                {request.purchaseMotivation.map((mot, idx) => (
                  <span key={idx} className="bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1.5 rounded-full text-xs font-semibold">
                    {mot}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      <ConfirmDeleteModal 
        isOpen={showDeleteModal}
        request={request}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
}
