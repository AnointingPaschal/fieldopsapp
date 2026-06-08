export type Role = 'supervisor' | 'worker';
export type TaskType = 'Delivery' | 'Pick Up' | 'Set Up' | 'Tear Down';
export type TaskStatus = 'Pending' | 'Assigned' | 'Accepted' | 'In Transit' | 'Completed' | 'Cancelled';

export interface Profile {
  id: string;
  name: string;
  role: Role;
  job_title: string | null;
  phone: string | null;
  available: boolean;
  lat?: number | null;
  lng?: number | null;
  location_updated_at?: string | null;
  created_at: string;
}

export interface Contractor {
  id: string;
  name: string;
  address: string | null;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  total_stock: number;
  available_stock: number;
  unit: string;
  barcode: string | null;
  image_url?: string | null;
}

export interface Task {
  id: string;
  type: TaskType;
  status: TaskStatus;
  contractor_id: string | null;
  rental_start: string | null;
  rental_end: string | null;
  supervisor_notes: string | null;
  created_at: string;
  completed_at: string | null;
  completion_lat?: number | null;
  completion_lng?: number | null;
  completion_address?: string | null;
  contractor?: Contractor | null;
  workers?: Profile[];
  items?: { item: InventoryItem; quantity: number }[];
}

export interface TimesheetEntry {
  id: string;
  worker_id: string;
  date: string;
  clock_in: string | null;
  clock_out: string | null;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  recorded_at: string;
}
