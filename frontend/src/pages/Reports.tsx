import { useReducedMotion } from 'framer-motion';
import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Calendar, 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  FileText,
  Filter,
  RefreshCw,
  Package,
  PieChart as PieChartIcon,
  IndianRupee,
  BarChart3
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { format, startOfMonth, endOfMonth, startOfToday, endOfToday, subMonths } from 'date-fns';
import collegeLogo from '../assets/college-logo.png';

interface ReportData {
  totalSales: number;
  totalOrders: number;
  totalPurchases: number;
  topVendor: string;
  topSellingItems: Array<{
    name: string;
    quantity: number;
    revenue: number | null;
  }>;
  vendorSummary: Array<{
    name: string;
    amount: number;
    orderCount: number;
  }>;
  storeOverview: Array<{
    name: string;
    sale: number;
    orders: number;
  }>;
  customerBreakdown?: Array<{
    accountType: string;
    label: string;
    customers: number;
    orders: number;
    revenue: number;
  }>;
}

const Reports: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const [dateRange, setDateRange] = useState({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date())
  });
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ReportData | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const fromStr = dateRange.from.toISOString();
      const toStr = dateRange.to.toISOString();
      const response = await apiFetch(`/api/reports/monthly?from=${fromStr}&to=${toStr}`);
      const result = await response.json();
      // Older reports send the category in quantity and units sold in revenue.
      setData({ ...result, topSellingItems: (result.topSellingItems ?? []).map(
        (item: ReportData['topSellingItems'][number]) => Number.isFinite(Number(item.quantity))
          ? item
          : { ...item, quantity: Number(item.revenue) || 0, revenue: null }
      ) });
    } catch (error) {
      console.error('Error fetching report data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const buildPDF = async () => {
    if (!data) return;
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentW = pageW - margin * 2;

    const moneyPdf = (val: number) =>
      `Rs. ${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

    const periodLabel = `${format(dateRange.from, 'dd MMM yyyy')} - ${format(dateRange.to, 'dd MMM yyyy')}`;
    const generatedAt = format(new Date(), 'dd MMM yyyy, hh:mm a');

    const loadLogoDataUrl = (src: string): Promise<string | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || 128;
            canvas.height = img.naturalHeight || 128;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/png'));
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const logoDataUrl = await loadLogoDataUrl(collegeLogo);

    // Clean White Executive Letterhead (Financial / Corporate Standard)
    let titleX = margin;
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'PNG', margin, 11, 14, 14);
      titleX = margin + 17.5;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('RAJALAKSHMI INSTITUTE OF TECHNOLOGY', titleX, 14.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text('RIT Canteen · Operations & Financial Report', titleX, 20.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Automated POS & Online Store Settlement Summary', titleX, 24.8);

    // Right-aligned Report Metadata
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(22, 76, 162);
    doc.text(`PERIOD: ${periodLabel}`, pageW - margin, 15, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated: ${generatedAt}`, pageW - margin, 20, { align: 'right' });
    doc.text(`Ref: RIT-RPT-${format(dateRange.to, 'yyyyMM')}`, pageW - margin, 24.5, { align: 'right' });

    // Signature Blue Rule
    doc.setDrawColor(22, 76, 162);
    doc.setLineWidth(0.7);
    doc.line(margin, 29, pageW - margin, 29);
    doc.setLineWidth(0.2);

    // Executive KPI Summary Cards (4 clean left-accent cards)
    const netMargin = data.totalSales - data.totalPurchases;
    const avgOrder = data.totalOrders > 0 ? data.totalSales / data.totalOrders : 0;
    const marginPct = data.totalSales > 0 ? (netMargin / data.totalSales) * 100 : 0;

    const kpis: Array<{ label: string; value: string; sub: string; accent: [number, number, number] }> = [
      { label: 'GROSS SALES', value: moneyPdf(data.totalSales), sub: 'All channels combined', accent: [22, 76, 162] },
      { label: 'TOTAL ORDERS', value: data.totalOrders.toLocaleString('en-IN'), sub: `Avg ${moneyPdf(avgOrder)} / bill`, accent: [14, 165, 233] },
      { label: 'PROCUREMENT', value: moneyPdf(data.totalPurchases), sub: 'Vendor & stock bills', accent: [217, 119, 6] },
      { label: 'NET SURPLUS', value: moneyPdf(netMargin), sub: `${marginPct.toFixed(1)}% operating margin`, accent: [16, 185, 129] },
    ];

    const cardGap = 3.5;
    const cardW = (contentW - cardGap * 3) / 4;
    let cursorY = 34;

    kpis.forEach((kpi, idx) => {
      const x = margin + idx * (cardW + cardGap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, cursorY, cardW, 18.5, 1.5, 1.5, 'FD');

      // Left accent bar
      doc.setFillColor(...kpi.accent);
      doc.rect(x, cursorY, 1.4, 18.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label, x + 4, cursorY + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(kpi.value, x + 4, cursorY + 11.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.sub, x + 4, cursorY + 16);
    });

    cursorY += 24.5;

    const addSectionTitle = (title: string, subtitle?: string) => {
      if (cursorY > pageH - 36) {
        doc.addPage();
        cursorY = 16;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(title, margin, cursorY);
      if (subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(subtitle, pageW - margin, cursorY, { align: 'right' });
      }
      cursorY += 2.2;
    };

    // Clean minimalist financial table style (horizontal hairline rules only, no boxy Excel grid)
    const baseTableStyles = {
      margin: { left: margin, right: margin },
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: { top: 1.6, right: 3, bottom: 1.6, left: 3 },
        textColor: [30, 41, 59] as [number, number, number],
        lineColor: [241, 245, 249] as [number, number, number],
        lineWidth: { bottom: 0.2 },
      },
      headStyles: {
        fillColor: [241, 245, 249] as [number, number, number],
        textColor: [15, 23, 42] as [number, number, number],
        fontStyle: 'bold' as const,
        fontSize: 7.5,
        lineColor: [203, 213, 225] as [number, number, number],
        lineWidth: { bottom: 0.4 },
      },
      footStyles: {
        fillColor: [248, 250, 252] as [number, number, number],
        textColor: [15, 23, 42] as [number, number, number],
        fontStyle: 'bold' as const,
        fontSize: 8,
        lineColor: [148, 163, 184] as [number, number, number],
        lineWidth: { top: 0.35, bottom: 0.35 },
      },
      rowPageBreak: 'avoid' as const,
      theme: 'plain' as const,
    };

    // 1. Customer Type Breakdown
    if (data.customerBreakdown && data.customerBreakdown.length > 0) {
      const totalCustSpend = data.customerBreakdown.reduce((s, c) => s + Number(c.revenue || 0), 0);
      const totalCustOrders = data.customerBreakdown.reduce((s, c) => s + Number(c.orders || 0), 0);
      const totalBuyers = data.customerBreakdown.reduce((s, c) => s + Number(c.customers || 0), 0);

      addSectionTitle('1. Customer Type Breakdown', 'Student / Staff / Visitor spend');
      autoTable(doc, {
        ...baseTableStyles,
        startY: cursorY,
        head: [['Account Type', 'Buyers', 'Orders', 'Total Spend', 'Share']],
        body: data.customerBreakdown.map((c) => {
          const share = totalCustSpend > 0 ? (c.revenue / totalCustSpend) * 100 : 0;
          return [
            c.label,
            c.customers.toLocaleString('en-IN'),
            c.orders.toLocaleString('en-IN'),
            moneyPdf(c.revenue),
            `${share.toFixed(1)}%`,
          ];
        }),
        foot: [[
          'Total',
          { content: totalBuyers.toLocaleString('en-IN'), styles: { halign: 'right' } },
          { content: totalCustOrders.toLocaleString('en-IN'), styles: { halign: 'right' } },
          { content: moneyPdf(totalCustSpend), styles: { halign: 'right' } },
          { content: '100.0%', styles: { halign: 'right' } },
        ]],
        columnStyles: {
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
        },
      });
      cursorY = (doc as any).lastAutoTable.finalY + 7;
    }

    // 2. Store / Stall Performance
    if (data.storeOverview && data.storeOverview.length > 0) {
      const totalStallSale = data.storeOverview.reduce((s, st) => s + Number(st.sale || 0), 0);
      const totalStallOrders = data.storeOverview.reduce((s, st) => s + Number(st.orders || 0), 0);

      addSectionTitle('2. Stall Performance', 'Revenue by counter / stall');
      autoTable(doc, {
        ...baseTableStyles,
        startY: cursorY,
        head: [['Stall Name', 'Orders', 'Revenue', 'Avg Order', 'Share']],
        body: data.storeOverview.map((st) => {
          const avg = st.orders > 0 ? st.sale / st.orders : 0;
          const share = totalStallSale > 0 ? (st.sale / totalStallSale) * 100 : 0;
          return [
            st.name,
            st.orders.toLocaleString('en-IN'),
            moneyPdf(st.sale),
            moneyPdf(avg),
            `${share.toFixed(1)}%`,
          ];
        }),
        foot: [[
          'Total',
          { content: totalStallOrders.toLocaleString('en-IN'), styles: { halign: 'right' } },
          { content: moneyPdf(totalStallSale), styles: { halign: 'right' } },
          { content: moneyPdf(totalStallOrders > 0 ? totalStallSale / totalStallOrders : 0), styles: { halign: 'right' } },
          { content: '100.0%', styles: { halign: 'right' } },
        ]],
        columnStyles: {
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
        },
      });
      cursorY = (doc as any).lastAutoTable.finalY + 7;
    }

    // 3. Top Selling Items
    if (data.topSellingItems && data.topSellingItems.length > 0) {
      const totalUnits = data.topSellingItems.reduce((s, i) => s + Number(i.quantity || 0), 0);
      const totalItemRev = data.topSellingItems.reduce((s, i) => s + Number(i.revenue || 0), 0);

      addSectionTitle('3. Top Selling Items', `Top ${data.topSellingItems.length} products`);
      autoTable(doc, {
        ...baseTableStyles,
        startY: cursorY,
        head: [['#', 'Product Name', 'Units Sold', 'Revenue']],
        body: data.topSellingItems.map((item, idx) => [
          String(idx + 1),
          item.name,
          item.quantity.toLocaleString('en-IN'),
          item.revenue == null ? 'Unavailable' : moneyPdf(item.revenue),
        ]),
        foot: [[
          '',
          'Total',
          { content: totalUnits.toLocaleString('en-IN'), styles: { halign: 'right' } },
          { content: moneyPdf(totalItemRev), styles: { halign: 'right' } },
        ]],
        columnStyles: {
          0: { halign: 'center', cellWidth: 12 },
          2: { halign: 'right' },
          3: { halign: 'right' },
        },
      });
      cursorY = (doc as any).lastAutoTable.finalY + 7;
    }

    // 4. Vendor Expenditure Summary
    if (data.vendorSummary && data.vendorSummary.length > 0) {
      const totalVendorSpend = data.vendorSummary.reduce((s, v) => s + Number(v.amount || 0), 0);
      const totalVendorOrders = data.vendorSummary.reduce((s, v) => s + Number(v.orderCount || 0), 0);

      addSectionTitle('4. Vendor Expenditure Summary', 'Procurement & supplier bills');
      autoTable(doc, {
        ...baseTableStyles,
        startY: cursorY,
        head: [['Vendor Name', 'Purchase Orders', 'Spend Amount', 'Share']],
        body: data.vendorSummary.map((v) => {
          const share = totalVendorSpend > 0 ? (v.amount / totalVendorSpend) * 100 : 0;
          return [
            v.name,
            v.orderCount.toLocaleString('en-IN'),
            moneyPdf(v.amount),
            `${share.toFixed(1)}%`,
          ];
        }),
        foot: [[
          'Total',
          { content: totalVendorOrders.toLocaleString('en-IN'), styles: { halign: 'right' } },
          { content: moneyPdf(totalVendorSpend), styles: { halign: 'right' } },
          { content: '100.0%', styles: { halign: 'right' } },
        ]],
        columnStyles: {
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
        },
      });
      cursorY = (doc as any).lastAutoTable.finalY + 8;
    }

    // Consistent Footer across all pages
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('RIT Canteen Administration · Business Report', margin, pageH - 7);
      doc.text(`Page ${i} of ${pageCount}`, pageW - margin, pageH - 7, { align: 'right' });
    }

    doc.save(`RIT_Canteen_Report_${format(dateRange.from, 'yyyyMMdd')}_${format(dateRange.to, 'yyyyMMdd')}.pdf`);
  };

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const downloadPDF = async () => {
    setExporting(true);
    setExportError(false);
    try { await buildPDF(); }
    catch { setExportError(true); }
    finally { setExporting(false); }
  };

  const COLORS_CHART = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  return (
    <div className="p-8 bg-[#f8fafc] min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Business Intelligence</h1>
          <p className="text-slate-500 mt-1">Robust insights and performance analytics</p>
        </div>
        
        <div className="flex gap-4">
          <div className="flex bg-white rounded-xl shadow-sm border border-slate-200 p-1">
            <button 
              onClick={() => setDateRange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) })}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                format(dateRange.from, 'MM-yyyy') === format(new Date(), 'MM-yyyy') 
                ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              This Month
            </button>
            <button 
              onClick={() => setDateRange({ from: startOfMonth(subMonths(new Date(), 1)), to: endOfMonth(subMonths(new Date(), 1)) })}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                format(dateRange.from, 'MM-yyyy') === format(subMonths(new Date(), 1), 'MM-yyyy') 
                ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Last Month
            </button>
          </div>

          <button 
            disabled={!data || loading || exporting} aria-busy={exporting} onClick={downloadPDF}
            className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200 active:scale-95"
          >
            <Download size={18} />
            {exporting ? 'Preparing PDF…' : 'Export PDF'}
          </button>
          {exportError && <p role="alert">Export failed. Try again.</p>}
        </div>
      </div>

      {!data ? (
        <div className="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <RefreshCw size={48} className="text-indigo-200 animate-spin mb-4" />
          <p className="text-slate-400 font-medium">Aggregating business intelligence...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Key Metrics Grid (matching Overview card size & structure) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="admin-panel p-5 transition-shadow hover:shadow-sm">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#152238]">
                <span className="w-[34px] h-[34px] rounded-[11px] bg-[#eaf2ff] text-[#2165ce] grid place-items-center shrink-0">
                  <IndianRupee size={18} />
                </span>
                <span>Total sales</span>
              </div>
              <strong className="block mt-3 mb-0.5 text-[clamp(24px,2.25vw,34px)] leading-[1.15] tracking-[-0.045em] font-bold text-[#152238] tabular-nums">
                ₹{data.totalSales.toLocaleString('en-IN')}
              </strong>
              <small className="text-xs text-[#586780]">For the selected period</small>
            </div>

            <div className="admin-panel p-5 transition-shadow hover:shadow-sm">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#152238]">
                <span className="w-[34px] h-[34px] rounded-[11px] bg-[#def7ef] text-[#087661] grid place-items-center shrink-0">
                  <ShoppingBag size={18} />
                </span>
                <span>Total orders</span>
              </div>
              <strong className="block mt-3 mb-0.5 text-[clamp(24px,2.25vw,34px)] leading-[1.15] tracking-[-0.045em] font-bold text-[#152238] tabular-nums">
                {data.totalOrders.toLocaleString('en-IN')}
              </strong>
              <small className="text-xs text-[#586780]">For the selected period</small>
            </div>

            <div className="admin-panel p-5 transition-shadow hover:shadow-sm">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#152238]">
                <span className="w-[34px] h-[34px] rounded-[11px] bg-[#fff0db] text-[#b15114] grid place-items-center shrink-0">
                  <Package size={18} />
                </span>
                <span>Purchases</span>
              </div>
              <strong className="block mt-3 mb-0.5 text-[clamp(24px,2.25vw,34px)] leading-[1.15] tracking-[-0.045em] font-bold text-[#152238] tabular-nums">
                ₹{data.totalPurchases.toLocaleString('en-IN')}
              </strong>
              <small className="text-xs text-[#586780]">Inventory & vendor bills</small>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top Selling Products Chart */}
            <div className="admin-panel p-5">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-[34px] h-[34px] bg-[#eaf2ff] text-[#164ca2] rounded-[11px] grid place-items-center shrink-0">
                  <TrendingUp size={18} />
                </div>
                <h3 className="text-[17px] font-bold tracking-[-0.03em] text-[#152238]">Highly Sold Items</h3>
              </div>
              
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topSellingItems} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                    <XAxis type="number" hide />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      axisLine={false} 
                      tickLine={false} 
                      width={120}
                      tick={{ fontSize: 12, fontWeight: 600, fill: '#64748b' }}
                    />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar isAnimationActive={!reduceMotion} animationDuration={510} dataKey="quantity" radius={[0, 8, 8, 0]} barSize={32}>
                      {data.topSellingItems.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_CHART[index % COLORS_CHART.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Vendor Contribution Pie Chart */}
            <div className="admin-panel p-5">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-[34px] h-[34px] bg-[#def7ef] text-[#087661] rounded-[11px] grid place-items-center shrink-0">
                  <PieChartIcon size={18} />
                </div>
                <h3 className="text-[17px] font-bold tracking-[-0.03em] text-[#152238]">Vendor Expenditure Share</h3>
              </div>

              <div className="flex flex-col items-center">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie isAnimationActive={!reduceMotion} animationDuration={510}
                        data={data.vendorSummary}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="amount"
                        nameKey="name"
                      >
                        {data.vendorSummary.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS_CHART[index % COLORS_CHART.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-x-12 gap-y-4 mt-4">
                  {data.vendorSummary.slice(0, 4).map((vendor, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS_CHART[index % COLORS_CHART.length] }} />
                      <span className="text-xs font-bold text-slate-600 truncate max-w-[120px]">{vendor.name}</span>
                      <span className="text-xs text-slate-400 font-medium">₹{vendor.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Customer Type Breakdown Table */}
          {data.customerBreakdown && data.customerBreakdown.length > 0 && (
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-8 border-b border-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-50 text-[#164ca2] rounded-xl">
                    <Users size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Customer Type Breakdown</h3>
                    <p className="text-xs text-slate-500">Spending by Student, Staff (Faculty), and Visitor (Member)</p>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50">
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Account Type</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Buyers</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Orders</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Total Spend</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {(() => {
                      const totalSpend = data.customerBreakdown.reduce((s, c) => s + Number(c.revenue || 0), 0);
                      return data.customerBreakdown.map((c) => {
                        const share = totalSpend > 0 ? (c.revenue / totalSpend) * 100 : 0;
                        const badgeClass =
                          c.accountType === 'faculty'
                            ? 'bg-indigo-50 text-indigo-700'
                            : c.accountType === 'member'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700';
                        return (
                          <tr key={c.accountType} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-8 py-5">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${badgeClass}`}>
                                {c.label}
                              </span>
                            </td>
                            <td className="px-8 py-5 font-semibold text-slate-700">{c.customers}</td>
                            <td className="px-8 py-5 font-semibold text-slate-700">{c.orders}</td>
                            <td className="px-8 py-5 text-right font-black text-slate-900">₹{c.revenue.toLocaleString('en-IN')}</td>
                            <td className="px-8 py-5 text-right font-semibold text-slate-500">{share.toFixed(1)}%</td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Detailed Performance Table */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                  <BarChart3 size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Store-wise Performance</h3>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Stall / Store Name</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Orders Fulfilled</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Revenue Generated</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Avg Order Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.storeOverview.map((store, index) => (
                    <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <div className="font-bold text-slate-700">{store.name}</div>
                        <div className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider mt-0.5">Primary Location</div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="text-slate-600 font-semibold">{store.orders} Orders</div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="text-indigo-600 font-black">₹{store.sale.toLocaleString()}</div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="text-slate-500 font-medium">₹{store.orders > 0 ? (store.sale / store.orders).toFixed(0) : 0}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
