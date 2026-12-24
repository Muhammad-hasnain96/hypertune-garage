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
  activeJobCards?: number;
  todaySales?: number;
}

export interface MechanicOption {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
}

export type JobCardStatus = 'waiting' | 'in_progress' | 'completed' | 'delivered';

export interface JobCardItem {
  id: number;
  job_number: string;
  customer_id: number;
  vehicle_id: number | null;
  complaint: string;
  vehicle_condition: string;
  work_types: string;
  assigned_mechanic_id: number | null;
  assigned_mechanic_name: string;
  status: JobCardStatus;
  labor_charges: number;
  parts_total: number;
  grand_total: number;
  invoice_id: number | null;
  customer_name?: string;
  customer_phone?: string;
  customer_type?: string;
  plate_number?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  vehicle_year?: string;
  parts_count?: number;
  created_at: string;
}

export interface JobCardPart {
  id: number;
  job_card_id: number;
  part_id: number;
  part_code: string;
  part_name: string;
  qty: number;
  unit_price: number;
  line_total: number;
}

export interface InvoiceRecord {
  id: number;
  invoice_number: string;
  invoice_type: 'counter_sale' | 'service_bill';
  job_card_id: number | null;
  customer_id: number | null;
  customer_name: string;
  customer_phone: string;
  customer_type: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_method: string;
  notes: string;
  created_by: string;
  created_at: string;
}

export interface InvoiceLineItem {
  id: number;
  invoice_id: number;
  item_type: 'part' | 'labor';
  part_id: number | null;
  description: string;
  qty: number;
  unit_price: number;
  line_total: number;
}

export interface CreditNoteItem {
  id: number;
  credit_note_number: string;
  invoice_id: number;
  part_id: number | null;
  part_name: string;
  qty: number;
  refund_amount: number;
  reason: string;
  created_by: string;
  created_at: string;
}

export interface SupplierItem {
  id: number;
  name: string;
  company: string;
  phone: string;
  address: string;
  balance: number;
}

export interface SupplierLedgerItem {
  id: number;
  supplier_id: number;
  entry_type: 'bill' | 'payment';
  amount: number;
  payment_method: string;
  description: string;
  created_by: string;
  created_at: string;
}

export interface PurchaseBillItem {
  id: number;
  bill_number: string;
  supplier_id: number;
  supplier_name: string;
  total_weight_kg?: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  notes: string;
  created_by: string;
  created_at: string;
}

export interface PriceHistoryItem {
  id: number;
  part_id: number;
  part_code: string;
  part_name: string;
  old_purchase_price?: number;
  new_purchase_price?: number;
  old_retail_price: number;
  new_retail_price: number;
  changed_by: string;
  created_at: string;
}

export interface ExpenseItem {
  id: number;
  category: string;
  description: string;
  amount: number;
  expense_date: string;
  payment_method: string;
  created_by: string;
}

export interface FinancialReport {
  totalSales: number;
  totalCollected: number;
  totalReturns: number;
  totalExpenses: number;
  totalReceivables: number;
  totalPayables: number;
  invoiceCount: number;
  cogs?: number;
  netProfit?: number;
  fastMovingParts: { part_id: number; code: string; name: string; stock_qty: number; total_sold: number; revenue: number }[];
  deadStockParts: { id: number; code: string; name: string; stock_qty: number; rack_location: string; retail_price: number }[];
}

export interface StaffProfile {
  id: number;
  name: string;
  phone: string;
  role_title: string;
  base_salary: number;
  commission_percent: number;
  attendance_status?: 'present' | 'absent' | 'half_day' | 'leave' | null;
  completed_jobs?: number;
  total_labor?: number;
  commission_earned?: number;
  estimated_payout?: number;
}

export interface ServiceReminderItem {
  id: number;
  customer_id: number | null;
  vehicle_id: number | null;
  customer_name: string;
  customer_phone: string;
  plate_number: string;
  service_type: string;
  due_date: string;
  due_mileage: number;
  status: 'pending' | 'sent' | 'completed';
  notes: string;
  created_by: string;
  created_at: string;
}

export interface JobCardPhotoItem {
  id: number;
  job_card_id: number;
  photo_type: 'before' | 'after';
  image_data: string;
  caption: string;
  uploaded_by: string;
  created_at: string;
}

export interface PartItem {
  id: number;
  code: string;
  name: string;
  brand: string;
  compatible_vehicle: string;
  rack_location: string;
  alt_codes?: string;
  weight_value?: number;
  weight_unit?: 'kg' | 'g' | 'L';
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

export function normalizeSkuText(val: string): string {
  return val.replace(/\s+/g, '').toLowerCase();
}

export function findMatchedOeNumber(part: PartItem, query: string): string | null {
  const qNorm = normalizeSkuText(query);
  if (!qNorm || qNorm.length < 2) return null;
  if (normalizeSkuText(part.code).includes(qNorm)) return null;
  const list = (part.alt_codes || '')
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return list.find((oe) => normalizeSkuText(oe).includes(qNorm)) || null;
}
