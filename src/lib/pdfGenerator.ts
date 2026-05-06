import { PurchaseRequest, CompanySettings } from '../types';
import { differenceInDays } from 'date-fns';

export const MOTIVES = [
  { title: 'Achats consommés', desc: '(Matières premières, articles de conditionnement, pièces de rechange, électricité, gaz/eau, quincaillerie, fournitures de bureau/informatique, carburant, pneumatiques, tenues de travail, autres)' },
  { title: 'Entretien et réparation', desc: '(Locaux, véhicules de service, autres)' },
  { title: 'Prestations avec contrat', desc: '(Nettoyage, gardiennage, ascenseur, fontaine d\'eau, équipements, assurances, autres)' },
  { title: 'Honoraires divers', desc: '(Avocat, traducteur, CAC, huissier, commissaire-priseur, autres)' },
  { title: 'Communication', desc: '(Flyers, photos, brochures, réseaux sociaux, événements, cadeaux clients)' },
  { title: 'Frais de restauration', desc: '(Réception, collation, restauration)' },
  { title: 'Transport et hébergement', desc: '(Billetterie, hébergement du personnel et enseignants)' }
];

export const generateTrackingPDF = (items: any[], settings: CompanySettings | null, filters: any) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Suivi des Achats</title>
      <style>
        @page { size: A4 landscape; margin: 15mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10pt; color: #000; margin: 0; padding: 0; }
        
        .header { display: flex; flex-direction: row; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 25px; gap: 24px; }
        .header-logo { flex-shrink: 0; }
        .logo { max-height: 85px; object-fit: contain; }
        .header-company { flex: 1; text-align: left; }
        .company-name { font-size: 14pt; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; }
        .company-meta { font-size: 9pt; color: #333; margin-top: 5px; font-weight: 500; text-transform: uppercase; }
        
        .main-title { text-align: center; margin-bottom: 20px; }
        .doc-title { font-size: 18pt; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; margin: 0; }
        .doc-subtitle { font-size: 10pt; font-style: italic; color: #555; margin-top: 5px; }

        table { width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 9pt; text-align: center; margin-bottom: 20px; }
        th { border: 1px solid #000; padding: 6px; background: #f3f4f6; font-weight: bold; text-transform: uppercase; font-size: 8pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        td { border: 1px solid #000; padding: 6px; }
        .th-designation { text-align: left; padding-left: 8px; }
        .td-designation { text-align: left; padding-left: 8px; font-weight: bold; line-height: 1.3; }
        .font-black { font-weight: 900; }
        .text-emerald { color: #059669; }
        .text-rose { color: #e11d48; }

        .page-break-avoid { page-break-inside: avoid; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="header-logo">
          ${settings?.logo ? `<img src="${settings.logo}" alt="Logo" class="logo" />` : ''}
        </div>
        <div class="header-company">
          <div class="company-name">${settings?.companyName || 'SPA EL FATH'}</div>
          <div class="company-meta">SUIVI DES ACHATS</div>
        </div>
      </div>

      <div class="main-title">
        <h2 class="doc-title">ÉTAT DE SUIVI DES ACHATS</h2>
        <div class="doc-subtitle">
          Date d'édition : ${new Date().toLocaleDateString('fr-FR')} 
          ${filters.status !== 'all' ? ` | Statut: ${filters.status}` : ''}
          ${filters.date ? ` | Demandes du: ${new Date(filters.date).toLocaleDateString('fr-FR')}` : ''}
          ${filters.resteOnly ? ' | Achats incomplets uniquement' : ''}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 80px;">N° Demande</th>
            <th style="width: 80px;">Date Demande</th>
            <th style="width: 50px;">Délai (j)</th>
            <th class="th-designation">Désignation</th>
            <th style="width: 60px;">Qté Dem.</th>
            <th style="width: 120px;">Statut Ligne</th>
            <th style="width: 60px;">Qté Reçue</th>
          </tr>
        </thead>
        <tbody>
          ${items.length === 0 ? `<tr><td colspan="7">Aucun article correspondant</td></tr>` : 
            items.map(row => {
              const statusLine = row.item.lineStatus || 'Non acheté';
              const isNonAchete = statusLine === 'Non acheté' || statusLine === 'Non achetée';
              const bgStyle = isNonAchete ? 'background-color: #ffe5e5;' : '';
              
              let daysStr = '-';
              if (row.requestDate) {
                 const reqDate = new Date(row.requestDate);
                 const today = new Date();
                 const diffDays = Math.max(0, differenceInDays(today, reqDate));
                 daysStr = diffDays.toString();
              }
              const displayDate = row.requestDate ? new Date(row.requestDate).toLocaleDateString('fr-FR') : '-';

              return `
            <tr class="page-break-avoid" style="${bgStyle}">
              <td style="font-weight: bold;">${row.requestNumber}</td>
              <td>${displayDate}</td>
              <td style="font-weight: bold; color: #555;">${daysStr}</td>
              <td class="td-designation">${row.item.itemName}</td>
              <td class="font-black">${row.item.quantityRequested}</td>
              <td style="text-transform: uppercase; font-size: 8pt; font-weight: bold;">${statusLine}</td>
              <td>${row.item.quantityPurchased > 0 ? row.item.quantityPurchased : '-'}</td>
            </tr>
          `}).join('')}
        </tbody>
      </table>

      <script>
        window.onload = function() { 
          setTimeout(() => { window.print(); }, 300);
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};

export const generatePurchaseRequestPDF = (request: PurchaseRequest, settings: CompanySettings | null) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const totalQty = request.items?.reduce((sum, item) => sum + (item.quantityRequested || 0), 0) || 0;
  
  const deliveryDateFormatted = request.deliveryDate ? new Date(request.deliveryDate).toLocaleDateString('fr-FR') : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Demande d'Achat - N° ${request.requestNumber}</title>
      <style>
        @page { size: A4 portrait; margin: 15mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10pt; color: #000; margin: 0; padding: 0; }
        
        .header { display: flex; flex-direction: row; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 25px; gap: 24px; }
        .header-logo { flex-shrink: 0; }
        .logo { max-height: 85px; object-fit: contain; }
        .header-company { flex: 1; text-align: left; }
        .company-name { font-size: 14pt; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; }
        .company-meta { font-size: 9pt; color: #333; margin-top: 5px; font-weight: 500; text-transform: uppercase; }
        .header-legal { font-size: 9pt; font-weight: bold; color: #333; line-height: 1.4; text-align: left; flex-shrink: 0; }
        
        .main-title { text-align: center; margin-bottom: 25px; }
        .title-box { border: 2px solid #000; padding: 10px 40px; display: inline-block; background: #fff; }
        .unit-label { display: block; font-size: 9pt; font-weight: bold; color: #555; letter-spacing: 1px; margin-bottom: 5px; text-transform: uppercase; }
        .doc-title { font-size: 18pt; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; margin: 0; }
        .request-number { margin-top: 10px; font-size: 12pt; font-weight: bold; letter-spacing: 2px; color: #222; }

        .info-grid { display: flex; justify-content: space-between; margin-bottom: 25px; font-size: 10pt; }
        .info-col { width: 48%; }
        .info-row { display: flex; margin-bottom: 8px; }
        .info-label { width: 140px; font-weight: bold; text-transform: uppercase; font-size: 9pt; padding-top: 2px; }
        .info-value { flex: 1; border-bottom: 1px dotted #888; font-weight: 600; padding-left: 5px; }
        .info-label-large { width: 170px; }

        table { width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 10pt; text-align: center; margin-bottom: 20px; box-sizing: border-box; }
        th { border: 1px solid #000; padding: 4px; background: #f3f4f6; font-weight: bold; text-transform: uppercase; font-size: 8pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        td { border: 1px solid #000; padding: 4px; }
        .th-designation { text-align: left; padding-left: 8px; }
        .td-designation { text-align: left; padding-left: 8px; font-weight: bold; font-size: 9pt; line-height: 1.4; }
        .font-black { font-weight: 900; font-size: 10pt; }
        .td-obs { text-align: left; padding: 4px; font-size: 7pt; font-style: italic; line-height: 1.2; }
        
        .total-row td { border: 1px solid #000; font-weight: 900; font-size: 10pt; background: #f3f4f6; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

        .section-title { font-size: 10pt; font-weight: bold; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #000; display: inline-block; padding-bottom: 2px; }
        
        .motivations { border: 1px solid #000; padding: 12px; margin-bottom: 25px; display: flex; flex-wrap: wrap; width: 100%; box-sizing: border-box; }
        .mot-item { display: flex; align-items: flex-start; margin-bottom: 10px; width: 50%; }
        .mot-item.full { width: 100%; }
        .mot-checkbox { width: 14px; height: 14px; border: 2px solid #000; margin-right: 10px; margin-top: 2px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
        .mot-checkbox.checked { background: #000; color: #fff; font-size: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .mot-title { font-weight: bold; font-size: 9pt; text-transform: uppercase; line-height: 1.2; }
        .mot-desc { font-size: 7pt; color: #555; line-height: 1.2; margin-top: 2px; padding-right: 15px; }

        .description-box { border: 1px solid #000; padding: 12px; min-height: 60px; margin-bottom: 25px; white-space: pre-wrap; line-height: 1.5; font-size: 10pt; width: 100%; box-sizing: border-box; }
        
        .signatures { display: flex; border: 1px solid #000; height: 100px; text-align: center; background: #f9fafb; -webkit-print-color-adjust: exact; print-color-adjust: exact; page-break-inside: avoid; margin-bottom: 25px; width: 100%; box-sizing: border-box; }
        .sig-box { flex: 1; border-right: 1px solid #000; display: flex; flex-direction: column; justify-content: space-between; padding: 8px; background: #fff; }
        .sig-box:last-child { border-right: none; }
        .sig-title { font-weight: bold; font-size: 9pt; text-transform: uppercase; }
        
        .page-break-avoid { page-break-inside: avoid; }
        .w-100 { width: 100%; box-sizing: border-box; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="header-logo">
          ${settings?.logo ? `<img src="${settings.logo}" alt="Logo" class="logo" />` : ''}
        </div>
        <div class="header-company">
          <div class="company-name">${settings?.companyName || 'SPA EL FATH'}</div>
          <div class="company-meta" style="font-size: 10pt; font-weight: bold; margin-bottom: 10px;">Société Par Actions</div>
          <div class="company-meta">${settings?.address || 'ZONE INDUSTRIELLE ROUTE DE BISKRA BARIKA W. BATNA'}</div>
          <div class="company-meta">FAX : ${settings?.fax || '(033) 382113'} | TEL : ${settings?.phone || '(033) 3821 18'}</div>
        </div>
        <div class="header-legal">
          <div>RC : ${settings?.rc || '99 B 05/00-0222357'}</div>
          <div>NIF : ${settings?.nif || '099905022235741'}</div>
          <div>NIS : ${settings?.nis || '098405420070139'}</div>
          <div>TIN : ${settings?.tin || '00051586'}</div>
        </div>
      </div>

      <div class="main-title">
        <div class="title-box">
          <span class="unit-label">UNITE : ${request.unitName || settings?.unitName || 'RECYCLAGE'}</span>
          <h2 class="doc-title">DEMANDE D'ACHAT</h2>
        </div>
        <div class="request-number">N° ${request.requestNumber}</div>
      </div>

      <div class="info-grid">
        <div class="info-col">
          <div class="info-row">
            <div class="info-label">Date :</div>
            <div class="info-value">${request.requestDate} ${request.requestTime ? `à ${request.requestTime}` : ''}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Date de livraison :</div>
            <div class="info-value">${deliveryDateFormatted}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Lieu livraison :</div>
            <div class="info-value">${request.deliveryLocation || ''}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Demandeur :</div>
            <div class="info-value">${request.requesterName || ''}</div>
          </div>
        </div>
        <div class="info-col">
          <div class="info-row">
            <div class="info-label info-label-large">Fournisseur :</div>
            <div class="info-value">${request.supplierName || ''}</div>
          </div>
          <div class="info-row">
            <div class="info-label info-label-large">Contact frs :</div>
            <div class="info-value">${request.supplierContact || ''}</div>
          </div>
          <div class="info-row">
            <div class="info-label info-label-large">Responsable achat :</div>
            <div class="info-value">${request.responsiblePerson || ''}</div>
          </div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 40px;">N°</th>
            <th class="th-designation">DÉSIGNATION</th>
            <th style="width: 60px;">UNITÉ</th>
            <th style="width: 80px;">STOCK DISP.</th>
            <th style="width: 80px;">CONS/MOIS</th>
            <th style="width: 100px;">QTÉ DEMANDÉE</th>
            <th style="width: 120px;">OBS</th>
          </tr>
        </thead>
        <tbody>
          ${(request.items || []).map((item, idx) => `
            <tr class="page-break-avoid">
              <td style="font-weight: bold; font-size: 9pt;">${item.lineNumber}</td>
              <td class="td-designation">${item.itemName}</td>
              <td style="font-size: 9pt;">${item.unitMeasure || ''}</td>
              <td>${item.availableStock !== undefined ? item.availableStock : '-'}</td>
              <td>${item.monthlyConsumption !== undefined ? item.monthlyConsumption : '-'}</td>
              <td class="font-black">${item.quantityRequested}</td>
              <td class="td-obs">${item.observation || ''}</td>
            </tr>
          `).join('')}
          
          ${Array.from({ length: Math.max(0, 3 - (request.items?.length || 0)) }).map(() => `
            <tr class="page-break-avoid" style="color: transparent;">
              <td>.</td><td></td><td></td><td></td><td></td><td></td><td></td>
            </tr>
          `).join('')}
          
          <tr class="total-row page-break-avoid">
            <td colspan="5" style="text-align: right; padding-right: 15px;">TOTAL</td>
            <td style="font-size: 14pt;">${totalQty}</td>
            <td></td>
          </tr>
        </tbody>
      </table>

      <div class="page-break-avoid w-100">
        <div class="section-title">DESCRIPTION DE LA DEMANDE / OBSERVATIONS :</div>
        <div class="description-box"><span style="font-weight: bold; display: block; margin-bottom: 8px;">${request.globalPurpose}</span>${request.comments ? request.comments : ''}</div>
      </div>

      <div class="page-break-avoid w-100">
        <div class="section-title">CIRCUIT D'APPROBATION</div>
        <div class="signatures">
          <div class="sig-box" style="flex: 1.5;">
            <div class="sig-title">Demandeur</div>
            ${request.requesterName ? `<div style="font-weight: bold; border-top: 1px dotted #888; padding-top: 8px; margin-top: auto;">${request.requesterName}</div>` : ''}
          </div>
          <div class="sig-box">
            <div class="sig-title">Contrôleur d'unité</div>
          </div>
          <div class="sig-box">
            <div class="sig-title">Directeur d'unité</div>
          </div>
        </div>
      </div>

      <div class="page-break-avoid w-100">
        <div class="section-title">MOTIF D'ACHAT</div>
        <div class="motivations">
          ${MOTIVES.map((mot, index) => {
            const isChecked = request.purchaseMotivation?.some(m => 
              mot.title.toLowerCase().includes(m.toLowerCase()) || 
              m.toLowerCase().includes(mot.title.toLowerCase())
            );
            return `
              <div class="mot-item ${index === 0 ? 'full' : ''}">
                <div class="mot-checkbox ${isChecked ? 'checked' : ''}">${isChecked ? '✓' : ''}</div>
                <div>
                  <div class="mot-title">${mot.title}</div>
                  <div class="mot-desc">${mot.desc}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <script>
        window.onload = function() { 
          // Small delay to ensure styles and images load before printing
          setTimeout(() => {
            window.print(); 
          }, 300);
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};
