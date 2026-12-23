import { useEffect, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { CreditNoteItem, InvoiceLineItem, InvoiceRecord, erpFetch } from './ErpTypes';
import { SITE_INFO } from '../../data/siteInfo';

interface InvoicePrintModalProps {
  invoiceId: number;
  onClose: () => void;
}

interface VehicleMeta {
  job_number: string;
  plate_number: string;
  brand: string;
  model: string;
  year: string;
  mileage?: number;
}

function BrandLogosStrip({ compact = false }: { compact?: boolean }) {
  const iconH = compact ? 18 : 26;
  return (
    <div className="brand-logos-strip" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: compact ? '8px' : '14px' }}>
      {/* 1. Lamborghini */}
      <svg height={iconH} viewBox="0 0 40 44" fill="none" aria-label="Lamborghini">
        <path d="M5 6L20 2L35 6L33 27L20 42L7 27L5 6Z" fill="#0f172a" stroke="#ca8a04" strokeWidth="2.2" />
        <text x="20" y="13" textAnchor="middle" fill="#facc15" fontSize="4.2" fontWeight="800" fontFamily="Arial">LAMBORGHINI</text>
        <path d="M13 28C15 22 19 19 24 20L28 17L26 22C28 24 27 29 22 31L18 28L13 28Z" fill="#facc15" />
      </svg>

      {/* 2. Porsche */}
      <svg height={iconH} viewBox="0 0 40 44" fill="none" aria-label="Porsche">
        <path d="M5 6L20 2L35 6L33 27L20 42L7 27L5 6Z" fill="#fef08a" stroke="#0f172a" strokeWidth="2.2" />
        <text x="20" y="11" textAnchor="middle" fill="#0f172a" fontSize="4.8" fontWeight="900" fontFamily="Arial">PORSCHE</text>
        <rect x="9" y="14" width="10" height="10" fill="#dc2626" />
        <rect x="21" y="24" width="10" height="10" fill="#dc2626" />
        <circle cx="20" cy="24" r="4" fill="#0f172a" />
      </svg>

      {/* 3. Audi */}
      <svg height={iconH} viewBox="0 0 76 28" fill="none" aria-label="Audi">
        <circle cx="14" cy="14" r="10" stroke="#0f172a" strokeWidth="2.6" />
        <circle cx="29" cy="14" r="10" stroke="#0f172a" strokeWidth="2.6" />
        <circle cx="44" cy="14" r="10" stroke="#0f172a" strokeWidth="2.6" />
        <circle cx="59" cy="14" r="10" stroke="#0f172a" strokeWidth="2.6" />
      </svg>

      {/* 4. Tesla */}
      <svg height={iconH} viewBox="0 0 40 44" fill="none" aria-label="Tesla">
        <path d="M4 6C14 2 26 2 36 6L33 28L20 42L7 28L4 6Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
        <text x="20" y="13" textAnchor="middle" fill="#0f172a" fontSize="5" fontWeight="800" fontFamily="Arial">TESLA</text>
        <path d="M10 17C16 15 24 15 30 17L28 19C24 18 22 18 21.5 18V34H18.5V18C18 18 16 18 12 19L10 17Z" fill="#0f172a" />
      </svg>

      {/* 5. Bentley */}
      <svg height={iconH} viewBox="0 0 84 32" fill="none" aria-label="Bentley">
        <path d="M4 8L28 13L25 22L8 16L4 8Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.8" />
        <path d="M80 8L56 13L59 22L76 16L80 8Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="42" cy="16" r="11" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
        <text x="42" y="21" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900" fontFamily="Georgia, serif">B</text>
      </svg>

      {/* 6. Mercedes-Benz */}
      <svg height={iconH} viewBox="0 0 36 36" fill="none" aria-label="Mercedes-Benz">
        <circle cx="18" cy="18" r="15" stroke="#0f172a" strokeWidth="2.6" />
        <path d="M18 3V18M18 18L5.5 25.5M18 18L30.5 25.5" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function InvoicePrintModal({ invoiceId, onClose }: InvoicePrintModalProps) {
  const [lang, setLang] = useState<'en' | 'ur'>('en');
  const [format, setFormat] = useState<'a4' | 'thermal'>('a4');
  const [data, setData] = useState<{
    invoice: InvoiceRecord;
    items: InvoiceLineItem[];
    creditNotes: CreditNoteItem[];
    vehicleInfo: VehicleMeta | null;
  } | null>(null);

  useEffect(() => {
    erpFetch<{
      invoice: InvoiceRecord;
      items: InvoiceLineItem[];
      creditNotes: CreditNoteItem[];
      vehicleInfo: VehicleMeta | null;
    }>(`/api/invoices/${invoiceId}`).then(setData);
  }, [invoiceId]);

  const handlePrint = () => {
    const printEl = document.getElementById('invoice-print-area');
    if (!printEl) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    const isThermal = format === 'thermal';
    doc.open();
    doc.write(`<!doctype html>
<html dir="${lang === 'ur' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <title>${data?.invoice.invoice_number || 'Invoice'}</title>
  <style>
    @page {
      size: ${isThermal ? '80mm auto' : 'A4'};
      margin: ${isThermal ? '3mm' : '10mm'};
    }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-size: ${isThermal ? '11px' : '12.5px'};
    }
    .sheet {
      position: relative;
      overflow: hidden;
      width: ${isThermal ? '72mm' : '100%'};
      margin: 0 auto;
    }
    .invoice-watermark {
      position: absolute;
      left: 50%;
      top: 52%;
      transform: translate(-50%, -50%) rotate(-24deg);
      white-space: nowrap;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      color: rgba(14, 116, 144, 0.06);
      font-size: ${isThermal ? '22px' : '46px'};
      pointer-events: none;
      user-select: none;
      z-index: 0;
    }
    .teal-banner {
      background: linear-gradient(135deg, #0e7490 0%, #0891b2 100%);
      color: #ffffff;
      padding: ${isThermal ? '10px' : '18px 22px 26px 22px'};
      clip-path: ${isThermal ? 'none' : 'polygon(0 0, 100% 0, 100% 62%, 0 100%)'};
    }
    .teal-label { color: #0e7490; font-weight: 700; }
    .meta-grid {
      display: ${isThermal ? 'block' : 'grid'};
      grid-template-columns: 1.1fr 1fr 1.1fr;
      gap: 12px;
      margin-top: 8px;
      padding-bottom: 12px;
      border-bottom: 1px solid #cbd5e1;
      font-size: ${isThermal ? '10.5px' : '11.5px'};
    }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: ${isThermal ? '10.5px' : '12px'}; }
    th { border-bottom: 1.5px solid #94a3b8; padding: 6px 4px; text-align: start; color: #334155; font-weight: 700; }
    td { border-bottom: 1px solid #e2e8f0; padding: 6px 4px; }
    .section-row td { color: #0e7490; font-weight: 800; font-size: 11px; text-transform: uppercase; padding-top: 10px; border-bottom: 1px solid #cbd5e1; }
    .subtotal-row td { color: #0e7490; font-weight: 700; text-align: end; border-bottom: none; padding-top: 6px; }
    .bottom-grid {
      display: ${isThermal ? 'block' : 'grid'};
      grid-template-columns: 1.25fr 0.9fr;
      gap: 18px;
      margin-top: 16px;
    }
    .balance-bar {
      background: #0e7490;
      color: #ffffff;
      padding: 7px 10px;
      font-weight: 800;
      display: flex;
      justify-content: space-between;
      margin-top: 6px;
    }
    .flex-between { display: flex; justify-content: space-between; padding: 3px 0; }
    .text-end { text-align: end; }
    .text-center { text-align: center; }
    .logos-box {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      text-align: center;
    }
    .footer-note {
      margin-top: 10px;
      font-size: 10px;
      color: #64748b;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="sheet">${printEl.innerHTML}</div>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1000);
    }, 150);
  };

  const labels =
    lang === 'ur'
      ? {
          docTitle: 'رسید / انوائس',
          date: 'تاریخ:',
          invNo: 'بل نمبر:',
          jobNo: 'جاب کارڈ:',
          payment: 'ادائیگی:',
          reg: 'نمبر پلیٹ:',
          vehicle: 'گاڑی:',
          mileage: 'مائلج:',
          advisor: 'ایڈوائزر:',
          item: 'تفصیل',
          qty: 'تعداد',
          rate: 'ریٹ',
          total: 'کل رقم',
          partsSec: 'اسپیئر پارٹس',
          partsTot: 'پارٹس کل:',
          laborSec: 'مزدوری / لیبر',
          laborTot: 'مزدوری کل:',
          notesTitle: 'انوائس نوٹس',
          subtotal: 'کل رقم:',
          discount: 'ڈسکاؤنٹ:',
          tax: 'ٹیکس:',
          grandTotal: 'مجموعی بل:',
          paid: 'وصول شدہ:',
          due: 'بقایا رقم:',
          thanks: 'تشریف آوری کا شکریہ! — ذیشان آٹوز / ہائپر ٹیون گیراج',
        }
      : {
          docTitle: 'Invoice',
          date: 'Date:',
          invNo: 'Invoice #:',
          jobNo: 'Job #:',
          payment: 'Payment:',
          reg: 'Registration:',
          vehicle: 'Make/Model:',
          mileage: 'Odometer:',
          advisor: 'Service Advisor:',
          item: 'Description',
          qty: 'Qty',
          rate: 'Unit Price',
          total: 'Total',
          partsSec: 'PARTS',
          partsTot: 'PARTS TOTAL',
          laborSec: 'LABOUR',
          laborTot: 'LABOUR TOTAL',
          notesTitle: 'INVOICE NOTES',
          subtotal: 'Subtotal',
          discount: 'Discount',
          tax: 'Tax',
          grandTotal: 'Total',
          paid: 'Paid',
          due: 'Balance Due',
          thanks: 'Thank you for choosing Zeeshan Autos • HyperTune Garage Islamabad',
        };

  const partItems = data?.items.filter((i) => i.item_type === 'part') || [];
  const laborItems = data?.items.filter((i) => i.item_type === 'labor') || [];
  const partsTotal = partItems.reduce((s, i) => s + Number(i.line_total), 0);
  const laborTotal = laborItems.reduce((s, i) => s + Number(i.line_total), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-800 bg-[#070b12] p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}
              className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-300 cursor-pointer"
            >
              {lang === 'en' ? 'اردو میں دیکھیں (Urdu)' : 'Switch to English'}
            </button>
            <button
              type="button"
              onClick={() => setFormat(format === 'a4' ? 'thermal' : 'a4')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Size: {format === 'a4' ? 'A4 Invoice' : '80mm Thermal'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!data ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading invoice...</div>
        ) : (
          <div
            id="invoice-print-area"
            data-print-format={format}
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className={`relative mx-auto overflow-hidden rounded-2xl bg-white p-5 sm:p-7 text-slate-900 shadow-lg ${
              format === 'thermal' ? 'max-w-[300px] text-xs' : 'w-full text-sm'
            }`}
          >
            {/* Subtle Background Watermark */}
            <div
              aria-hidden="true"
              className="invoice-watermark pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[24deg] whitespace-nowrap font-black uppercase tracking-[0.16em] text-cyan-800/[0.06]"
              style={{ fontSize: format === 'thermal' ? '22px' : '46px' }}
            >
              ZEESHAN AUTOS
            </div>

            {/* Top Angled Teal Banner (matching Reference Format) */}
            <div
              className="teal-banner relative z-10 rounded-t-lg bg-gradient-to-r from-cyan-700 to-cyan-600 text-white"
              style={{
                padding: format === 'thermal' ? '10px' : '16px 20px 24px 20px',
                clipPath: format === 'thermal' ? 'none' : 'polygon(0 0, 100% 0, 100% 62%, 0 100%)',
              }}
            >
              <div className="text-base font-black tracking-wide sm:text-lg">
                ZEESHAN AUTOS • {SITE_INFO.brandName} GARAGE
              </div>
              <div className="mt-0.5 text-[11px] text-cyan-50">{SITE_INFO.islamabadAddress}</div>
              <div className="text-[11px] text-cyan-50">
                Phone: {SITE_INFO.phoneDisplay} • {SITE_INFO.domain}
              </div>
            </div>

            {/* Right-Aligned Document Title */}
            <div className="relative z-10 mt-1 text-end text-lg font-bold text-slate-800">
              {labels.docTitle}
            </div>

            {/* 3-Column Info Grid */}
            <div
              className={`meta-grid relative z-10 mt-2 border-b border-slate-300 pb-3 text-xs ${
                format === 'thermal' ? 'space-y-2' : 'grid grid-cols-3 gap-3'
              }`}
            >
              {/* Col 1: Customer */}
              <div>
                <p className="font-bold text-slate-900">{data.invoice.customer_name}</p>
                {data.invoice.customer_phone && (
                  <p className="text-slate-600">{data.invoice.customer_phone}</p>
                )}
                <p className="text-[11px] uppercase text-slate-500">
                  {data.invoice.customer_type === 'shopkeeper' ? 'Shopkeeper (Wholesale)' : data.invoice.customer_type}
                </p>
              </div>

              {/* Col 2: Invoice Meta */}
              <div className="space-y-0.5">
                <p>
                  <span className="text-slate-500">{labels.date}</span>{' '}
                  <strong className="text-slate-800">{data.invoice.created_at.slice(0, 10)}</strong>
                </p>
                <p>
                  <span className="text-slate-500">{labels.invNo}</span>{' '}
                  <strong className="font-mono text-slate-900">{data.invoice.invoice_number}</strong>
                </p>
                {data.vehicleInfo?.job_number && (
                  <p>
                    <span className="text-slate-500">{labels.jobNo}</span>{' '}
                    <strong className="font-mono text-slate-800">{data.vehicleInfo.job_number}</strong>
                  </p>
                )}
                <p>
                  <span className="text-slate-500">{labels.payment}</span>{' '}
                  <strong className="uppercase text-slate-800">{data.invoice.payment_method}</strong>
                </p>
              </div>

              {/* Col 3: Vehicle Details */}
              <div className="space-y-0.5">
                {data.vehicleInfo ? (
                  <>
                    <p>
                      <span className="teal-label font-semibold text-cyan-700">{labels.reg}</span>{' '}
                      <strong className="font-mono">{data.vehicleInfo.plate_number}</strong>
                    </p>
                    <p>
                      <span className="teal-label font-semibold text-cyan-700">{labels.vehicle}</span>{' '}
                      <span>{data.vehicleInfo.brand} {data.vehicleInfo.model} {data.vehicleInfo.year}</span>
                    </p>
                    <p>
                      <span className="teal-label font-semibold text-cyan-700">{labels.mileage}</span>{' '}
                      <span>{Number(data.vehicleInfo.mileage || 0).toLocaleString()} km</span>
                    </p>
                  </>
                ) : (
                  <p>
                    <span className="teal-label font-semibold text-cyan-700">{labels.advisor}</span>{' '}
                    <span>{data.invoice.created_by}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Grouped Line Items Table (PARTS + LABOUR) */}
            <table className="relative z-10 mt-3 w-full border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-slate-400 text-slate-700">
                  <th className="py-1.5 text-start">{labels.item}</th>
                  <th className="py-1.5 text-center">{labels.qty}</th>
                  <th className="py-1.5 text-end">{labels.rate}</th>
                  <th className="py-1.5 text-end">{labels.total}</th>
                </tr>
              </thead>
              <tbody>
                {partItems.length > 0 && (
                  <>
                    <tr className="section-row">
                      <td colSpan={4} className="pt-2.5 pb-1 text-[11px] font-extrabold uppercase text-cyan-700 border-b border-slate-300">
                        {labels.partsSec}
                      </td>
                    </tr>
                    {partItems.map((item) => (
                      <tr key={item.id} className="border-b border-slate-200">
                        <td className="py-1.5 pe-2">{item.description}</td>
                        <td className="py-1.5 text-center">{item.qty}</td>
                        <td className="py-1.5 text-end">PKR {Number(item.unit_price).toLocaleString()}</td>
                        <td className="py-1.5 text-end font-semibold">PKR {Number(item.line_total).toLocaleString()}</td>
                      </tr>
                    ))}
                    <tr className="subtotal-row">
                      <td colSpan={3} className="pt-1.5 text-end text-[11px] font-bold text-cyan-700">
                        {labels.partsTot}
                      </td>
                      <td className="pt-1.5 text-end text-[11px] font-bold text-cyan-700">
                        PKR {partsTotal.toLocaleString()}
                      </td>
                    </tr>
                  </>
                )}

                {laborItems.length > 0 && (
                  <>
                    <tr className="section-row">
                      <td colSpan={4} className="pt-2.5 pb-1 text-[11px] font-extrabold uppercase text-cyan-700 border-b border-slate-300">
                        {labels.laborSec}
                      </td>
                    </tr>
                    {laborItems.map((item) => (
                      <tr key={item.id} className="border-b border-slate-200">
                        <td className="py-1.5 pe-2">{item.description}</td>
                        <td className="py-1.5 text-center">{item.qty}</td>
                        <td className="py-1.5 text-end">PKR {Number(item.unit_price).toLocaleString()}</td>
                        <td className="py-1.5 text-end font-semibold">PKR {Number(item.line_total).toLocaleString()}</td>
                      </tr>
                    ))}
                    <tr className="subtotal-row">
                      <td colSpan={3} className="pt-1.5 text-end text-[11px] font-bold text-cyan-700">
                        {labels.laborTot}
                      </td>
                      <td className="pt-1.5 text-end text-[11px] font-bold text-cyan-700">
                        PKR {laborTotal.toLocaleString()}
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>

            {/* Bottom 2-Column Split: Notes + Totals with Teal Balance Due Bar */}
            <div
              className={`bottom-grid relative z-10 mt-4 ${
                format === 'thermal' ? 'space-y-3' : 'grid grid-cols-12 gap-5'
              }`}
            >
              <div className={format === 'thermal' ? '' : 'col-span-7'}>
                <p className="text-[11px] font-extrabold uppercase text-cyan-700">
                  {labels.notesTitle}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {data.invoice.notes || 'All genuine OEM parts & workshop workmanship verified.'}
                </p>

                {data.creditNotes.length > 0 && (
                  <div className="mt-2 rounded border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-700">
                    <strong>Returns / Credit Notes:</strong>
                    {data.creditNotes.map((cn) => (
                      <div key={cn.id}>
                        {cn.credit_note_number}: {cn.qty}x {cn.part_name} (-PKR {Number(cn.refund_amount).toLocaleString()})
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-xs font-semibold text-slate-700">{labels.thanks}</p>
              </div>

              <div className={`text-xs space-y-1 ${format === 'thermal' ? '' : 'col-span-5'}`}>
                <div className="flex-between flex justify-between">
                  <span className="text-slate-600">{labels.subtotal}</span>
                  <span className="font-semibold">PKR {Number(data.invoice.subtotal).toLocaleString()}</span>
                </div>
                {Number(data.invoice.discount_amount) > 0 && (
                  <div className="flex-between flex justify-between text-emerald-700">
                    <span>{labels.discount}</span>
                    <span>- PKR {Number(data.invoice.discount_amount).toLocaleString()}</span>
                  </div>
                )}
                {Number(data.invoice.tax_amount) > 0 && (
                  <div className="flex-between flex justify-between">
                    <span>{labels.tax}</span>
                    <span>+ PKR {Number(data.invoice.tax_amount).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex-between flex justify-between border-t border-slate-300 pt-1 font-bold">
                  <span>{labels.grandTotal}</span>
                  <span>PKR {Number(data.invoice.grand_total).toLocaleString()}</span>
                </div>
                <div className="flex-between flex justify-between text-slate-700">
                  <span>{labels.paid}</span>
                  <span>PKR {Number(data.invoice.paid_amount).toLocaleString()}</span>
                </div>
                <div className="balance-bar flex justify-between rounded bg-cyan-700 px-2.5 py-1.5 font-extrabold text-white">
                  <span>{labels.due}</span>
                  <span>PKR {Number(data.invoice.due_amount).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* 6 Unmarked Brand Logos Strip (Lamborghini, Porsche, Audi, Tesla, Bentley, Mercedes-Benz) */}
            <div className="logos-box relative z-10 mt-4 border-t border-slate-300 pt-3 text-center">
              <BrandLogosStrip compact={format === 'thermal'} />
              <div className="footer-note mt-2 text-[10px] text-slate-500">
                {SITE_INFO.islamabadAddress} • {SITE_INFO.phoneDisplay}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
