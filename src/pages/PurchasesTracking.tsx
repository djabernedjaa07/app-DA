import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { PurchaseRequest } from '../types';
import { ShoppingCart, Save, Filter, Clock, Printer, AlertTriangle, CheckCircle, XCircle, Info, X } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import { useSettingsStore } from '../store/settingsStore';
import { generateTrackingPDF } from '../lib/pdfGenerator';

export default function PurchasesTracking() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const { settings, fetchSettings } = useSettingsStore();
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [resteFilter, setResteFilter] = useState(true);

  const [edits, setEdits] = useState<Record<string, { quantityPurchased?: number; lineStatus?: string }>>({});

  useEffect(() => {
    fetchSettings();
    const q = query(collection(db, 'purchaseRequests'), orderBy('createdAt', 'desc'));
    
    return onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => {
        const itemData = doc.data();
        
        // Migrate legacy statuses
        let changed = false;
        if (itemData.items) {
          itemData.items.forEach((i: any) => {
            if (i.lineStatus === 'Complète') { i.lineStatus = 'Totalement acheté'; changed = true; }
            if (i.lineStatus === 'Non achetée') { i.lineStatus = 'Non acheté'; changed = true; }
            if (i.lineStatus === 'Partielle') { i.lineStatus = 'Partiellement acheté'; changed = true; }
          });
        }
        
        return {
          id: doc.id,
          ...itemData
        };
      }) as PurchaseRequest[];
      
      // Filter out Brouillon for tracking
      const trackable = data.filter(r => !['Brouillon'].includes(r.status));
      setRequests(trackable);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'purchaseRequests');
    });
  }, []);

  const handleUpdateItem = (rowId: string, field: 'quantityPurchased' | 'lineStatus', value: any) => {
    setEdits(prev => {
      const current = prev[rowId] || {};
      return {
        ...prev,
        [rowId]: {
          ...current,
          [field]: value
        }
      };
    });
  };

  const handleSaveLine = async (row: any) => {
    setSavingId(row.id);
    try {
      const edit = edits[row.id];
      if (!edit) {
        setSavingId(null);
        return;
      }
      
      const reqDoc = doc(db, 'purchaseRequests', row.requestId);
      const newItems = [...row.request.items];
      const itemToUpdate = newItems[row.itemIndex];
      
      let itemChanged = false;
      if (edit.quantityPurchased !== undefined && edit.quantityPurchased !== itemToUpdate.quantityPurchased) {
         itemToUpdate.quantityPurchased = Math.max(0, edit.quantityPurchased);
         itemChanged = true;
      }
      
      if (edit.lineStatus !== undefined && edit.lineStatus !== itemToUpdate.lineStatus) {
         itemToUpdate.lineStatus = edit.lineStatus as any;
         itemChanged = true;
         
         if (edit.lineStatus !== 'Non acheté' && !itemToUpdate.purchaseDate) {
            itemToUpdate.purchaseDate = Date.now();
         } else if (edit.lineStatus === 'Non acheté') {
            delete itemToUpdate.purchaseDate;
         }
      }

      if (!itemChanged) {
        setSavingId(null);
        return;
      }

      // Clean undefined values from all items to be safe
      const cleanItems = newItems.map(item => {
        const cleanItem: any = {};
        Object.keys(item).forEach(k => {
           if ((item as any)[k] !== undefined) cleanItem[k] = (item as any)[k];
        });
        return cleanItem;
      });

      await updateDoc(reqDoc, {
        items: cleanItems
      });
      
      setEdits(prev => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
      
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `purchaseRequests/${row.requestId}`);
    } finally {
      setSavingId(null);
    }
  };

  const topDelays = useMemo(() => {
    return requests.map(req => {
      const totalReq = req.items.length;
      const unpurchasedCount = req.items.filter(i => i.lineStatus !== 'Totalement acheté' && i.lineStatus !== 'Complète').length;
      const duration = differenceInDays(new Date(), new Date(req.requestDate));
      
      return {
        ...req,
        totalReq,
        unpurchasedCount,
        duration
      };
    })
    .filter(r => r.unpurchasedCount > 0)
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 3);
  }, [requests]);

  const flatItems = useMemo(() => {
    const items: any[] = [];
    requests.forEach(req => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return;
      if (dateFilter && !req.requestDate.startsWith(dateFilter)) return;
      
      req.items.forEach((item, idx) => {
        if (resteFilter && (item.lineStatus === 'Totalement acheté' || item.lineStatus === 'Complète')) return;
        
        items.push({
          id: `${req.id}-${idx}`,
          requestId: req.id,
          requestNumber: req.requestNumber,
          requestDate: req.requestDate,
          requestStatus: req.status,
          itemIndex: idx,
          item,
          request: req
        });
      });
    });
    return items;
  }, [requests, statusFilter, dateFilter, resteFilter]);

  const getLineStatusColor = (status: string) => {
    if (status === 'Totalement acheté' || status === 'Complète') return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (status === 'Partiellement acheté' || status === 'Partielle') return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-rose-600 bg-rose-50 border-rose-200';
  };

  const getGlobalStatusBadge = (status: string) => {
    if (status === 'Achetée') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (status === 'Envoyée') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Chargement du suivi...</div>;
  }

  return (
    <div className="flex flex-col gap-6 h-full overflow-hidden print:overflow-visible print:bg-white print:p-0 print:m-0">
      
      {/* Top Section: Delays */}
      {topDelays.length > 0 && (
        <div className="shrink-0 bg-white border border-rose-200 rounded-lg shadow-sm p-4 print:hidden">
          <div className="flex items-center gap-2 mb-3 text-rose-700">
            <Clock className="w-5 h-5" />
            <h2 className="font-bold text-sm uppercase">Demandes les plus anciennes (Non totalement achetées)</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {topDelays.map(req => (
              <div key={req.id} className="bg-rose-50 border border-rose-100 px-3 py-2 rounded flex flex-col gap-1 min-w-[200px]">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 text-sm">{req.requestNumber}</span>
                  <span className="text-xs font-black text-rose-700">{req.duration} jours</span>
                </div>
                <div className="text-xs text-slate-600">
                  <span className="font-bold">{req.unpurchasedCount}</span> / {req.totalReq} articles à acheter
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0 bg-white border border-slate-200 rounded-lg shadow-sm print:border-none print:shadow-none print:overflow-visible">
        
        {/* Header & Filters */}
        <div className="p-4 border-b border-slate-100 shrink-0 print:hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <ShoppingCart className="w-6 h-6 text-indigo-500" />
              <h1 className="text-xl font-bold text-slate-800">Suivi des Achats</h1>
            </div>
            <button 
              onClick={() => generateTrackingPDF(flatItems, settings, { status: statusFilter, date: dateFilter, resteOnly: resteFilter })}
              className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded font-bold text-sm hover:bg-slate-700 transition"
            >
              <Printer className="w-4 h-4" />
              Imprimer le Suivi
            </button>
          </div>
          
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold uppercase text-slate-600">Filtres</span>
            </div>
            
            <select
              className="text-sm border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tous les statuts</option>
              <option value="Envoyée">Envoyée</option>
              <option value="Achetée">Achetée</option>
            </select>

            <input
              type="date"
              className="text-sm border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />

            <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-md border border-slate-200">
              <input
                type="checkbox"
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                checked={resteFilter}
                onChange={(e) => setResteFilter(e.target.checked)}
              />
              <span className="text-sm font-semibold text-slate-700">Achats incomplets uniquement</span>
            </label>
          </div>
        </div>

        {/* Print Header */}
        <div className="hidden print:block pb-6 mb-4 border-b-2 border-black">
          <h1 className="text-2xl font-black uppercase text-center tracking-wider">État de Suivi des Achats</h1>
          <p className="text-center font-bold text-sm mt-3">Date d'édition : {format(new Date(), 'dd/MM/yyyy')}</p>
          {(statusFilter !== 'all' || dateFilter || resteFilter) && (
            <p className="text-center text-xs mt-2 italic">
              Filtres appliqués : 
              {statusFilter !== 'all' ? ` Statut: ${statusFilter}` : ''}
              {dateFilter ? ` | Date: ${format(new Date(dateFilter), 'dd/MM/yyyy')}` : ''}
              {resteFilter ? ' | Achats incomplets uniquement' : ''}
            </p>
          )}
        </div>

        {/* Master Table */}
        <div className="flex-1 overflow-auto print:overflow-visible">
          <table className="w-full text-left text-sm whitespace-nowrap print:whitespace-normal print:text-xs print:border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm border-b border-slate-200 print:static print:bg-gray-100">
              <tr className="text-[11px] uppercase text-slate-500 tracking-wide font-semibold print:text-black">
                <th className="py-3 px-3 print:border print:border-black print:py-2">N° Demande</th>
                <th className="py-3 px-3 print:border print:border-black print:py-2">Désignation</th>
                <th className="py-3 px-3 text-center print:border print:border-black print:py-2 w-24">Qté Dem.</th>
                <th className="py-3 px-3 text-center print:border print:border-black print:py-2 w-48">Statut Ligne</th>
                <th className="py-3 px-3 text-center print:border print:border-black print:py-2 w-24 bg-indigo-50/50 print:bg-transparent">Qté Reçue</th>
                <th className="py-3 px-3 text-center print:hidden w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 print:divide-y-0 text-slate-700">
              {flatItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 italic print:border print:border-black">
                    Aucun article correspondant.
                  </td>
                </tr>
              ) : (
                flatItems.map(row => {
                  const editData = edits[row.id] || {};
                  const currentPurchased = editData.quantityPurchased !== undefined ? editData.quantityPurchased : (row.item.quantityPurchased ?? 0);
                  const currentLineStatus = editData.lineStatus !== undefined ? editData.lineStatus : (row.item.lineStatus || 'Non acheté');

                  const hasUnsavedEdits = edits[row.id] !== undefined;
                  
                  return (
                    <tr 
                      key={row.id} 
                      className={`hover:bg-indigo-50/60 transition-colors cursor-pointer print:hover:bg-transparent ${hasUnsavedEdits ? 'bg-amber-50/30' : ''}`}
                      onClick={() => setSelectedItem(row)}
                    >
                      <td className="py-3 px-3 font-bold text-slate-800 print:border print:border-black">{row.requestNumber}</td>
                      <td className="py-3 px-3 font-medium print:border print:border-black whitespace-normal break-words max-w-[250px] print:max-w-none hover:text-indigo-600">
                        {row.item.itemName}
                        <Info className="inline-block ml-2 w-3.5 h-3.5 text-slate-400 print:hidden" />
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-600 print:border print:border-black print:text-black">{row.item.quantityRequested}</td>
                      <td className="py-2 px-3 text-center print:border print:border-black" onClick={(e) => e.stopPropagation()}>
                         <select 
                            className={`w-full text-center border rounded px-1 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 print:hidden ${getLineStatusColor(currentLineStatus)}`}
                            value={currentLineStatus}
                            onChange={(e) => handleUpdateItem(row.id, 'lineStatus', e.target.value)}
                         >
                            <option value="Non acheté">Non acheté</option>
                            <option value="Partiellement acheté">Partiellement acheté</option>
                            <option value="Totalement acheté">Totalement acheté</option>
                         </select>
                         <div className="hidden print:flex items-center justify-center gap-1.5 rounded text-[10px] font-bold uppercase p-0 text-black">
                           {currentLineStatus === 'Totalement acheté' || currentLineStatus === 'Complète' ? <CheckCircle className="w-3 h-3 print:hidden" /> : null}
                           {currentLineStatus === 'Partiellement acheté' || currentLineStatus === 'Partielle' ? <AlertTriangle className="w-3 h-3 print:hidden" /> : null}
                           {currentLineStatus === 'Non acheté' || currentLineStatus === 'Non achetée' ? <XCircle className="w-3 h-3 print:hidden" /> : null}
                           {currentLineStatus}
                         </div>
                      </td>
                      <td className="py-2 px-3 text-center bg-indigo-50/30 print:bg-transparent print:border print:border-black" onClick={(e) => e.stopPropagation()}>
                         <input 
                            type="number"
                            className="w-20 text-center border border-slate-300 rounded px-2 py-1 text-sm font-bold text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 print:hidden"
                            value={currentPurchased}
                            min="0"
                            onChange={(e) => handleUpdateItem(row.id, 'quantityPurchased', parseInt(e.target.value) || 0)}
                         />
                         <span className="hidden print:inline font-bold text-sm">
                           {currentPurchased > 0 ? currentPurchased : '-'}
                         </span>
                      </td>
                      <td className="py-2 px-3 text-center print:hidden" onClick={(e) => e.stopPropagation()}>
                        <button 
                          onClick={() => handleSaveLine(row)}
                          disabled={savingId === row.id || !hasUnsavedEdits}
                          className={`flex mx-auto items-center gap-2 px-3 py-1.5 rounded text-xs font-bold transition-colors ${hasUnsavedEdits ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                          title="Enregistrer les modifications pour cette ligne"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingId === row.id ? '...' : (hasUnsavedEdits ? 'Sauvegarder' : 'À jour')}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <Info className="w-5 h-5 text-indigo-500" />
                Détail de l'article
              </h3>
              <button 
                onClick={() => setSelectedItem(null)}
                className="text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <span className="block text-xs uppercase text-slate-500 font-bold mb-1">Désignation</span>
                  <span className="font-medium text-slate-900 text-base">{selectedItem.item.itemName}</span>
                </div>
                
                <div>
                  <span className="block text-xs uppercase text-slate-500 font-bold mb-1">Unité</span>
                  <span className="font-medium">{selectedItem.item.unitMeasure || '-'}</span>
                </div>
                <div>
                  <span className="block text-xs uppercase text-slate-500 font-bold mb-1">Statut</span>
                  <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getLineStatusColor(selectedItem.item.lineStatus || 'Non acheté')}`}>
                    {selectedItem.item.lineStatus || 'Non acheté'}
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 col-span-2 flex justify-between">
                  <div>
                    <span className="block text-xs uppercase text-slate-500 font-bold mb-1">Qté Demandée</span>
                    <span className="font-black text-lg">{selectedItem.item.quantityRequested}</span>
                  </div>
                  <div>
                    <span className="block text-xs uppercase text-slate-500 font-bold mb-1">Qté Reçue</span>
                    <span className="font-black text-lg text-indigo-600">{selectedItem.item.quantityPurchased ?? 0}</span>
                  </div>
                </div>

                <div>
                  <span className="block text-xs uppercase text-slate-500 font-bold mb-1">N° Demande</span>
                  <span className="font-bold">{selectedItem.requestNumber}</span>
                </div>
                <div>
                  <span className="block text-xs uppercase text-slate-500 font-bold mb-1">Création</span>
                  <span className="font-medium">{selectedItem.requestDate}</span>
                </div>
                
                <div className="col-span-2 border-t border-slate-100 pt-4 mt-2">
                  <span className="block text-xs uppercase text-slate-500 font-bold mb-2">Historique d'achat</span>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Date d'envoi WhatsApp :</span>
                      <span className="font-medium">{selectedItem.request.whatsappSendDate ? format(new Date(selectedItem.request.whatsappSendDate), 'dd/MM/yyyy HH:mm') : 'Non envoyée'}</span>
                    </div>
                    
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Date d'achat (mise à jour) :</span>
                      <span className="font-medium">
                        {selectedItem.item.purchaseDate 
                          ? format(new Date(selectedItem.item.purchaseDate), 'dd/MM/yyyy HH:mm') 
                          : 'Aucun paiement renseigné'}
                      </span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
            <div className="bg-slate-50 p-4 border-t border-slate-100 mt-auto flex justify-end">
               <button 
                  onClick={() => setSelectedItem(null)}
                  className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded font-bold text-sm hover:bg-slate-50 transition"
                >
                  Fermer
                </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
