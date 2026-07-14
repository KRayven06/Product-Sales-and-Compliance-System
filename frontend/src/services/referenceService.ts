const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface Domain {
  domain_id: number;
  name: string;
}

export interface Region {
  region_id: number;
  region_name: string;
}

export interface DocumentTypeDomain {
  domain_id: number;
  mandatory: boolean;
}

export interface DocumentType {
  type_id: number;
  name: string;
  description: string;
  regionId?: number;
  domains: DocumentTypeDomain[];
}

export interface BootstrapData {
  domains: Domain[];
  regions: Region[];
  documentTypes: DocumentType[];
}

export const referenceService = {
  async getDomains(): Promise<Domain[]> {
    const res = await fetch(`${API_URL}/reference/domains`);
    if (!res.ok) throw new Error('Failed to fetch domains');
    const json = await res.json();
    return json.data;
  },

  async getRegions(): Promise<Region[]> {
    const res = await fetch(`${API_URL}/reference/regions`);
    if (!res.ok) throw new Error('Failed to fetch regions');
    const json = await res.json();
    return json.data;
  },

  async getDocumentTypes(): Promise<DocumentType[]> {
    const res = await fetch(`${API_URL}/reference/document-types`);
    if (!res.ok) throw new Error('Failed to fetch document types');
    const json = await res.json();
    return json.data;
  },

  async getBootstrap(): Promise<BootstrapData> {
    const res = await fetch(`${API_URL}/reference/bootstrap`);
    if (!res.ok) throw new Error('Failed to fetch bootstrap data');
    const json = await res.json();
    return json.data;
  }
};
