export interface VendorProduct {
  id: string;
  vendorId: string;
  name: string;
  category: string;
  description: string;
}

export interface VendorAttachment {
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl?: string;
  dataUrl?: string;
}

export type VendorStatus = 'Pending Review' | 'Approved' | 'Rejected';

export interface Vendor {
  id: string; // e.g. ING-VEN-2026-00001
  companyName: string;
  productScopes: string[];
  region: string[];
  officeAddress: string;
  contactPerson: string;
  designation: string;
  mobileNumber: string;
  attachment: VendorAttachment | null;
  registrationDate: string;
  status: VendorStatus;
  usedByIngrain?: boolean;
  products?: VendorProduct[];
}

export interface VendorRegistrationPayload {
  companyName: string;
  productScopes: string[];
  region: string[];
  officeAddress: string;
  contactPerson: string;
  designation: string;
  mobileNumber: string;
  products: Array<{
    name: string;
    category: string;
    description: string;
  }>;
  attachment: VendorAttachment | null;
}

export const PRODUCT_SCOPE_OPTIONS = [
  'Architecture',
  'Interior',
  'Landscape',
  'MEP',
  'Civil',
  'Structural',
  'Façade',
  'Electrical',
  'Plumbing',
  'HVAC',
  'Firefighting',
  'Lighting',
  'Furniture',
  'Flooring',
  'Sanitaryware',
  'Hardware',
  'Building Materials',
  'Other',
] as const;

export const REGION_OPTIONS = [
  'North India',
  'South India',
  'East India',
  'West India',
  'Central India',
  'North-East India',
  'Pan India',
] as const;

export const PRODUCT_CATEGORY_OPTIONS = [
  'Architecture',
  'Interior',
  'Landscape',
  'MEP',
  'Civil',
  'Structural',
  'Façade',
  'Electrical',
  'Plumbing',
  'HVAC',
  'Firefighting',
  'Lighting',
  'Furniture',
  'Flooring',
  'Sanitaryware',
  'Hardware',
  'Building Materials',
  'Other',
] as const;
