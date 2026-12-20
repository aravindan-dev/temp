import mockDataRaw from './mock-data.md?raw';

type AnyRecord = Record<string, any>;

function parseMockMarkdown(md: string): Record<string, any> {
  const result: Record<string, any> = {};
  const pattern = /<!--\s*key:\s*([a-zA-Z0-9_-]+)\s*-->\s*```json\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(md)) !== null) {
    try {
      result[match[1]] = JSON.parse(match[2]);
    } catch (err) {
      console.error(`[counterMock] Failed to parse "${match[1]}":`, err);
    }
  }
  return result;
}

export function enableCounterMockData(): void {
  const raw = parseMockMarkdown(mockDataRaw);
  const now = Date.now();

  let categories: AnyRecord[] = Array.isArray(raw.categories) ? [...raw.categories] : [];
  let products: AnyRecord[] = Array.isArray(raw.products) ? [...raw.products] : [];
  const customers: AnyRecord[] = Array.isArray(raw.customers) ? [...raw.customers] : [];
  const terminals: AnyRecord[] = Array.isArray(raw.terminals) ? raw.terminals : [];
  let workers: AnyRecord[] = Array.isArray(raw.workers) ? [...raw.workers] : [];
  let orders: AnyRecord[] = (Array.isArray(raw.orders) ? raw.orders : []).map((o: AnyRecord) => ({
    ...o,
    printedAt: o.printedMinutesAgo != null ? new Date(now - o.printedMinutesAgo * 60_000).toISOString() : o.printedAt || null,
    createdAt: new Date(now - (o.minutesAgo || 0) * 60_000).toISOString(),
  }));
  let openingCash = 1000;
  let cashOut = 0;
  let cashNotes = '';
  let settledAt: string | null = null;
  let settledBy: string | null = null;
  let actualCountedCash: number | null = null;
  let nextDisplayId = 443;

  const paginate = (rows: AnyRecord[], q: URLSearchParams) => {
    const search = (q.get('search') || '').trim().toLowerCase();
    const status = q.get('status') || '';
    const paymentType = q.get('paymentType') || '';
    const filtered = rows.filter((r) => {
      if (search && !JSON.stringify(r).toLowerCase().includes(search)) return false;
      if (status && r.status && r.status.toUpperCase() !== status.toUpperCase()) return false;
      if (paymentType && r.paymentMethod && r.paymentMethod.toUpperCase() !== paymentType.toUpperCase()) return false;
      return true;
    });
    const size = Number(q.get('size')) || 20;
    const page = Number(q.get('page')) || 0;
    const start = page * size;
    return {
      content: filtered.slice(start, start + size),
      totalElements: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / size)),
    };
  };

  const buildCashSummary = () => {
    const active = orders.filter((o) => String(o.status || '').toUpperCase() !== 'CANCELLED');
    const cashSales = active
      .filter((o) => ['CASH', 'COD'].includes(String(o.paymentMethod || '').toUpperCase()))
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const creditSales = active
      .filter((o) => String(o.paymentMethod || '').toUpperCase() === 'CREDIT')
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const staffTakeBack = openingCash;
    const managementPayable = Math.max(0, cashSales - cashOut);
    return {
      registerDate: new Date().toISOString().slice(0, 10),
      openingCash,
      cashSales,
      creditSales,
      onlineSales: 0,
      cashOut,
      notes: cashNotes,
      expectedDrawerCash: openingCash + cashSales - cashOut,
      staffTakeBack,
      managementPayable,
      settledAt,
      settledBy,
      actualCountedCash,
      openedBy: sessionStorage.getItem('counterUserName') || 'Krishna',
    };
  };

  const originalFetch = window.fetch.bind(window);

  const syncOrderToBridge = (order: AnyRecord) => {
    originalFetch('/__dev-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    }).catch(() => {});
  };

  const buildWorkersWithStats = () =>
    workers.map((w) => {
      const wOrders = orders.filter(
        (o) => String(o.billedBy || '').toLowerCase() === String(w.name || '').toLowerCase()
      );
      return {
        ...w,
        ordersCount: wOrders.length,
        salesTotal: wOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0),
      };
    });

  const syncPosStateToBridge = () => {
    const activeName = sessionStorage.getItem('counterUserName') || workers[0]?.name || 'Krishna';
    const activeWorkerObj =
      workers.find((w) => w.name.toLowerCase() === activeName.toLowerCase()) || {
        name: activeName,
        role: 'Counter Cashier',
        counter: 'Main Counter 1',
        shift: 'Morning (7AM–2PM)',
        onDuty: true,
      };
    originalFetch('/__dev-pos-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activeWorker: { ...activeWorkerObj, loggedInAt: new Date().toISOString() },
        workers: buildWorkersWithStats(),
        cashRegister: buildCashSummary(),
        posOrdersCount: orders.filter((o) => o.orderType === 'COUNTER_ORDER' || ['COD', 'CASH', 'CREDIT'].includes(String(o.paymentMethod || '').toUpperCase())).length,
        updatedAt: new Date().toISOString(),
      }),
    }).catch(() => {});
  };

  const syncInventoryToBridge = () => {
    originalFetch('/__dev-inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products, categories, updatedAt: new Date().toISOString() }),
    }).catch(() => {});
  };

  syncPosStateToBridge();

  window.fetch = async (resource: RequestInfo | URL, options?: RequestInit) => {
    const urlStr = resource instanceof Request ? resource.url : resource.toString();
    let url: URL;
    try {
      url = new URL(urlStr, window.location.href);
    } catch {
      return originalFetch(resource, options);
    }

    if (!url.pathname.startsWith('/api/') || url.pathname === '/api/system/login') {
      return originalFetch(resource, options);
    }

    await new Promise((r) => setTimeout(r, 120));

    const path = url.pathname.replace(/^\/api/, '');
    const method = (options?.method || 'GET').toUpperCase();
    const q = url.searchParams;

    if (method !== 'GET') {
      const body = options?.body ? JSON.parse(String(options.body)) : {};

      if (path === '/orders' && method === 'POST') {
        const items: AnyRecord[] = Array.isArray(body.items) ? body.items : [];
        items.forEach((it) => {
          products = products.map((p) =>
            p.id === it.productId ? { ...p, stock: Math.max(0, Number(p.stock || 0) - Number(it.quantity || 1)) } : p
          );
        });
        const selectedUser = customers.find((c) => c.id === Number(body.userId)) || {
          id: 1,
          name: body.customerName || 'Counter Walk-in',
          mobileNumber: body.customerMobile || '9043941910',
        };
        const newOrder = {
          id: Date.now(),
          displayOrderId: String(nextDisplayId++),
          orderNumber: `ORD-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
          totalAmount: Number(body.totalAmount || 0),
          status: body.status || 'COMPLETED',
          paymentMethod: body.paymentMethod || 'COD',
          orderType: body.orderType || 'COUNTER_ORDER',
          serviceMode: body.serviceMode || 'DINE_IN',
          discountAmount: Number(body.discountAmount || 0),
          billedBy: body.billedBy || 'Counter Staff',
          reprintCount: 0,
          createdAt: new Date().toISOString(),
          user: selectedUser,
          items,
        };
        orders = [newOrder, ...orders];
        syncOrderToBridge(newOrder);
        syncPosStateToBridge();
        syncInventoryToBridge();
        return Response.json(newOrder, { status: 201 });
      }

      const orderStatus = path.match(/^\/orders\/(\d+)\/status$/);
      if (orderStatus && method === 'PATCH') {
        const id = Number(orderStatus[1]);
        orders = orders.map((o) =>
          o.id === id
            ? {
                ...o,
                status: body.status || o.status,
                paymentMethod: body.paymentMethod || o.paymentMethod,
              }
            : o
        );
        const updated = orders.find((o) => o.id === id);
        if (updated) syncOrderToBridge(updated);
        return Response.json({ success: true });
      }

      const orderReprint = path.match(/^\/orders\/(\d+)\/reprint$/);
      if (orderReprint && method === 'POST') {
        const id = Number(orderReprint[1]);
        let count = 1;
        orders = orders.map((o) => {
          if (o.id === id) {
            count = Number(o.reprintCount || 0) + 1;
            return { ...o, reprintCount: count, lastReprintedAt: new Date().toISOString() };
          }
          return o;
        });
        const updated = orders.find((o) => o.id === id);
        if (updated) syncOrderToBridge(updated);
        return Response.json({ success: true, reprintCount: count });
      }

      const orderCancel = path.match(/^\/orders\/(\d+)\/cancel$/);
      if (orderCancel && method === 'POST') {
        const id = Number(orderCancel[1]);
        orders = orders.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o));
        const updated = orders.find((o) => o.id === id);
        if (updated) syncOrderToBridge(updated);
        return Response.json({ success: true });
      }

      const orderEdit = path.match(/^\/orders\/(\d+)$/);
      if (orderEdit && method === 'PUT') {
        const id = Number(orderEdit[1]);
        orders = orders.map((o) => (o.id === id ? { ...o, ...body, id } : o));
        return Response.json({ success: true });
      }

      if (path === '/counter/cash-register/opening' && method === 'POST') {
        openingCash = Math.max(0, Number(body.openingCash) || 0);
        settledAt = null;
        syncPosStateToBridge();
        return Response.json(buildCashSummary());
      }

      if (path === '/counter/cash-register/cash-out' && method === 'POST') {
        const amt = Math.max(0, Number(body.amount) || 0);
        cashOut += amt;
        const noteText = String(body.note || '').trim();
        cashNotes = (cashNotes ? cashNotes + ' | ' : '') + `Cash-out ₹${amt}${noteText ? ` (${noteText})` : ''}`;
        syncPosStateToBridge();
        return Response.json(buildCashSummary());
      }

      if (path === '/counter/cash-register/settle' && method === 'POST') {
        settledAt = new Date().toISOString();
        settledBy = body.settledBy || sessionStorage.getItem('counterUserName') || 'Krishna';
        actualCountedCash = body.actualCountedCash != null ? Number(body.actualCountedCash) : null;
        syncPosStateToBridge();
        return Response.json(buildCashSummary());
      }

      if (path === '/pos/active-worker' && method === 'POST') {
        if (body.name) sessionStorage.setItem('counterUserName', String(body.name));
        syncPosStateToBridge();
        return Response.json({ success: true });
      }

      if (path === '/products' && method === 'POST') {
        const created = { ...body, id: Date.now(), active: body.active ?? true };
        products = [created, ...products];
        syncInventoryToBridge();
        return Response.json(created, { status: 201 });
      }

      const stockToggle = path.match(/^\/products\/(\d+)\/toggle-stock$/);
      if (stockToggle && method === 'PATCH') {
        const id = Number(stockToggle[1]);
        products = products.map((p) => (p.id === id ? { ...p, stock: p.stock > 0 ? 0 : 10 } : p));
        syncInventoryToBridge();
        return Response.json({ success: true });
      }

      const prodMatch = path.match(/^\/products\/(\d+)$/);
      if (prodMatch && method === 'PUT') {
        const id = Number(prodMatch[1]);
        products = products.map((p) => (p.id === id ? { ...p, ...body, id } : p));
        syncInventoryToBridge();
        return Response.json({ success: true });
      }
      if (prodMatch && method === 'DELETE') {
        const id = Number(prodMatch[1]);
        products = products.filter((p) => p.id !== id);
        syncInventoryToBridge();
        return Response.json({ success: true });
      }

      if (path === '/base-items' && method === 'POST') {
        const created = { ...body, id: Date.now(), active: body.active ?? true };
        categories = [created, ...categories];
        syncInventoryToBridge();
        return Response.json(created, { status: 201 });
      }

      const catMatch = path.match(/^\/base-items\/(\d+)$/);
      if (catMatch && method === 'PUT') {
        const id = Number(catMatch[1]);
        categories = categories.map((c) => (c.id === id ? { ...c, ...body, id } : c));
        syncInventoryToBridge();
        return Response.json({ success: true });
      }

      if (path === '/workers' && method === 'POST') {
        const created = { ...body, id: Date.now(), onDuty: body.onDuty ?? true };
        workers = [created, ...workers];
        syncPosStateToBridge();
        return Response.json(created, { status: 201 });
      }

      const workerMatch = path.match(/^\/workers\/(\d+)$/);
      if (workerMatch && method === 'PUT') {
        const id = Number(workerMatch[1]);
        workers = workers.map((w) => (w.id === id ? { ...w, ...body, id } : w));
        syncPosStateToBridge();
        return Response.json({ success: true });
      }
      if (workerMatch && method === 'DELETE') {
        const id = Number(workerMatch[1]);
        workers = workers.filter((w) => w.id !== id);
        syncPosStateToBridge();
        return Response.json({ success: true });
      }

      return Response.json({ success: true });
    }

    if (method === 'GET' && (path === '/products' || path === '/products/categories' || path === '/base-items')) {
      try {
        const invRes = await originalFetch('/__dev-inventory');
        if (invRes.ok) {
          const inv = await invRes.json();
          if (Array.isArray(inv?.products) && inv.products.length > 0) {
            const localImgByName = new Map(
              products.map((p) => [String(p.name || '').toLowerCase(), p.imageData])
            );
            products = inv.products.map((p: AnyRecord) => ({
              ...p,
              imageData: p.imageData || p.imageUrl || localImgByName.get(String(p.name || '').toLowerCase()),
            }));
          }
          if (Array.isArray(inv?.categories) && inv.categories.length > 0) {
            categories = inv.categories;
          }
        }
      } catch {
        // Ignore bridge read errors
      }
    }

    switch (path) {
      case '/products':
        return Response.json(paginate(products, q));
      case '/products/categories': {
        const names = new Set<string>(
          categories.filter((c) => c.active !== false).map((c) => String(c.name))
        );
        products.forEach((p) => {
          if (p.category) names.add(String(p.category));
        });
        return Response.json(Array.from(names));
      }
      case '/base-items':
        return Response.json(paginate(categories, q));
      case '/orders/all':
        return Response.json(paginate(orders, q));
      case '/auth/users':
        return Response.json(paginate(customers, q));
      case '/counter/cash-register/today':
        return Response.json(buildCashSummary());
      case '/workers': {
        let mergedWorkers = [...workers];
        try {
          const staffRes = await originalFetch('/__dev-staff');
          if (staffRes.ok) {
            const staffList = await staffRes.json();
            if (Array.isArray(staffList)) {
              const seen = new Set(mergedWorkers.map((w) => String(w.name || '').toLowerCase()));
              staffList.forEach((s: AnyRecord) => {
                const nm = String(s.name || '').trim();
                if (nm && !seen.has(nm.toLowerCase())) {
                  seen.add(nm.toLowerCase());
                  mergedWorkers.push({
                    id: s.id || Date.now(),
                    name: nm,
                    role: s.role || 'Counter Cashier',
                    counter: 'Main Counter 1',
                    shift: 'Morning (7AM–2PM)',
                    mobile: s.mobile || '',
                    onDuty: true,
                  });
                }
              });
            }
          }
        } catch {
          // Ignore
        }
        return Response.json(
          mergedWorkers.map((w) => {
            const wOrders = orders.filter(
              (o) => String(o.billedBy || '').toLowerCase() === String(w.name || '').toLowerCase()
            );
            return {
              ...w,
              ordersCount: wOrders.length,
              salesTotal: wOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0),
            };
          })
        );
      }
      case '/terminals':
        return Response.json(
          terminals.map((t) => ({
            ...t,
            lastHeartbeatAt:
              t.paired && t.lastHeartbeatSecondsAgo != null
                ? new Date(Date.now() - Number(t.lastHeartbeatSecondsAgo) * 1000).toISOString()
                : null,
          }))
        );
      default: {
        const termScanMatch = path.match(/^\/terminals\/(\d+)\/scan-history$/);
        if (termScanMatch) {
          const tid = Number(termScanMatch[1]);
          const term = terminals.find((t) => t.id === tid);
          if (!term) return Response.json({ message: 'Not found' }, { status: 404 });
          const scans = orders.filter((o) => {
            const pm = String(o.paymentMethod || '').toUpperCase();
            const isCounter = o.orderType === 'COUNTER_ORDER' || pm === 'COD' || pm === 'CASH' || pm === 'CREDIT';
            if (isCounter) return false;
            return (
              o.printedTerminalId === tid ||
              (o.printedTerminalName && o.printedTerminalName === term.name) ||
              (o.printedDeviceId && term.deviceId && o.printedDeviceId === term.deviceId)
            );
          });
          return Response.json({
            terminalId: term.id,
            terminalName: term.name,
            scans,
          });
        }
        return Response.json([]);
      }
    }
  };

  console.info('[counterMock] Mock mode enabled from src/data/mock-data.md');
}
