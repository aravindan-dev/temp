import { LayoutDashboard, Receipt, History, Users, Store, Layers, Package, 
  ChartColumn, MessagesSquare, Ticket, Monitor, UserCheck, Truck, ShoppingCart, 
  NotebookTabs, ClipboardList, Boxes, Wallet, ChartNoAxesCombined,
  ArrowDownToLine, Settings, ContactRound, CalendarRange, PackagePlus } from 'lucide-react';

export const pages = [
  ['Overview', '/dashboard', 'Workspace', LayoutDashboard, 'dashboard'],
  ['Orders', '/sale/orders', 'Workspace', Receipt, 'sale'],
  ['Archived bills', '/sale/archived-bills', 'Workspace', History, 'sale'],
  ['Customers', '/customers/orders', 'Workspace', Users, 'customers'],
  ['Reports', '/reports', 'Workspace', ChartColumn, 'reports'],
  ['Feedback', '/feedback', 'Workspace', MessagesSquare, 'feedback'],
  ['Coupons', '/coupons', 'Workspace', Ticket, 'promotions'],
  ['Products', '/inventory/products', 'Menu & inventory', Package, 'inventory'],
  ['Base items', '/inventory/base', 'Menu & inventory', Layers, 'inventory'],
  ['New arrivals', '/inventory/new-arrivals', 'Menu & inventory', PackagePlus, 'inventory'],
  ['Vendor dashboard', '/purchases/dashboard', 'Purchasing', ChartNoAxesCombined, 'purchases'],
  ['Purchase orders', '/purchases/orders', 'Purchasing', ShoppingCart, 'purchases'],
  ['Purchase summary', '/purchases/summary', 'Purchasing', NotebookTabs, 'purchases'],
  ['Bills', '/purchases/bills', 'Purchasing', Wallet, 'purchases'],
  ['Vendors', '/purchases/vendor', 'Purchasing', Truck, 'purchases'],
  ['Analytics', '/purchases/analytics', 'Purchasing', ChartColumn, 'purchases'],
  ['Orders dashboard', '/purchases/intent/orders-dashboard', 'Requisitions', CalendarRange, 'purchases'],
  ['Receivables dashboard', '/purchases/intent/receives-dashboard', 'Requisitions', Boxes, 'purchases'],
  ['Order list', '/purchases/intent/orders', 'Requisitions', ClipboardList, 'purchases'],
  ['Receives', '/purchases/intent/receives', 'Requisitions', ArrowDownToLine, 'purchases'],
  ['Stalls', '/stores/stalls', 'Operations', Store, 'stores'],
  ['Terminals', '/stores/terminals', 'Operations', Monitor, 'stores'],
  ['Staff', '/stores/staffs', 'Operations', UserCheck, 'stores'],
  ['Managers', '/stores/managers', 'Operations', ContactRound, 'master'],
  ['Settings', '/settings', 'Operations', Settings, 'master'],
] as const;

export function visiblePages() {
  if (import.meta.env.MODE === 'showcase' || sessionStorage.getItem('userRole') === 'master') return pages;
  const permissions = JSON.parse(sessionStorage.getItem('userPermissions') || '[]');
  return pages.filter(([, , , , group]) => group !== 'master' &&
    (permissions.includes(group) || (group === 'promotions' && permissions.includes('coupons'))));
}
