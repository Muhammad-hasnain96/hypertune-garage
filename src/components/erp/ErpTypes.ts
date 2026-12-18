export type UserRole = 'owner' | 'cashier' | 'mechanic';

export interface ErpUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
}

export interface ErpSummary {
  totalParts: number;
  lowStockCount: number;
  totalCustomers: number;
  totalReceivables: number;
  pendingAppointments: number;
  newInquiries: number;
}

export interface PartItem {
  id: number;
  code: string;
  name: string;
  brand: string;
  compatible_vehicle: string;
  rack_location: string;
  purchase_price?: number;
  retail_price: number;
  wholesale_price: number;
  stock_qty: number;
  min_stock_alert: number;
}

export interface StockMovement {
  id: number;
  part_id: number;
  movement_type: string;
  qty_change: number;
  from_location: string;
  to_location: string;
  notes: string;
  created_by: string;
  created_at: string;
}

export interface CustomerItem {
  id: number;
  type: 'retail' | 'shopkeeper' | 'walk_in';
  name: string;
  phone: string;
  address: string;
  notes: string;
  balance: number;
  vehicle_count?: number;
}

export interface VehicleItem {
  id: number;
  customer_id: number;
  plate_number: string;
  brand: string;
  model: string;
  year: string;
  chassis_no: string;
  color: string;
  mileage: number;
}

export interface LedgerEntry {
  id: number;
  customer_id: number;
  entry_type: 'debit' | 'credit';
  amount: number;
  payment_method: string;
  description: string;
  created_by: string;
  created_at: string;
}

export interface AuditLogItem {
  id: number;
  username: string;
  role: string;
  action: string;
  entity: string;
  entity_id: string | null;
  details: string;
  created_at: string;
}

export const TOKEN_KEY = 'ht_erp_token';

export async function erpFetch<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY) || '';
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
