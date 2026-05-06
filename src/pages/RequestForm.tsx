import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc, collection, setDoc, query, getDocs, orderBy, limit, runTransaction } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { PurchaseRequest, PurchaseRequestItem, STATUS_ORDER, PURCHASE_MOTIVATIONS } from '../types';
import { generateRequestNumber } from '../lib/utils';
import { Trash2, Plus, ArrowLeft, Save } from 'lucide-react';
import { format } from 'date-fns';

export default function RequestForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<Partial<PurchaseRequest>>({
    requestDate: format(new Date(), 'yyyy-MM-dd'),
    requestTime: format(new Date(), 'HH:mm'),
    status: 'Brouillon',
    items: [],
    purchaseMotivation: [],
    isLate: false
  });

  useEffect(() => {
    async function loadData() {
      try {
        if (id) {
          const docRef = doc(db, 'purchaseRequests', id);
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            setFormData(snap.data() as PurchaseRequest);
          } else {
            setError("Demande introuvable");
          }
        } else {
          // New request: number will be generated on save
          setFormData(prev => ({
            ...prev,
            requestNumber: '',
            requesterName: auth.currentUser?.displayName || auth.currentUser?.email || ''
          }));
        }
      } catch (err) {
        console.error(err);
        setError("Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleMotivationToggle = (motivation: string) => {
    setFormData(prev => {
      const isSelected = prev.purchaseMotivation?.includes(motivation);
      const newMots = isSelected 
        ? prev.purchaseMotivation?.filter(m => m !== motivation)
        : [...(prev.purchaseMotivation || []), motivation];
      return { ...prev, purchaseMotivation: newMots };
    });
  };

  const addItem = () => {
    setFormData(prev => {
      const items = prev.items || [];
      const newItem: PurchaseRequestItem = {
        lineNumber: items.length + 1,
        itemName: '',
        unitMeasure: 'U',
        quantityRequested: 1,
        quantityPurchased: 0,
        remainingQuantity: 1,
        lineStatus: 'Non acheté'
      };
      return { ...prev, items: [...items, newItem] };
    });
  };

  const updateItem = (index: number, field: keyof PurchaseRequestItem, value: any) => {
    setFormData(prev => {
      const newItems = [...(prev.items || [])];
      newItems[index] = { ...newItems[index], [field]: value };
      
      // Auto-update derived values
      if (field === 'quantityRequested') {
         const req = newItems[index].quantityRequested || 0;
         const pur = newItems[index].quantityPurchased || 0;
         newItems[index].remainingQuantity = Math.max(0, req - pur);
      }
      return { ...prev, items: newItems };
    });
  };

  const removeItem = (index: number) => {
    setFormData(prev => {
      const newItems = [...(prev.items || [])];
      newItems.splice(index, 1);
      // Re-assign line numbers
      newItems.forEach((item, i) => item.lineNumber = i + 1);
      return { ...prev, items: newItems };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.globalPurpose) {
      setError("Veuillez remplir les champs obligatoires (Objet).");
      return;
    }
    if (!formData.items || formData.items.length === 0) {
      setError("La demande doit contenir au moins un article.");
      return;
    }

    setSaving(true);
    setError('');

    try {
      const now = Date.now();
      const docId = id || doc(collection(db, 'purchaseRequests')).id; // generate ID if new
      // Clean undefined values from items since Firestore doesn't support them
      const cleanItems = (formData.items || []).map(item => {
        const cleanItem: any = {};
        Object.entries(item).forEach(([key, value]) => {
          if (value !== undefined) {
             cleanItem[key] = value;
          }
        });
        return cleanItem;
      });

      const dataToSave: any = {
        ...formData,
        items: cleanItems,
        updatedAt: now,
      };
      
      const cleanDataToSave = JSON.parse(JSON.stringify(dataToSave));

      if (!id) {
        cleanDataToSave.createdAt = now;
        cleanDataToSave.createdBy = auth.currentUser?.uid;
        cleanDataToSave.statusUpdatedAt = now;

        const currentYear = new Date().getFullYear();
        const counterRef = doc(db, 'counters', `requests_${currentYear}`);

        await runTransaction(db, async (transaction) => {
          const counterDoc = await transaction.get(counterRef);
          let newCount = 1;
          if (counterDoc.exists()) {
            newCount = (counterDoc.data().count || 0) + 1;
          }
          
          transaction.set(counterRef, { count: newCount }, { merge: true });
          
          cleanDataToSave.requestNumber = generateRequestNumber(newCount - 1, currentYear);
          
          transaction.set(doc(db, 'purchaseRequests', docId), cleanDataToSave, { merge: true });
        });
      } else {
        // Track status changes ideally... omitted here for simplicity
        if (cleanDataToSave.status !== formData.status) { // need original status to check, simplify
          cleanDataToSave.statusUpdatedAt = now;
        }
        await setDoc(doc(db, 'purchaseRequests', docId), cleanDataToSave, { merge: true });
      }

      navigate('/requests');
    } catch (err) {
      console.error(err);
      setError("Erreur lors de l'enregistrement");
      setSaving(false);
      handleFirestoreError(err, OperationType.WRITE, 'purchaseRequests');
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Chargement...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => navigate(-1)} className="flex items-center text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors uppercase tracking-wider">
          <ArrowLeft className="w-4 h-4 mr-1" /> Retour
        </button>
        <h1 className="text-xl font-bold text-slate-800">
          {id ? `Modifier DA : ${formData.requestNumber}` : 'Nouvelle Demande d\'Achat'}
        </h1>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-3 rounded text-sm font-medium border border-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Block 1: Gen Info */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-3 border-b border-slate-100 pb-2">Informations Générales</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">N° de demande</label>
              <input type="text" disabled value={formData.requestNumber || 'Généré à l\'enregistrement'} className="w-full rounded bg-slate-50 text-slate-500 p-1.5 border border-slate-200 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Date</label>
              <input type="date" name="requestDate" required value={formData.requestDate || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Heure</label>
              <input type="time" name="requestTime" required value={formData.requestTime || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Statut *</label>
              <div className="w-full rounded p-1.5 border border-slate-200 text-sm bg-slate-50 text-slate-500 font-bold uppercase">
                {formData.status || 'Brouillon'}
              </div>
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Objet / Motif de la demande *</label>
              <input type="text" name="globalPurpose" required value={formData.globalPurpose || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Demandeur</label>
              <input type="text" name="requesterName" required value={formData.requesterName || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Unité / Service</label>
              <input type="text" name="unitName" value={formData.unitName || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
          </div>
        </div>

        {/* Block: Logistics & Dates */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-3 border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">Logistique et Suivi</h2>
            <div className="flex items-center">
              <input type="checkbox" id="late-check" checked={formData.isLate || false} onChange={e => setFormData(p => ({...p, isLate: e.target.checked}))} className="h-3.5 w-3.5 rounded border-slate-300 text-red-600 focus:ring-red-500" />
              <label htmlFor="late-check" className="ml-1.5 text-[10px] font-bold uppercase tracking-wider text-red-600 cursor-pointer">Marquer en retard</label>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Date Livraison Espérée</label>
              <input type="date" name="deliveryDate" value={formData.deliveryDate || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Lieu de livraison</label>
              <input type="text" name="deliveryLocation" value={formData.deliveryLocation || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Responsable achat</label>
              <input type="text" name="responsiblePerson" value={formData.responsiblePerson || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Fournisseur</label>
              <input type="text" name="supplierName" value={formData.supplierName || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Contact Fournisseur</label>
              <input type="text" name="supplierContact" value={formData.supplierContact || ''} onChange={handleInputChange} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
            </div>
          </div>
        </div>

        {/* Block: Items */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-3 border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">Articles / Lignes</h2>
            <button type="button" onClick={addItem} className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded flex items-center transition-colors">
              <Plus className="w-3 h-3 mr-1"/> Ajouter ligne
            </button>
          </div>
          
          <div className="space-y-2">
            {(!formData.items || formData.items.length === 0) && (
              <div className="text-center text-slate-500 py-4 italic text-xs">Veuillez ajouter des articles.</div>
            )}
            {formData.items?.map((item, index) => (
              <div key={index} className="flex gap-2 items-center bg-slate-50/50 p-2 rounded border border-slate-100 hover:border-slate-200 transition-colors">
                <div className="w-6 text-center font-mono text-[10px] text-slate-400 font-bold">{index + 1}</div>
                <div className="flex-1">
                  <input type="text" required placeholder="Désignation" value={item.itemName} onChange={e => updateItem(index, 'itemName', e.target.value)} className="w-full rounded p-1 border border-slate-200 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div className="w-16">
                  <input type="text" placeholder="Unité" value={item.unitMeasure} onChange={e => updateItem(index, 'unitMeasure', e.target.value)} title="Unité de mesure" className="w-full rounded p-1 border border-slate-200 text-sm text-center focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div className="w-20">
                  <input type="number" step="0.01" placeholder="Stock" value={item.availableStock !== undefined ? item.availableStock : ''} onChange={e => updateItem(index, 'availableStock', e.target.value ? parseFloat(e.target.value) : undefined)} title="Stock disponible" className="w-full rounded p-1 border border-slate-200 text-sm text-right font-mono focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div className="w-20">
                  <input type="number" step="0.01" placeholder="Cons/M" value={item.monthlyConsumption !== undefined ? item.monthlyConsumption : ''} onChange={e => updateItem(index, 'monthlyConsumption', e.target.value ? parseFloat(e.target.value) : undefined)} title="Consommation mensuelle" className="w-full rounded p-1 border border-slate-200 text-sm text-right font-mono focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div className="w-20">
                  <input type="number" step="0.01" required placeholder="Qté Dem" value={item.quantityRequested} onChange={e => updateItem(index, 'quantityRequested', parseFloat(e.target.value))} title="Quantité demandée" className="w-full rounded p-1 border border-slate-200 text-sm text-right font-mono focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <div className="flex-1">
                  <input type="text" placeholder="Observation" value={item.observation || ''} onChange={e => updateItem(index, 'observation', e.target.value)} className="w-full rounded p-1 border border-slate-200 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                </div>
                <button type="button" onClick={() => removeItem(index)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Supprimer la ligne">
                  <Trash2 className="w-4 h-4"/>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Block: Motivation & Comments */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-3 border-b border-slate-100 pb-2">Motif d'achat & Observations</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">Sélectionnez le(s) motif(s)</label>
              <div className="grid grid-cols-2 gap-2">
                {PURCHASE_MOTIVATIONS.map(mot => (
                  <label key={mot} className="flex items-start space-x-2 cursor-pointer group">
                    <input type="checkbox" checked={formData.purchaseMotivation?.includes(mot) || false} onChange={() => handleMotivationToggle(mot)} className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                    <span className="text-xs text-slate-600 group-hover:text-slate-900">{mot}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Observations générales (visibles sur PDF)</label>
                <textarea name="comments" value={formData.comments || ''} onChange={handleInputChange} rows={2} className="w-full rounded p-1.5 border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-amber-600 mb-1">Notes internes (invisibles sur PDF)</label>
                <textarea name="internalNotes" value={formData.internalNotes || ''} onChange={handleInputChange} rows={2} className="w-full rounded p-1.5 border border-amber-200 bg-amber-50 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 rounded text-sm font-semibold text-slate-600 hover:bg-slate-200 bg-slate-100 transition-colors">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded text-sm font-semibold shadow-sm transition-colors disabled:opacity-50">
            <Save className="w-4 h-4"/>
            <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
