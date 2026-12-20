export interface PrinterConfig {
  printerName: string;
  paperWidth: '58mm' | '80mm';
  autoPrintOnOrder: boolean;
  copies: 1 | 2;
  headerTitle: string;
  footerNote: string;
  showCustomerDetails: boolean;
}

const STORAGE_KEY = 'counterPrinterConfig';

export const DEFAULT_PRINTER_CONFIG: PrinterConfig = {
  printerName: 'Counter Thermal Printer',
  paperWidth: '80mm',
  autoPrintOnOrder: true,
  copies: 1,
  headerTitle: 'RIT CANTEEN',
  footerNote: 'Thank you! Visit again.',
  showCustomerDetails: true,
};

export function getPrinterConfig(): PrinterConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PRINTER_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PRINTER_CONFIG,
      ...parsed,
      paperWidth: parsed.paperWidth === '58mm' ? '58mm' : '80mm',
      copies: parsed.copies === 2 ? 2 : 1,
    };
  } catch {
    return DEFAULT_PRINTER_CONFIG;
  }
}

export function savePrinterConfig(config: PrinterConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function printThermalBill(
  order: any,
  options?: { isReprint?: boolean; reprintCount?: number; qrDataURL?: string }
): void {
  const cfg = getPrinterConfig();
  const widthPx = cfg.paperWidth === '58mm' ? '205px' : '280px';
  const fontSize = cfg.paperWidth === '58mm' ? '11px' : '12px';

  const items = Array.isArray(order.items) ? order.items : [];
  const rows = items
    .map(
      (it: any) =>
        `<tr><td>${it.productName}${it.isParcel ? ' <b>[PARCEL]</b>' : ''}</td><td style="text-align:center">${it.quantity}</td><td style="text-align:right">Rs.${(
          Number(it.price || 0) * Number(it.quantity || 1)
        ).toFixed(2)}</td></tr>`
    )
    .join('');

  const receiptBody = `
    <div class="copy">
      <h2>${cfg.headerTitle || 'RIT CANTEEN'}</h2>
      <div class="sub">Order #${order.displayOrderId || 'NEW'}${order.orderNumber ? ` · ${order.orderNumber}` : ''}</div>
      ${
        options?.isReprint
          ? `<div class="badge">COUNTER REPRINT #${options.reprintCount || 1}</div>`
          : ''
      }
      <div>Date: ${new Date(order.createdAt || Date.now()).toLocaleString()}</div>
      <div>Mode: ${order.serviceMode === 'PARCEL' ? 'PARCEL (TAKEAWAY)' : 'DINE-IN'}${order.billedBy ? ` · Staff: ${order.billedBy}` : ''}</div>
      ${
        cfg.showCustomerDetails
          ? `<div>Customer: ${order.user?.name || 'Walk-in'}</div>`
          : ''
      }
      <div>Payment: ${order.paymentMethod || 'COD'}</div>
      <div class="line"></div>
      <table>
        <thead><tr><th align="left">Item</th><th>Qty</th><th align="right">Amt</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="line"></div>
      ${
        Number(order.parcelCharge || 0) > 0
          ? `<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px"><span>Parcel Packing (Rs.5/item)</span><span>+ Rs.${Number(order.parcelCharge).toFixed(2)}</span></div>`
          : ''
      }
      <div class="tot"><span>TOTAL</span><span>Rs.${Number(order.totalAmount || 0).toFixed(2)}</span></div>
      ${options?.qrDataURL ? `<img class="qr" src="${options.qrDataURL}" />` : ''}
      <div class="line"></div>
      <div class="sub">${cfg.footerNote || 'Thank you! Visit again.'}</div>
    </div>
  `;

  const copiesHtml = cfg.copies === 2 ? `${receiptBody}<div class="cut"></div>${receiptBody}` : receiptBody;

  const html = `
    <html>
      <head>
        <title>Receipt #${order.displayOrderId || ''}</title>
        <style>
          @page { margin: 4mm; }
          body { font-family: monospace; width: ${widthPx}; margin: 0 auto; padding: 10px 6px; color: #111; font-size: ${fontSize}; }
          h2 { text-align: center; margin: 0 0 3px; font-size: 15px; }
          .sub { text-align: center; font-size: 10.5px; color: #444; margin-bottom: 8px; }
          .badge { text-align: center; font-weight: bold; border: 1px solid #111; padding: 2px 6px; margin: 4px auto 8px; width: fit-content; font-size: 10px; }
          .line { border-top: 1px dashed #999; margin: 7px 0; }
          .cut { border-top: 2px dashed #111; margin: 16px 0; }
          table { width: 100%; border-collapse: collapse; font-size: ${fontSize}; }
          th, td { padding: 2.5px 0; }
          .tot { font-size: 14px; font-weight: bold; display: flex; justify-content: space-between; }
          .qr { display: block; margin: 10px auto 4px; width: 120px; height: 120px; }
        </style>
      </head>
      <body>${copiesHtml}</body>
    </html>
  `;

  printHtmlViaIframe(html);
}

export function printKOT(order: {
  displayOrderId?: string;
  serviceMode?: 'DINE_IN' | 'PARCEL';
  billedBy?: string;
  items: Array<{ productName: string; quantity: number; isParcel?: boolean }>;
}): void {
  const cfg = getPrinterConfig();
  const widthPx = cfg.paperWidth === '58mm' ? '205px' : '280px';
  const fontSize = cfg.paperWidth === '58mm' ? '11.5px' : '12.5px';
  const rows = (order.items || [])
    .map(
      (it) =>
        `<tr><td style="font-weight:bold">${it.productName}${it.isParcel ? ' [PARCEL]' : ''}</td><td style="text-align:right;font-weight:bold;font-size:14px">×${it.quantity}</td></tr>`
    )
    .join('');

  const html = `
    <html>
      <head>
        <title>KOT #${order.displayOrderId || 'NEW'}</title>
        <style>
          @page { margin: 4mm; }
          body { font-family: monospace; width: ${widthPx}; margin: 0 auto; padding: 10px 6px; color: #111; font-size: ${fontSize}; }
          h2 { text-align: center; margin: 0 0 3px; font-size: 15px; }
          .badge { text-align: center; font-weight: bold; border: 1.5px solid #111; padding: 3px 8px; margin: 4px auto 8px; width: fit-content; }
          .line { border-top: 1px dashed #999; margin: 7px 0; }
          table { width: 100%; border-collapse: collapse; }
          td { padding: 4px 0; }
        </style>
      </head>
      <body>
        <h2>KITCHEN ORDER (KOT)</h2>
        <div class="badge">${order.serviceMode === 'PARCEL' ? 'PARCEL / TAKEAWAY' : 'DINE-IN'}</div>
        <div>Token: #${order.displayOrderId || 'NEW'} · ${new Date().toLocaleTimeString()}</div>
        ${order.billedBy ? `<div>Cashier: ${order.billedBy}</div>` : ''}
        <div class="line"></div>
        <table><tbody>${rows}</tbody></table>
        <div class="line"></div>
      </body>
    </html>
  `;
  printHtmlViaIframe(html);
}

export function printShiftZReport(
  summary: {
    openingCash: number;
    cashSales: number;
    creditSales: number;
    cashOut: number;
    expectedDrawerCash: number;
    notes?: string;
  },
  actualCountedCash: number | null,
  operatorName: string
): void {
  const cfg = getPrinterConfig();
  const widthPx = cfg.paperWidth === '58mm' ? '205px' : '280px';
  const fontSize = cfg.paperWidth === '58mm' ? '11px' : '12px';
  const variance =
    actualCountedCash != null ? actualCountedCash - summary.expectedDrawerCash : null;

  const html = `
    <html>
      <head>
        <title>Shift Z-Report</title>
        <style>
          @page { margin: 4mm; }
          body { font-family: monospace; width: ${widthPx}; margin: 0 auto; padding: 10px 6px; color: #111; font-size: ${fontSize}; }
          h2 { text-align: center; margin: 0 0 3px; font-size: 15px; }
          .sub { text-align: center; font-size: 10.5px; color: #444; margin-bottom: 8px; }
          .line { border-top: 1px dashed #999; margin: 7px 0; }
          .row { display: flex; justify-content: space-between; padding: 2px 0; }
          .bold { font-weight: bold; }
        </style>
      </head>
      <body>
        <h2>${cfg.headerTitle || 'RIT CANTEEN'}</h2>
        <div class="sub">END OF SHIFT · Z-REPORT</div>
        <div>Date: ${new Date().toLocaleString()}</div>
        <div>Operator: ${operatorName}</div>
        <div class="line"></div>
        <div class="row"><span>Opening Cash</span><span>Rs.${summary.openingCash.toFixed(2)}</span></div>
        <div class="row"><span>COD / Cash Sales</span><span>+ Rs.${summary.cashSales.toFixed(2)}</span></div>
        <div class="row"><span>Petty Cash-Out</span><span>- Rs.${summary.cashOut.toFixed(2)}</span></div>
        <div class="line"></div>
        <div class="row bold"><span>Expected Drawer</span><span>Rs.${summary.expectedDrawerCash.toFixed(2)}</span></div>
        <div class="row"><span>Staff Take-Back (Float)</span><span>Rs.${summary.openingCash.toFixed(2)}</span></div>
        <div class="row bold"><span>Payable to Management</span><span>Rs.${Math.max(0, summary.cashSales - summary.cashOut).toFixed(2)}</span></div>
        ${
          actualCountedCash != null
            ? `<div class="row"><span>Actual Counted</span><span>Rs.${actualCountedCash.toFixed(2)}</span></div>
               <div class="row bold"><span>Variance</span><span>${variance! >= 0 ? '+' : ''}Rs.${variance!.toFixed(2)}</span></div>`
            : ''
        }
        <div class="line"></div>
        <div class="row"><span>Credit Issued (Due)</span><span>Rs.${summary.creditSales.toFixed(2)}</span></div>
        ${summary.notes ? `<div class="line"></div><div>Notes: ${summary.notes}</div>` : ''}
        <div class="line"></div>
        <div class="sub">Shift Closed · ${cfg.printerName}</div>
      </body>
    </html>
  `;
  printHtmlViaIframe(html);
}

function printHtmlViaIframe(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc && iframe.contentWindow) {
    doc.open();
    doc.write(html);
    doc.close();
    iframe.contentWindow.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 150);
  }
}
