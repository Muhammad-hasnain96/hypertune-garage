import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import { PartItem } from './ErpTypes';

interface QrLabelModalProps {
  part: PartItem;
  onClose: () => void;
}

export function QrLabelModal({ part, onClose }: QrLabelModalProps) {
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    const payload = `${part.code} | ${part.name} | ${part.rack_location || 'N/A'} | PKR ${part.retail_price}`;
    QRCode.toDataURL(payload, { width: 180, margin: 1 })
      .then(setQrUrl)
      .catch(() => {});
  }, [part]);

  const handlePrintSticker = () => {
    const el = document.getElementById('qr-sticker-sheet');
    if (!el) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${part.code} Label</title>
  <style>
    @page { size: 60mm 40mm; margin: 2mm; }
    body { margin: 0; font-family: Arial, sans-serif; color: #0f172a; }
    .sticker { display: flex; align-items: center; gap: 8px; border: 1px solid #0f172a; padding: 6px; border-radius: 6px; }
    img { width: 72px; height: 72px; }
    .info { font-size: 9px; line-height: 1.3; }
    .code { font-family: Consolas, monospace; font-weight: 800; font-size: 11px; }
    .name { font-weight: 700; margin-top: 2px; }
    .price { font-weight: 800; font-size: 10px; margin-top: 3px; }
  </style>
</head>
<body>
  <div class="sticker">
    <img src="${qrUrl}" alt="${part.code}" />
    <div class="info">
      <div class="code">${part.code}</div>
      <div class="name">${part.name}</div>
      <div>Loc: ${part.rack_location || 'Workshop'}</div>
      <div class="price">PKR ${Number(part.retail_price).toLocaleString()}</div>
    </div>
  </div>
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-800 bg-[#070b12] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-display text-base font-bold text-white">Part QR / Barcode Label</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div id="qr-sticker-sheet" className="mt-4 flex items-center gap-4 rounded-2xl bg-white p-4 text-slate-950">
          {qrUrl && <img src={qrUrl} alt={part.code} className="h-24 w-24 shrink-0" />}
          <div className="min-w-0 text-xs">
            <p className="font-mono text-sm font-black">{part.code}</p>
            <p className="mt-0.5 font-bold leading-snug">{part.name}</p>
            <p className="mt-1 text-[11px] text-slate-600">Loc: {part.rack_location || 'Workshop'}</p>
            <p className="mt-1 text-sm font-black text-cyan-700">
              PKR {Number(part.retail_price).toLocaleString()}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrintSticker}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>Print Sticker Label</span>
        </button>
      </div>
    </div>
  );
}
