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
      console.error(`[mockServer] Failed to parse JSON block for key "${match[1]}":`, err);
    }
  }
  return result;
}

export function isMockModeEnabled(): boolean {
  if (import.meta.env.MODE === 'showcase') return false;
  return localStorage.getItem('useMockData') !== 'false';
}

export function enableMockDataFromMarkdown(): void {
  const raw = parseMockMarkdown(mockDataRaw);
  const now = Date.now();

  const stalls: AnyRecord[] = Array.isArray(raw.stalls) ? raw.stalls : [];
  const vendors: AnyRecord[] = Array.isArray(raw.vendors) ? raw.vendors : [];
  let products: AnyRecord[] = (Array.isArray(raw.products) ? raw.products : []).map((p: AnyRecord) => ({
    ...p,
    stalls: (p.stallIds || []).map((id: number) => stalls.find((s) => s.id === id)).filter(Boolean),
  }));

  const hydrateOrder = (o: AnyRecord): AnyRecord => {
    const createdMs = o.minutesAgo != null
      ? now - o.minutesAgo * 60_000
      : o.daysAgo != null
        ? now - o.daysAgo * 86_400_000
        : now;
    const printedMs = o.printedMinutesAgo != null ? now - o.printedMinutesAgo * 60_000 : null;
    const fullUser = o.user?.id
      ? customers.find((c: AnyRecord) => c.id === o.user.id)
      : null;
    return {
      ...o,
      user: fullUser ? { ...fullUser, ...o.user } : o.user,
      printedAt: printedMs ? new Date(printedMs).toISOString() : o.printedAt || null,
      createdAt: new Date(createdMs).toISOString(),
    };
  };

  let openingCash = 1000;

  const customers: AnyRecord[] = (Array.isArray(raw.customers) ? raw.customers : []).map((c: AnyRecord) => ({
    ...c,
    createdAt: new Date(now - c.id * 86_400_000).toISOString(),
  }));

  let liveOrders: AnyRecord[] = (Array.isArray(raw.orders) ? raw.orders : []).map(hydrateOrder);
  const archivedOrders: AnyRecord[] = (Array.isArray(raw.archivedOrders) ? raw.archivedOrders : []).map(hydrateOrder);
  const purchases: AnyRecord[] = (Array.isArray(raw.purchases) ? raw.purchases : []).map((po: AnyRecord, idx: number) => {
    const vendor = vendors.find((v) => v.id === po.vendorId) || vendors[0];
    const dateIso = new Date(now - idx * 86_400_000).toISOString();
    return { ...po, vendor, date: dateIso.slice(0, 10), createdAt: dateIso };
  });
  let notifications: AnyRecord[] = Array.isArray(raw.notifications) ? [...raw.notifications] : [];
  let coupons: AnyRecord[] = Array.isArray(raw.coupons) ? [...raw.coupons] : [];
  const terminals: AnyRecord[] = (Array.isArray(raw.terminals) ? raw.terminals : []).map((t: AnyRecord) => ({
    ...t,
    lastHeartbeatAt:
      t.lastHeartbeatSecondsAgo != null
        ? new Date(now - Number(t.lastHeartbeatSecondsAgo) * 1000).toISOString()
        : t.lastHeartbeatAt || null,
  }));
  let baseItems: AnyRecord[] = Array.isArray(raw.baseItems) ? raw.baseItems : [];
  const drafts: AnyRecord[] = Array.isArray(raw.drafts) ? raw.drafts : [];
  const managers: AnyRecord[] = Array.isArray(raw.managers) ? raw.managers : [];
  let staff: AnyRecord[] = (Array.isArray(raw.staff) ? raw.staff : []).map((s: AnyRecord) => ({
    ...s,
    stall: stalls.find((st) => st.id === s.stallId) || stalls[0],
  }));
  const feedback: AnyRecord = raw.feedback || { averageRating: 0, totalReviews: 0, distribution: [], ratedItems: [], details: [] };
  const dashboard: AnyRecord = raw.dashboard || {};
  const purchaseSummary: AnyRecord = raw.purchaseSummary || {};
  const procurement: AnyRecord = raw.procurement || {};
  const paymentGateway: AnyRecord = raw.paymentGateway || { testMode: true, mode: 'TEST', configured: false };

  const storeOverview = stalls.map((s) => ({
    name: s.name,
    sale: s.sale ?? s.sales ?? 0,
    orders: s.orders ?? 0,
    taxes: s.taxes ?? 0,
    purchase: s.purchase ?? 0,
  }));

  const paginate = (rows: AnyRecord[], q: URLSearchParams) => {
    const search = (q.get('search') || '').trim().toLowerCase();
    const status = q.get('status') || '';
    const paymentType = q.get('paymentType') || '';
    const accountType = (q.get('accountType') || '').trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (search && !JSON.stringify(r).toLowerCase().includes(search)) return false;
      if (status && r.status && r.status.toUpperCase() !== status.toUpperCase()) return false;
      if (paymentType && r.paymentMethod && r.paymentMethod.toUpperCase() !== paymentType.toUpperCase()) return false;
      if (accountType) {
        const rowType = String(r.accountType || 'student').toLowerCase();
        if (rowType !== accountType) return false;
      }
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

  const buildCustomerBreakdown = (factor = 1) => {
    const defs = [
      { accountType: 'student', label: 'Student' },
      { accountType: 'faculty', label: 'Staff' },
      { accountType: 'member', label: 'Visitor' },
    ];
    const orderRows = liveOrders.filter((o) => String(o.status || '').toUpperCase() !== 'CANCELLED');
    return defs.map(({ accountType, label }) => {
      const matchedUsers = new Set(
        customers
          .filter((c) => String(c.accountType || 'student').toLowerCase() === accountType)
          .map((c) => c.id)
      );
      const matchedOrders = orderRows.filter((o) => o.user && matchedUsers.has(o.user.id));
      const uniqueBuyers = new Set(matchedOrders.map((o) => o.user.id)).size;
      const revenue = matchedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      return {
        accountType,
        label,
        customers: uniqueBuyers,
        registeredCount: matchedUsers.size,
        orders: Math.round(matchedOrders.length * factor),
        revenue: Math.round(revenue * factor),
      };
    });
  };

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (resource: RequestInfo | URL, options?: RequestInit) => {
    const urlStr = resource instanceof Request ? resource.url : resource.toString();
    let url: URL;
    try {
      url = new URL(urlStr, window.location.href);
    } catch {
      return originalFetch(resource, options);
    }

    // Only intercept /api/ requests (never Vite modules, HMR, or static assets)
    if (!url.pathname.startsWith('/api/')) {
      return originalFetch(resource, options);
    }

    // Allow real login requests to pass through
    if (url.pathname === '/api/system/login') {
      return originalFetch(resource, options);
    }

    // Brief realistic latency so circular loading spinners are briefly visible
    await new Promise((resolve) => setTimeout(resolve, 140));

    const path = url.pathname.replace(/^\/api/, '');
    const method = (options?.method || 'GET').toUpperCase();
    const q = url.searchParams;

    if (method === 'GET' && (path.startsWith('/orders') || path.startsWith('/reports') || path.startsWith('/dashboard'))) {
      try {
        const bridgeRes = await originalFetch('/__dev-orders');
        if (bridgeRes.ok) {
          const bridgeOrders = await bridgeRes.json();
          if (Array.isArray(bridgeOrders) && bridgeOrders.length > 0) {
            const byId = new Map<number, AnyRecord>();
            liveOrders.forEach((o) => byId.set(o.id, o));
            bridgeOrders.forEach((bo: AnyRecord) => {
              const existing = byId.get(bo.id);
              byId.set(bo.id, existing ? { ...existing, ...bo } : bo);
            });
            liveOrders = Array.from(byId.values()).sort(
              (a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '')
            );
          }
        }
      } catch {
        // Ignore bridge read errors
      }
    }

    if (method === 'GET' && (path.startsWith('/products') || path.startsWith('/base-items'))) {
      try {
        const invRes = await originalFetch('/__dev-inventory');
        if (invRes.ok) {
          const inv = await invRes.json();
          if (Array.isArray(inv?.products) && inv.products.length > 0) {
            products = inv.products;
          }
          if (Array.isArray(inv?.categories) && inv.categories.length > 0) {
            baseItems = inv.categories;
          }
        }
      } catch {
        // Ignore bridge read errors
      }
    }

    const syncAdminInventoryToBridge = () => {
      originalFetch('/__dev-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products, categories: baseItems, updatedAt: new Date().toISOString() }),
      }).catch(() => {});
    };

    // Interactive mutations in memory
    if (method !== 'GET') {
      const statusMatch = path.match(/^\/orders\/(\d+)\/status$/);
      if (statusMatch && method === 'PATCH') {
        const id = Number(statusMatch[1]);
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        liveOrders = liveOrders.map((o) => (o.id === id ? { ...o, status: body.status || o.status } : o));
        return Response.json({ success: true });
      }
      const cancelMatch = path.match(/^\/orders\/(\d+)\/cancel$/);
      if (cancelMatch && method === 'POST') {
        const id = Number(cancelMatch[1]);
        liveOrders = liveOrders.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o));
        return Response.json({ success: true });
      }
      const orderEditMatch = path.match(/^\/orders\/(\d+)$/);
      if (orderEditMatch && method === 'PUT') {
        const id = Number(orderEditMatch[1]);
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        liveOrders = liveOrders.map((o) => (o.id === id ? { ...o, ...body, id } : o));
        return Response.json({ success: true });
      }
      if (path === '/counter/cash-register/opening' && method === 'POST') {
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        openingCash = Math.max(0, Number(body.openingCash) || 0);
        const nonCancelled = liveOrders.filter((o) => String(o.status || '').toUpperCase() !== 'CANCELLED');
        const cashSales = nonCancelled
          .filter((o) => ['CASH', 'COD'].includes(String(o.paymentMethod || '').toUpperCase()))
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const creditSales = nonCancelled
          .filter((o) => String(o.paymentMethod || '').toUpperCase() === 'CREDIT')
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        return Response.json({
          registerDate: new Date(now).toISOString().slice(0, 10),
          openingCash,
          cashSales,
          creditSales,
          onlineSales: 0,
          cashOut: 0,
          expectedDrawerCash: openingCash + cashSales,
          openedBy: body.openedBy || 'Admin',
        });
      }
      if (path === '/counter/cash-register/settle' && method === 'POST') {
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        const settlePatch = {
          settledAt: new Date().toISOString(),
          settledBy: body.settledBy || 'Admin',
          actualCountedCash: body.actualCountedCash != null ? Number(body.actualCountedCash) : null,
        };
        try {
          const stRes = await originalFetch('/__dev-pos-state');
          const st = stRes.ok ? await stRes.json() : {};
          await originalFetch('/__dev-pos-state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...st,
              cashRegister: { ...(st.cashRegister || {}), ...settlePatch },
            }),
          });
        } catch {
          // Ignore
        }
        return Response.json({ success: true, ...settlePatch });
      }
      if (path.startsWith('/notifications/mark-all-read')) {
        notifications = [];
        return Response.json({ success: true });
      }
      const notifMatch = path.match(/^\/notifications\/mark-read\/(\d+)$/);
      if (notifMatch) {
        const id = Number(notifMatch[1]);
        notifications = notifications.filter((n) => n.id !== id);
        return Response.json({ success: true });
      }
      if (path === '/coupons' && method === 'POST') {
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        const created = {
          id: Date.now(),
          code: String(body.code || 'NEWCODE').toUpperCase(),
          rewardAmount: Number(body.rewardAmount) || 0,
          expiryDate: body.expiryDate || new Date(now + 7 * 86_400_000).toISOString(),
          maxClaims: Number(body.maxClaims) || 100,
          currentClaims: 0,
          isActive: true,
          description: body.description || '',
          createdAt: new Date(now).toISOString(),
        };
        coupons = [created, ...coupons];
        return Response.json(created, { status: 201 });
      }
      const couponToggle = path.match(/^\/coupons\/(\d+)\/toggle$/);
      if (couponToggle && method === 'PATCH') {
        const id = Number(couponToggle[1]);
        coupons = coupons.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c));
        return Response.json({ success: true });
      }
      const couponDel = path.match(/^\/coupons\/(\d+)$/);
      if (couponDel && method === 'DELETE') {
        const id = Number(couponDel[1]);
        coupons = coupons.filter((c) => c.id !== id);
        return Response.json({ success: true });
      }
      if (path === '/products' && method === 'POST') {
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        const created = {
          ...body,
          id: Date.now(),
          active: body.active ?? true,
          stalls: body.counter
            ? stalls.filter((s) => s.name === body.counter)
            : body.stalls || [],
        };
        products = [created, ...products];
        syncAdminInventoryToBridge();
        return Response.json(created, { status: 201 });
      }
      const stockToggle = path.match(/^\/products\/(\d+)\/toggle-stock$/);
      if (stockToggle && method === 'PATCH') {
        const id = Number(stockToggle[1]);
        products = products.map((p) => (p.id === id ? { ...p, stock: p.stock > 0 ? 0 : 10 } : p));
        syncAdminInventoryToBridge();
        return Response.json({ success: true });
      }
      const prodMatch = path.match(/^\/products\/(\d+)$/);
      if (prodMatch && method === 'PUT') {
        const id = Number(prodMatch[1]);
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        products = products.map((p) => (p.id === id ? { ...p, ...body, id } : p));
        syncAdminInventoryToBridge();
        return Response.json({ success: true });
      }
      if (prodMatch && method === 'DELETE') {
        const id = Number(prodMatch[1]);
        products = products.filter((p) => p.id !== id);
        syncAdminInventoryToBridge();
        return Response.json({ success: true });
      }
      if (path === '/base-items' && method === 'POST') {
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        const created = { ...body, id: Date.now(), active: body.active ?? true };
        baseItems = [created, ...baseItems];
        syncAdminInventoryToBridge();
        return Response.json(created, { status: 201 });
      }
      const baseMatch = path.match(/^\/base-items\/(\d+)$/);
      if (baseMatch && method === 'PUT') {
        const id = Number(baseMatch[1]);
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        baseItems = baseItems.map((b) => (b.id === id ? { ...b, ...body, id } : b));
        syncAdminInventoryToBridge();
        return Response.json({ success: true });
      }
      if (baseMatch && method === 'DELETE') {
        const id = Number(baseMatch[1]);
        baseItems = baseItems.filter((b) => b.id !== id);
        syncAdminInventoryToBridge();
        return Response.json({ success: true });
      }
      if (path === '/system/staff' && method === 'POST') {
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        const created = {
          ...body,
          id: Date.now(),
          role: 'STAFF',
          permissions: Array.isArray(body.permissions) ? body.permissions : [],
          stall: stalls[0],
        };
        staff = [created, ...staff];
        originalFetch('/__dev-staff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(staff),
        }).catch(() => {});
        return Response.json(created, { status: 201 });
      }
      const staffDel = path.match(/^\/system\/staff\/(\d+)$/);
      if (staffDel && method === 'DELETE') {
        const id = Number(staffDel[1]);
        staff = staff.filter((s) => Number(s.id) !== id);
        originalFetch('/__dev-staff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(staff),
        }).catch(() => {});
        return Response.json({ success: true });
      }
      return Response.json({ success: true, mock: true });
    }

    // GET endpoints
    switch (path) {
      case '/dashboard/stats': {
        const from = Date.parse(q.get('from') || '');
        const to = Date.parse(q.get('to') || '');
        const days = !Number.isNaN(from) && !Number.isNaN(to)
          ? Math.max(1, Math.round((to - from) / 86_400_000))
          : 1;
        const factor = days === 1 && q.get('from')?.slice(0, 10) !== new Date().toISOString().slice(0, 10)
          ? 0.86
          : days;
        const stats = dashboard.stats || {};
        return Response.json({
          stats: {
            ...stats,
            periodRevenue: Math.round((stats.periodRevenue || 0) * factor),
            periodStoreRevenue: Math.round((stats.periodStoreRevenue || 0) * factor),
            activeOrders: Math.round((stats.activeOrders || 0) * factor),
            dailyCustomers: Math.round((stats.dailyCustomers || 0) * Math.sqrt(factor)),
            periodExpenses: Math.round((stats.periodExpenses || 0) * factor),
          },
          storeOverview: storeOverview.map((s) => ({
            ...s,
            sale: Math.round(s.sale * factor),
            orders: Math.round(s.orders * factor),
          })),
          hourlySales: (dashboard.hourlySales || []).map((h: AnyRecord) => ({
            ...h,
            value: Math.round((h.value || 0) * factor),
            student: Math.round((h.student || 0) * factor),
            staff: Math.round((h.staff || 0) * factor),
            visitor: Math.round((h.visitor || 0) * factor),
          })),
          trendingItems: (dashboard.trendingItems || []).map((t: AnyRecord) => ({
            ...t,
            orderCount: Math.round((t.orderCount || 0) * factor),
          })),
          customerBreakdown: buildCustomerBreakdown(factor),
          insights: dashboard.insights || [],
        });
      }
      case '/notifications':
        return Response.json(notifications);
      case '/pos/live-status': {
        let bridgeState: AnyRecord = {};
        try {
          const stRes = await originalFetch('/__dev-pos-state');
          if (stRes.ok) bridgeState = await stRes.json();
        } catch {
          // Ignore
        }
        const nonCancelled = liveOrders.filter((o) => String(o.status || '').toUpperCase() !== 'CANCELLED');
        const posOrders = nonCancelled.filter((o) => {
          const pm = String(o.paymentMethod || '').toUpperCase();
          return o.orderType === 'COUNTER_ORDER' || pm === 'COD' || pm === 'CASH' || pm === 'CREDIT';
        });
        const onlineOrders = nonCancelled.filter((o) => {
          const pm = String(o.paymentMethod || '').toUpperCase();
          return !(o.orderType === 'COUNTER_ORDER' || pm === 'COD' || pm === 'CASH' || pm === 'CREDIT');
        });
        const posCashSales = posOrders
          .filter((o) => ['CASH', 'COD'].includes(String(o.paymentMethod || '').toUpperCase()))
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const posCreditSales = posOrders
          .filter((o) => String(o.paymentMethod || '').toUpperCase() === 'CREDIT')
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const cashReg = bridgeState.cashRegister || {
          openingCash,
          cashSales: posCashSales,
          creditSales: posCreditSales,
          cashOut: 0,
          expectedDrawerCash: openingCash + posCashSales,
          staffTakeBack: openingCash,
          managementPayable: posCashSales,
          settledAt: null,
        };
        return Response.json({
          activeWorker: bridgeState.activeWorker || {
            name: 'Krishna',
            role: 'Head Cashier',
            counter: 'Main Counter 1',
            shift: 'Morning (7AM–2PM)',
            onDuty: true,
          },
          workers: Array.isArray(bridgeState.workers) ? bridgeState.workers : [],
          cashRegister: cashReg,
          streams: {
            posOrdersCount: posOrders.length,
            posRevenue: posCashSales + posCreditSales,
            posCashSales,
            posCreditSales,
            onlineOrdersCount: onlineOrders.length,
            onlineRevenue: onlineOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0),
          },
        });
      }
      case '/orders/all': {
        const archivedParam = q.get('archived');
        const allOrders = [
          ...liveOrders.map((o) => ({ ...o, archived: false })),
          ...archivedOrders.map((o) => ({ ...o, archived: true })),
        ];
        const source = archivedParam === 'true'
          ? allOrders.filter((o) => o.archived)
          : archivedParam === 'false'
            ? allOrders.filter((o) => !o.archived)
            : allOrders;
        const startStr = q.get('startDate');
        const endStr = q.get('endDate');
        const startMs = startStr ? Date.parse(startStr) : null;
        const endMs = endStr ? Date.parse(endStr) : null;
        const dateFiltered = source.filter((o) => {
          const createdMs = Date.parse(o.createdAt);
          if (startMs && !Number.isNaN(startMs) && createdMs < startMs) return false;
          if (endMs && !Number.isNaN(endMs) && createdMs > endMs) return false;
          return true;
        });
        return Response.json(paginate(dateFiltered, q));
      }
      case '/auth/users':
        return Response.json(paginate(customers, q));
      case '/products':
        return Response.json(paginate(products, q));
      case '/products/check-id': {
        const pid = (q.get('productId') || '').trim().toUpperCase();
        const excludeId = q.get('excludeId') ? Number(q.get('excludeId')) : null;
        const match = products.find(
          (p) => String(p.productId || '').trim().toUpperCase() === pid && p.id !== excludeId
        );
        return Response.json(
          match
            ? {
                available: false,
                conflictingProductId: match.productId,
                conflictingProductName: match.name,
                conflictingCategory: match.category,
              }
            : { available: true }
        );
      }
      case '/products/images/search':
        return Response.json([]);
      case '/products/drafts':
        return Response.json(drafts);
      case '/base-items':
        return Response.json(paginate(baseItems, q));
      case '/stalls':
        return Response.json(stalls);
      case '/system/managers':
        return Response.json(managers);
      case '/system/staff':
        return Response.json(staff);
      case '/terminals':
        return Response.json(
          terminals.map((t) =>
            t.paired && t.lastHeartbeatSecondsAgo != null
              ? { ...t, lastHeartbeatAt: new Date(Date.now() - Number(t.lastHeartbeatSecondsAgo) * 1000).toISOString() }
              : t
          )
        );
      case '/coupons':
        return Response.json(coupons);
      case '/purchases/vendors':
        return Response.json(vendors);
      case '/purchases/orders':
        return Response.json(purchases);
      case '/purchases/summary':
        return Response.json(purchaseSummary);
      case '/purchases/intent/summary':
        return Response.json({
          openCount: purchases.filter((p) => p.status === 'OPEN').length,
          openItems: purchases.length,
          payableAmount: purchaseSummary.balanceAmount || 0,
          unbilledCount: purchases.filter((p) => p.status !== 'PAID').length,
          recentOrders: purchases,
          trend: [2, 4, 3, 5, 3, 4].map((count, i) => [
            new Date(now - (5 - i) * 86_400_000).toISOString().slice(0, 10),
            count,
          ]),
        });
      case '/dashboard/procurement':
        return Response.json({
          stats: procurement.stats || {},
          topVendors: vendors,
          trends: procurement.trends || [],
        });
      case '/feedback/stats':
        return Response.json({
          averageRating: feedback.averageRating,
          distribution: feedback.distribution,
          ratedItems: feedback.ratedItems,
        });
      case '/feedback/item-stats': {
        const productName = q.get('productName') || '';
        const item = (feedback.ratedItems || []).find((i: AnyRecord) => i.name === productName);
        const total = item?.count ?? feedback.totalReviews ?? 0;
        const avg = item?.average ?? feedback.averageRating ?? 0;
        const five = Math.round(total * 0.72);
        const four = Math.round(total * 0.18);
        const three = Math.round(total * 0.06);
        const two = Math.max(0, total - five - four - three);
        return Response.json({
          averageRating: avg,
          totalReviews: total,
          distribution: item
            ? [
                { rating: 5, count: five },
                { rating: 4, count: four },
                { rating: 3, count: three },
                { rating: 2, count: two },
                { rating: 1, count: 0 },
              ]
            : feedback.distribution,
          ratedItems: feedback.ratedItems,
        });
      }
      case '/feedback/item-details': {
        const productName = (q.get('productName') || '').toLowerCase();
        const rows = (feedback.details || [])
          .filter((d: AnyRecord) => !productName || !d.productName || d.productName.toLowerCase() === productName)
          .map((d: AnyRecord, idx: number) => ({
            ...d,
            date: new Date(now - idx * 3_600_000).toISOString(),
          }));
        return Response.json(paginate(rows, q));
      }
      case '/reports/monthly': {
        const totalSales = Number(dashboard.stats?.periodRevenue || 0);
        const totalOrders = Number(dashboard.stats?.activeOrders || 0);
        const rawCust = buildCustomerBreakdown(1);
        const rawRevSum = rawCust.reduce((s, c) => s + Number(c.revenue || 0), 0) || 1;
        const rawOrdSum = rawCust.reduce((s, c) => s + Number(c.orders || 0), 0) || 1;
        // Reconcile Customer Breakdown with totalSales & totalOrders so all report tables match
        let remRev = totalSales;
        let remOrd = totalOrders;
        const reconciledCust = rawCust.map((c, idx) => {
          const isLast = idx === rawCust.length - 1;
          const rev = isLast ? Math.max(0, remRev) : Math.round((c.revenue / rawRevSum) * totalSales);
          const ord = isLast ? Math.max(0, remOrd) : Math.round((c.orders / rawOrdSum) * totalOrders);
          remRev -= rev;
          remOrd -= ord;
          return {
            ...c,
            customers: Math.max(c.customers, Math.round(ord * 0.72)),
            orders: ord,
            revenue: rev,
          };
        });
        return Response.json({
          totalSales,
          totalPurchases: dashboard.stats?.periodExpenses || 0,
          totalOrders,
          topVendor: vendors[0]?.name || '—',
          storeOverview,
          customerBreakdown: reconciledCust,
          vendorSummary: vendors.map((v) => ({ name: v.name, amount: v.volume, orderCount: v.orders })),
          topSellingItems: products.map((p, i) => ({
            name: p.name,
            quantity: 70 - i * 6,
            revenue: p.price * (70 - i * 6),
          })),
        });
      }
      case '/admin/payments/gateway':
        return Response.json(paymentGateway);
      case '/counter/cash-register/today': {
        const nonCancelled = liveOrders.filter((o) => String(o.status || '').toUpperCase() !== 'CANCELLED');
        const cashSales = nonCancelled
          .filter((o) => ['CASH', 'COD'].includes(String(o.paymentMethod || '').toUpperCase()))
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const creditSales = nonCancelled
          .filter((o) => String(o.paymentMethod || '').toUpperCase() === 'CREDIT')
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const onlineSales = nonCancelled
          .filter((o) => !['CASH', 'COD', 'CREDIT'].includes(String(o.paymentMethod || '').toUpperCase()))
          .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        return Response.json({
          registerDate: new Date(now).toISOString().slice(0, 10),
          openingCash,
          cashSales,
          creditSales,
          onlineSales,
          cashOut: 0,
          expectedDrawerCash: openingCash + cashSales,
          openedBy: 'Counter Staff',
        });
      }
      default: {
        const termScanMatch = path.match(/^\/terminals\/(\d+)\/scan-history$/);
        if (termScanMatch) {
          const tid = Number(termScanMatch[1]);
          const term = terminals.find((t) => t.id === tid);
          if (!term) return Response.json({ message: 'Not found' }, { status: 404 });
          const scans = [...liveOrders, ...archivedOrders].filter((o) => {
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
            lastHeartbeatAt:
              term.paired && term.lastHeartbeatSecondsAgo != null
                ? new Date(Date.now() - Number(term.lastHeartbeatSecondsAgo) * 1000).toISOString()
                : term.lastHeartbeatAt || null,
            scans,
          });
        }
        const catProdMatch = path.match(/^\/products\/category\/(.+)$/);
        if (catProdMatch) {
          const catName = decodeURIComponent(catProdMatch[1]).toLowerCase();
          return Response.json(products.filter((p) => String(p.category || '').toLowerCase() === catName));
        }
        const userOrdersMatch = path.match(/^\/orders\/user\/(\d+)$/);
        if (userOrdersMatch) {
          const uid = Number(userOrdersMatch[1]);
          const combined = [...liveOrders, ...archivedOrders].filter((o) => o.user?.id === uid);
          return Response.json(combined);
        }
        return Response.json([]);
      }
    }
  };

  console.info('[mockServer] Mock mode enabled — loaded data from src/data/mock-data.md');
}
