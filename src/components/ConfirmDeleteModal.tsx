import React from 'react';
import { Trash2, X } from 'lucide-react';
import { PurchaseRequest } from '../types';

interface ConfirmDeleteModalProps {
  request: PurchaseRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
}

export default function ConfirmDeleteModal({ request, isOpen, onClose, onConfirm, isDeleting }: ConfirmDeleteModalProps) {
  if (!isOpen || !request) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100 bg-rose-50/50 text-rose-900">
          <div className="flex items-center gap-3">
            <div className="bg-rose-100 p-2 rounded-full text-rose-600">
              <Trash2 className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Voulez-vous vraiment supprimer cette demande ?</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-rose-200/50 rounded-full transition-colors text-rose-700" disabled={isDeleting}>
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <p className="text-amber-800 font-medium">
              <strong className="font-bold uppercase mr-1 text-amber-900">Avertissement :</strong> 
              Cette action supprimera définitivement la demande ainsi que toutes ses lignes et données associées. Elle est irréversible.
            </p>
          </div>

          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Informations de la demande</h3>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-2 gap-4 mb-6 text-sm">
            <div>
              <span className="block text-slate-500 mb-1">N° de demande</span>
              <span className="font-bold text-slate-800">{request.requestNumber}</span>
            </div>
            <div>
              <span className="block text-slate-500 mb-1">Date</span>
              <span className="font-bold text-slate-800">{request.requestDate} {request.requestTime && `à ${request.requestTime}`}</span>
            </div>
            <div>
              <span className="block text-slate-500 mb-1">Statut</span>
              <span className="font-bold text-slate-800 uppercase">{request.status}</span>
            </div>
            <div>
              <span className="block text-slate-500 mb-1">Service / Demandeur</span>
              <span className="font-bold text-slate-800">{request.unitName || '-'} / {request.requesterName || '-'}</span>
            </div>
          </div>

          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Articles concernés ({request.items.length})</h3>
          <div className="border border-slate-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="px-4 py-2 border-b border-slate-200">N°</th>
                  <th className="px-4 py-2 border-b border-slate-200">Désignation</th>
                  <th className="px-4 py-2 border-b border-slate-200 text-center">Quantité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {request.items.map((item, idx) => (
                  <tr key={idx} className="bg-white">
                    <td className="px-4 py-2 text-slate-500 w-12 text-center">{item.lineNumber}</td>
                    <td className="px-4 py-2 font-semibold text-slate-800">{item.itemName}</td>
                    <td className="px-4 py-2 text-center font-bold text-indigo-600">{item.quantityRequested} {item.unitMeasure}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 mt-auto">
          <button 
            onClick={onClose} 
            disabled={isDeleting}
            className="px-5 py-2.5 rounded-lg font-bold text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button 
            onClick={onConfirm} 
            disabled={isDeleting}
            className="px-5 py-2.5 rounded-lg font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isDeleting ? 'Suppression en cours...' : 'Confirmer la suppression'}
          </button>
        </div>
      </div>
    </div>
  );
}
