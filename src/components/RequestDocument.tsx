import React from 'react';
import { PurchaseRequest } from '../types';
import { CompanySettings } from '../types';

export const MOTIVES = [
  { title: 'Achats consommés', desc: '(Matières premières, articles de conditionnement, pièces de rechange, électricité, gaz/eau, quincaillerie, fournitures de bureau/informatique, carburant, pneumatiques, tenues de travail, autres)' },
  { title: 'Entretien et réparation', desc: '(Locaux, véhicules de service, autres)' },
  { title: 'Prestations avec contrat', desc: '(Nettoyage, gardiennage, ascenseur, fontaine d\'eau, équipements, assurances, autres)' },
  { title: 'Honoraires divers', desc: '(Avocat, traducteur, CAC, huissier, commissaire-priseur, autres)' },
  { title: 'Communication', desc: '(Flyers, photos, brochures, réseaux sociaux, événements, cadeaux clients)' },
  { title: 'Frais de restauration', desc: '(Réception, collation, restauration)' },
  { title: 'Transport et hébergement', desc: '(Billetterie, hébergement du personnel et enseignants)' }
];

interface RequestDocumentProps {
  request: PurchaseRequest;
  settings: CompanySettings | null;
}

export default function RequestDocument({ request, settings }: RequestDocumentProps) {
  const totalQty = request.items?.reduce((sum: number, item: any) => sum + (item.quantityRequested || 0), 0) || 0;

  return (
    <div className="bg-white mx-auto shadow-lg print:shadow-none print:m-0 print:p-0 font-sans p-8 sm:p-12 w-full" style={{ maxWidth: '210mm' }}>
      {/* Header Entreprise */}
      <div className="border-b-2 border-black pb-4 mb-8">
        <div className="flex flex-row justify-between items-center gap-6">
          <div className="flex-shrink-0">
            {settings?.logo && (
              <img src={settings.logo} alt="Logo" className="max-h-[85px] object-contain print:max-h-[85px]" />
            )}
          </div>
          
          <div className="flex-1 text-left">
            <h1 className="text-xl font-black uppercase tracking-widest leading-tight">
              {settings?.companyName || 'SPA EL FATH'}
            </h1>
            <p className="text-sm font-bold uppercase mt-1">Société Par Actions</p>
            
            <div className="mt-2 text-xs font-medium uppercase text-gray-800 space-y-1">
              <p>{settings?.address || 'ZONE INDUSTRIELLE ROUTE DE BISKRA BARIKA W. BATNA'}</p>
              <p>FAX : {settings?.fax || '(033) 382113'} | TEL : {settings?.phone || '(033) 3821 18'}</p>
            </div>
          </div>
          
          <div className="text-xs uppercase font-bold text-gray-800 space-y-1 text-left flex-shrink-0">
            <p>RC : {settings?.rc || '99 B 05/00-0222357'}</p>
            <p>NIF : {settings?.nif || '099905022235741'}</p>
            <p>NIS : {settings?.nis || '098405420070139'}</p>
            <p>TIN : {settings?.tin || '00051586'}</p>
          </div>
        </div>
      </div>

      {/* Titre Document */}
      <div className="text-center mb-10">
        <div className="inline-block border-2 border-black px-16 py-4 relative print:-webkit-print-color-adjust-exact print:bg-white">
          <span className="block text-sm font-bold text-gray-700 tracking-wider mb-2 uppercase">
            UNITE : {request.unitName || settings?.unitName || 'RECYCLAGE'}
          </span>
          <h2 className="text-2xl font-black uppercase tracking-widest">
            DEMANDE D'ACHAT
          </h2>
        </div>
        <p className="mt-4 text-base font-bold tracking-widest text-gray-800">
          N° {request.requestNumber}
        </p>
      </div>

      {/* Informations Générales */}
      <div className="grid grid-cols-2 gap-x-12 gap-y-4 mb-8 text-sm">
        <div className="space-y-3">
          <div className="flex">
            <span className="font-bold w-40 uppercase text-xs pt-0.5">Date :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">{request.requestDate} {request.requestTime && `à ${request.requestTime}`}</span>
          </div>
          <div className="flex">
            <span className="font-bold w-40 uppercase text-xs pt-0.5">Date de livraison :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">
              {request.deliveryDate ? new Date(request.deliveryDate).toLocaleDateString('fr-FR') : ''}
            </span>
          </div>
          <div className="flex">
            <span className="font-bold w-40 uppercase text-xs pt-0.5">Lieu livraison :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">{request.deliveryLocation || ''}</span>
          </div>
          <div className="flex">
            <span className="font-bold w-40 uppercase text-xs pt-0.5">Demandeur :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">{request.requesterName || ''}</span>
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex">
            <span className="font-bold w-48 uppercase text-xs pt-0.5">Fournisseur :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">{request.supplierName || ''}</span>
          </div>
          <div className="flex">
            <span className="font-bold w-48 uppercase text-xs pt-0.5">Contact frs :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">{request.supplierContact || ''}</span>
          </div>
          <div className="flex">
            <span className="font-bold w-48 uppercase text-xs pt-0.5">Responsable achat :</span>
            <span className="flex-1 border-b border-dotted border-gray-400 font-semibold">{request.responsiblePerson || ''}</span>
          </div>
        </div>
      </div>

      {/* Tableau Principal */}
      <div className="mb-6">
        <table className="w-full border-collapse border border-black text-sm text-center bg-white">
          <thead className="print:table-header-group">
            <tr className="bg-gray-100 font-bold text-[10px] uppercase print:bg-gray-100 print:-webkit-print-color-adjust-exact">
              <th className="border border-black py-1.5 px-2 w-10">N°</th>
              <th className="border border-black py-1.5 px-2 text-left">DÉSIGNATION</th>
              <th className="border border-black py-1.5 px-2 w-16">UNITÉ</th>
              <th className="border border-black py-1.5 px-2 w-20">STOCK DISP.</th>
              <th className="border border-black py-1.5 px-2 w-20">CONS/MOIS</th>
              <th className="border border-black py-1.5 px-2 w-24">QTÉ DEMANDÉE</th>
              <th className="border border-black py-1.5 px-2 w-32">OBS</th>
            </tr>
          </thead>
          <tbody>
            {(request.items || []).map((item: any, idx: number) => (
              <tr key={idx} className="print:break-inside-avoid">
                <td className="border border-black py-1.5 px-2 font-semibold text-[10px]">{item.lineNumber}</td>
                <td className="border border-black py-1.5 px-2 text-left text-[11px] font-bold leading-relaxed">{item.itemName}</td>
                <td className="border border-black py-1.5 px-2 text-[10px]">{item.unitMeasure || ''}</td>
                <td className="border border-black py-1.5 px-2 text-[11px]">{item.availableStock ?? '-'}</td>
                <td className="border border-black py-1.5 px-2 text-[11px]">{item.monthlyConsumption ?? '-'}</td>
                <td className="border border-black py-1.5 px-2 font-black text-sm">{item.quantityRequested}</td>
                <td className="border border-black py-1.5 px-2 text-left text-[10px] italic leading-tight">{item.observation || ''}</td>
              </tr>
            ))}
            {Array.from({ length: Math.max(0, 3 - (request.items?.length || 0)) }).map((_, i) => (
              <tr key={`empty-${i}`} className="print:break-inside-avoid text-transparent">
                <td className="border border-black py-1.5 px-2">.</td>
                <td className="border border-black py-1.5 px-2"></td>
                <td className="border border-black py-1.5 px-2"></td>
                <td className="border border-black py-1.5 px-2"></td>
                <td className="border border-black py-1.5 px-2"></td>
                <td className="border border-black py-1.5 px-2"></td>
                <td className="border border-black py-1.5 px-2"></td>
              </tr>
            ))}
            <tr className="bg-gray-100 font-black text-xs uppercase print:break-inside-avoid print:bg-gray-100 print:-webkit-print-color-adjust-exact">
              <td className="border border-black py-1.5 pr-4 text-right" colSpan={5}>TOTAL</td>
              <td className="border border-black py-1.5 text-sm">{totalQty}</td>
              <td className="border border-black py-1.5"></td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Description / Note */}
      <div className="mb-6 print:break-inside-avoid w-full">
        <h3 className="font-bold text-sm uppercase mb-2 border-b border-black pb-1 inline-block">DESCRIPTION DE LA DEMANDE / OBSERVATIONS</h3>
        <div className="border border-black p-3 min-h-[60px] text-sm whitespace-pre-wrap leading-relaxed">
          <span className="font-semibold block mb-1">{request.globalPurpose}</span>
          {request.comments ? `${request.comments}` : ''}
        </div>
      </div>

      {/* Signatures */}
      <div className="mb-6 print:break-inside-avoid w-full">
        <h3 className="font-bold text-sm uppercase mb-2 border-b border-black pb-1 inline-block">CIRCUIT D'APPROBATION</h3>
        <div className="border border-black flex text-center h-28 text-sm bg-gray-50 print:bg-gray-50 print:-webkit-print-color-adjust-exact w-full">
          <div className="flex-[1.5] border-r border-black pt-2 pb-2 flex flex-col justify-between px-2 bg-white">
            <span className="font-bold text-xs uppercase">Demandeur</span>
            {request.requesterName && <span className="font-bold text-sm mt-auto border-t border-dotted border-gray-400 pt-1">{request.requesterName}</span>}
          </div>
          <div className="flex-1 border-r border-black pt-2 pb-2 flex flex-col justify-between px-2 bg-white">
            <span className="font-bold text-xs uppercase">Contrôleur d'unité</span>
          </div>
          <div className="flex-1 pt-2 pb-2 flex flex-col justify-between px-2 bg-white">
            <span className="font-bold text-xs uppercase">Directeur d'unité</span>
          </div>
        </div>
      </div>

      {/* Motif d'achat */}
      <div className="print:break-inside-avoid w-full">
        <h3 className="font-bold text-sm uppercase mb-2 border-b border-black pb-1 inline-block">MOTIF D'ACHAT</h3>
        <div className="border border-black p-3 text-sm bg-white w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            {MOTIVES.map((mot, index) => {
              const isChecked = request.purchaseMotivation?.some((m: string) => 
                mot.title.toLowerCase().includes(m.toLowerCase()) || 
                m.toLowerCase().includes(mot.title.toLowerCase())
              );
              return (
                <div key={index} className={`flex items-start gap-3 ${index === 0 ? 'md:col-span-2' : ''}`}>
                  <div className={`w-3.5 h-3.5 mt-0.5 border-2 border-black flex-shrink-0 flex items-center justify-center ${isChecked ? 'bg-black text-white' : ''}`} style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
                    {isChecked && <span className="text-[10px] pb-0.5">✓</span>}
                  </div>
                  <div>
                    <div className="font-bold text-xs uppercase leading-tight">{mot.title}</div>
                    <div className="text-[9px] text-gray-700 leading-snug mt-0.5">{mot.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </div>
  );
}
