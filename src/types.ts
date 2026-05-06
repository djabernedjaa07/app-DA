export type RequestStatus = 
  | "Brouillon"
  | "Envoyée"
  | "Achetée";

export interface CompanySettings {
  logo?: string;
  companyName: string;
  legalForm?: string;
  address?: string;
  unitName?: string;
  rc?: string; // Registre du commerce
  nif?: string; // Numéro d'Identification Fiscale
  nis?: string; // Numéro d'Identification Statistique
  tin?: string; // Tax Identification Number (or Article d'Imposition)
  phone?: string;
  fax?: string;
  updatedAt?: number;
  updatedBy?: string;
}

export type LineStatus = "Non achetée" | "Partielle" | "Complète" | "Non acheté" | "Partiellement acheté" | "Totalement acheté";

export interface PurchaseRequestItem {
  lineNumber: number;
  itemName: string;
  unitMeasure: string;
  quantityRequested: number;
  monthlyConsumption?: number;
  availableStock?: number;
  quantityPurchased: number;
  remainingQuantity?: number;
  lineStatus: LineStatus;
  observation?: string;
  purchaseDate?: number;
}

export interface PurchaseRequest {
  id: string; // Document ID
  requestNumber: string; // e.g. DA-2026-001
  requestDate: string; // YYYY-MM-DD
  requestTime: string; // HH:mm
  deliveryDate?: string;
  deliveryLocation?: string;
  supplierName?: string;
  supplierContact?: string;
  requesterName: string;
  unitName?: string;
  globalPurpose: string;
  purchaseMotivation?: string[]; // array of strings based on checkboxes
  
  status: RequestStatus | string;
  statusUpdatedAt: number;
  
  // Follow-up timestamps (ms since epoch or null)
  printDate?: number | null;
  whatsappSendDate?: number | null;
  signedDate?: number | null;
  purchaseDate?: number | null;
  
  responsiblePerson?: string;
  comments?: string;
  internalNotes?: string;
  
  items: PurchaseRequestItem[];
  
  isLate: boolean;
  
  createdAt: number;
  createdBy: string;
  updatedAt: number;
}

export interface PurchaseRequestHistory {
  id: string;
  oldStatus?: RequestStatus | string | null;
  newStatus: RequestStatus | string;
  changedAt: number;
  changedBy: string;
  note?: string;
}

export const PURCHASE_MOTIVATIONS = [
  "Achats consommés",
  "Entretien et réparation",
  "Prestation avec contrat",
  "Honoraires divers",
  "Communication",
  "Frais de restauration",
  "Transport et hébergement",
  "Frais de téléphone, internet et courrier",
  "Acquisition immobilisation",
  "Charges diverses"
];

export const STATUS_ORDER: RequestStatus[] = [
  "Brouillon",
  "Envoyée",
  "Achetée"
];
