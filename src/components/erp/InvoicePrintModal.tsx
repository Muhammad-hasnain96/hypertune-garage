import { useEffect, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { CreditNoteItem, InvoiceLineItem, InvoiceRecord, erpFetch } from './ErpTypes';
import { SITE_INFO } from '../../data/siteInfo';

interface InvoicePrintModalProps {
  invoiceId: number;
  onClose: () => void;
}

export function InvoicePrintModal({ invoiceId, onClose }: InvoicePrintModalProps) {
  const [lang, setLang] = useState<'en' | 'ur'>('en');
  const [format, setFormat] = useState<'a4' | 'thermal'>('a4');
  const [data, setData] = useState<{
    invoice: InvoiceRecord;
    items: InvoiceLineItem[];
    creditNotes: CreditNoteItem[];
    vehicleInfo: { job_number: string; plate_number: string; brand: string; model: string; year: string } | null;
  } | null>(null);

  useEffect(() => {
    erpFetch<{
      invoice: InvoiceRecord;
      items: InvoiceLineItem[];
      creditNotes: CreditNoteItem[];
      vehicleInfo: { job_number: string; plate_number: string; brand: string; model: string; year: string } | null;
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
      window.print();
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
      margin: ${isThermal ? '3mm' : '12mm'};
    }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-size: ${isThermal ? '11px' : '13px'};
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
      top: 50%;
      transform: translate(-50%, -50%) rotate(-24deg);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      white-space: nowrap;
      color: rgba(15, 23, 42, 0.08);
      pointer-events: none;
      user-select: none;
      z-index: 0;
    }
    .invoice-watermark-svg {
      width: ${isThermal ? '64px' : '130px'};
      height: auto;
    }
    .invoice-watermark-text {
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      font-size: ${isThermal ? '20px' : '42px'};
      line-height: 1;
    }
    .text-center { text-align: center; }
    .text-start { text-align: start; }
    .text-end { text-align: end; }
    .font-black { font-weight: 900; }
    .font-bold { font-weight: 700; }
    .font-semibold { font-weight: 600; }
    .font-mono { font-family: Consolas, monospace; }
    .uppercase { text-transform: uppercase; }
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .border-b-2 { border-bottom: 2px solid #0f172a; }
    .border-t-2 { border-top: 2px solid #0f172a; }
    .border-b { border-bottom: 1px solid #cbd5e1; }
    .border-t { border-top: 1px solid #cbd5e1; }
    .border-dashed { border-style: dashed; }
    .pb-3 { padding-bottom: 10px; }
    .pt-2 { padding-top: 8px; }
    .pt-2\\.5 { padding-top: 10px; }
    .mt-2 { margin-top: 6px; }
    .mt-3 { margin-top: 10px; }
    .mt-4 { margin-top: 14px; }
    .py-1\\.5 { padding-top: 6px; padding-bottom: 6px; }
    .pe-2 { padding-inline-end: 8px; }
    .space-y-1 > * + * { margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-bottom: 1px solid #e2e8f0; }
    .badge { display: inline-block; background: #0f172a; color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; margin-top: 6px; }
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
          title: 'ہائپر ٹیون گیراج — رسید / انوائس',
          invNo: 'بل نمبر:',
          date: 'تاریخ:',
          customer: 'گاہک:',
          vehicle: 'گاڑی:',
          payment: 'ادائیگی کا طریقہ:',
          item: 'تفصیل',
          qty: 'تعداد',
          rate: 'ریٹ',
          total: 'کل رقم',
          subtotal: 'کل:',
          discount: 'ڈسکاؤنٹ:',
          tax: 'ٹیکس:',
          grandTotal: 'مجموعی بل:',
          paid: 'وصول شدہ:',
          due: 'بقایا (ادھار):',
          thanks: 'تشریف آوری کا شکریہ! — ہائپر ٹیون گیراج اسلام آباد',
        }
      : {
          title: 'HYPERTUNE GARAGE — INVOICE',
          invNo: 'Invoice #:',
          date: 'Date:',
          customer: 'Customer:',
          vehicle: 'Vehicle:',
          payment: 'Payment:',
          item: 'Description',
          qty: 'Qty',
          rate: 'Rate',
          total: 'Total',
          subtotal: 'Subtotal:',
          discount: 'Discount:',
          tax: 'Tax:',
          grandTotal: 'Grand Total:',
          paid: 'Paid:',
          due: 'Balance Due (Udhaar):',
          thanks: 'Thank you for choosing HyperTune Garage Islamabad!',
        };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-800 bg-[#070b12] p-5 sm:p-6 print:max-h-none print:border-0 print:bg-white print:p-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Controls (hidden when printing) */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4 print:hidden">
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
            className={`relative mx-auto overflow-hidden rounded-2xl bg-white p-6 text-slate-900 shadow-lg print:shadow-none ${
              format === 'thermal' ? 'max-w-[300px] text-xs' : 'w-full text-sm'
            }`}
          >
            {/* Background Car Logo + ZEESHAN AUTOS Watermark */}
            <div
              aria-hidden="true"
              className="invoice-watermark pointer-events-none select-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 -rotate-[24deg] flex-col items-center justify-center gap-1 whitespace-nowrap text-slate-900/[0.08]"
            >
              <svg
                viewBox="0 0 120 52"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="invoice-watermark-svg"
                style={{ width: format === 'thermal' ? '64px' : '130px', height: 'auto' }}
              >
                <path
                  d="M14 34L22 18C24.5 13 29.5 10 35 10H76C82 10 87.5 13.2 90.5 18.5L97 29H105C108.5 29 111 31.5 111 35V38C111 39.6 109.6 41 108 41H101.5C100.3 45.1 96.5 48 92 48C87.5 48 83.7 45.1 82.5 41H38.5C37.3 45.1 33.5 48 29 48C24.5 48 20.7 45.1 19.5 41H13C11.3 41 10 39.7 10 38V36C10 34.9 10.9 34 12 34H14Z"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path d="M29 29L35 17H75L84 29H29Z" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
                <circle cx="29" cy="39" r="6" fill="currentColor" />
                <circle cx="92" cy="39" r="6" fill="currentColor" />
              </svg>
              <span
                className="invoice-watermark-text font-black uppercase tracking-[0.16em]"
                style={{ fontSize: format === 'thermal' ? '20px' : '42px', lineHeight: 1 }}
              >
                ZEESHAN AUTOS
              </span>
            </div>
            {/* Header */}
            <div className="border-b-2 border-slate-900 pb-3 text-center">
              <div className="text-lg font-black tracking-wide text-slate-950">
                HT • {SITE_INFO.brandName} GARAGE
              </div>
              <div className="text-[11px] font-semibold text-slate-700">
                {SITE_INFO.islamabadAddress}
              </div>
              <div className="text-[11px] text-slate-600">
                {SITE_INFO.phoneDisplay} • {SITE_INFO.domain}
              </div>
              <div className="mt-2 inline-block rounded bg-slate-900 px-3 py-0.5 text-[11px] font-bold text-white">
                {labels.title}
              </div>
            </div>

            {/* Meta */}
            <div className="mt-3 space-y-1 border-b border-slate-300 pb-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">{labels.invNo}</span>
                <span className="font-mono font-bold">{data.invoice.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{labels.date}</span>
                <span>{data.invoice.created_at}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{labels.customer}</span>
                <span className="font-bold">
                  {data.invoice.customer_name} {data.invoice.customer_phone ? `(${data.invoice.customer_phone})` : ''}
                </span>
              </div>
              {data.vehicleInfo && (
                <div className="flex justify-between">
                  <span className="text-slate-600">{labels.vehicle}</span>
                  <span className="font-semibold">
                    {data.vehicleInfo.plate_number} — {data.vehicleInfo.brand} {data.vehicleInfo.model} ({data.vehicleInfo.job_number})
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">{labels.payment}</span>
                <span className="uppercase font-semibold">{data.invoice.payment_method}</span>
              </div>
            </div>

            {/* Items Table */}
            <table className="mt-3 w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-400 text-slate-700">
                  <th className="py-1.5 text-start">{labels.item}</th>
                  <th className="py-1.5 text-center">{labels.qty}</th>
                  <th className="py-1.5 text-end">{labels.rate}</th>
                  <th className="py-1.5 text-end">{labels.total}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-1.5 pe-2">{item.description}</td>
                    <td className="py-1.5 text-center">{item.qty}</td>
                    <td className="py-1.5 text-end">{Number(item.unit_price).toLocaleString()}</td>
                    <td className="py-1.5 text-end font-semibold">{Number(item.line_total).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="mt-3 space-y-1 border-t-2 border-slate-900 pt-2.5 text-xs">
              <div className="flex justify-between">
                <span>{labels.subtotal}</span>
                <span>PKR {Number(data.invoice.subtotal).toLocaleString()}</span>
              </div>
              {Number(data.invoice.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{labels.discount}</span>
                  <span>- PKR {Number(data.invoice.discount_amount).toLocaleString()}</span>
                </div>
              )}
              {Number(data.invoice.tax_amount) > 0 && (
                <div className="flex justify-between">
                  <span>{labels.tax}</span>
                  <span>+ PKR {Number(data.invoice.tax_amount).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black">
                <span>{labels.grandTotal}</span>
                <span>PKR {Number(data.invoice.grand_total).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>{labels.paid}</span>
                <span>PKR {Number(data.invoice.paid_amount).toLocaleString()}</span>
              </div>
              {Number(data.invoice.due_amount) > 0 && (
                <div className="flex justify-between font-bold text-rose-700">
                  <span>{labels.due}</span>
                  <span>PKR {Number(data.invoice.due_amount).toLocaleString()}</span>
                </div>
              )}
            </div>

            {data.creditNotes.length > 0 && (
              <div className="mt-3 border-t border-dashed border-slate-400 pt-2 text-[11px] text-rose-700">
                <strong>Returns / Credit Notes:</strong>
                {data.creditNotes.map((cn) => (
                  <div key={cn.id}>
                    {cn.credit_note_number}: {cn.qty}x {cn.part_name} (-PKR {Number(cn.refund_amount).toLocaleString()})
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 border-t border-slate-300 pt-2 text-center text-[11px] font-semibold text-slate-600">
              {labels.thanks}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
