export interface PageNode {
  id: string;
  name: string;
  content?: string;
  parent_page_id?: string;
  order_index?: number;
  pages?: PageNode[];
}

export interface PageContent {
  id: string;
  name: string;
  content: string;
  parent_page_id?: string;
}

export interface MigrationLogEntry {
  pageName: string;
  status: 'success' | 'error';
  error?: string;
}

export type Phase = 'token' | 'form' | 'preview' | 'migrating' | 'done';
