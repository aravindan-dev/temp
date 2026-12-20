# Tillo Admin Dashboard — Mock Data

This file holds **all mock data** for testing every page in the admin dashboard without hardcoding values inside React components.

- Edit any JSON block below and save — Vite HMR reloads it automatically.
- To disable mock mode and hit the real API again, run in browser DevTools Console:
  `localStorage.setItem('useMockData', 'false'); location.reload();`
- To re-enable mock mode:
  `localStorage.removeItem('useMockData'); location.reload();`

---

## Dashboard
<!-- key: dashboard -->
```json
{
  "stats": {
    "periodRevenue": 48650,
    "periodStoreRevenue": 31420,
    "totalSales": 1945200,
    "totalStoreRevenue": 1228400,
    "activeOrders": 442,
    "dailyCustomers": 318,
    "periodExpenses": 14800,
    "suspendedUserCount": 2
  },
  "hourlySales": [
    { "time": "12am", "value": 0, "student": 0, "staff": 0, "visitor": 0 },
    { "time": "2am", "value": 0, "student": 0, "staff": 0, "visitor": 0 },
    { "time": "4am", "value": 0, "student": 0, "staff": 0, "visitor": 0 },
    { "time": "6am", "value": 1650, "student": 1150, "staff": 380, "visitor": 120 },
    { "time": "8am", "value": 7420, "student": 5190, "staff": 1560, "visitor": 670 },
    { "time": "10am", "value": 5180, "student": 3520, "staff": 1140, "visitor": 520 },
    { "time": "12pm", "value": 13450, "student": 9410, "staff": 2820, "visitor": 1220 },
    { "time": "2pm", "value": 9280, "student": 6490, "staff": 1950, "visitor": 840 },
    { "time": "4pm", "value": 5460, "student": 3820, "staff": 1150, "visitor": 490 },
    { "time": "6pm", "value": 4690, "student": 3280, "staff": 990, "visitor": 420 },
    { "time": "8pm", "value": 1520, "student": 1060, "staff": 320, "visitor": 140 },
    { "time": "10pm", "value": 0, "student": 0, "staff": 0, "visitor": 0 }
  ],
  "trendingItems": [
    { "name": "Masala Dosa", "category": "Breakfast", "orderCount": 194, "imageUrl": "" },
    { "name": "Chicken Fried Rice", "category": "Meals", "orderCount": 142, "imageUrl": "" },
    { "name": "Filter Coffee", "category": "Beverages", "orderCount": 128, "imageUrl": "" },
    { "name": "Paneer Puff", "category": "Snacks", "orderCount": 96, "imageUrl": "" },
    { "name": "Mango Lassi", "category": "Beverages", "orderCount": 83, "imageUrl": "" }
  ],
  "insights": [
    { "text": "Peak dining rush occurred between 12:00 PM and 2:00 PM (27.6% of daily sales)." },
    { "text": "UPI & Razorpay accounted for 72% of today's completed orders." },
    { "text": "Campus Kitchen leads revenue with 186 orders fulfilled." }
  ]
}
```

## Stalls
<!-- key: stalls -->
```json
[
  { "id": 1, "name": "Campus Kitchen", "active": true, "temporarilyClosed": false, "description": "South Indian breakfast, meals & combos", "sale": 21450, "sales": 21450, "orders": 186, "taxes": 0, "purchase": 6200 },
  { "id": 2, "name": "The Juice Bar", "active": true, "temporarilyClosed": false, "description": "Fresh juices, lassi & milkshakes", "sale": 10320, "sales": 10320, "orders": 98, "taxes": 0, "purchase": 3400 },
  { "id": 3, "name": "Corner Café", "active": true, "temporarilyClosed": false, "description": "Filter coffee, tea & evening snacks", "sale": 9480, "sales": 9480, "orders": 91, "taxes": 0, "purchase": 2900 },
  { "id": 4, "name": "Bakes & Bites", "active": true, "temporarilyClosed": true, "description": "Puffs, sandwiches, cakes & brownies", "sale": 7400, "sales": 7400, "orders": 67, "taxes": 0, "purchase": 2300 }
]
```

## Live Orders
<!-- key: orders -->
```json
[
  {
    "id": 101,
    "orderNumber": "ORD-8F3A21C9",
    "displayOrderId": "442",
    "totalAmount": 190,
    "status": "PAID",
    "paymentMethod": "WALLET",
    "orderType": "STORE_ORDER",
    "minutesAgo": 2,
    "user": { "id": 1, "name": "Karthik Raj", "mobileNumber": "9840123456", "membership": "Student" },
    "items": [
      { "productId": 1, "productName": "Masala Dosa", "quantity": 2, "price": 65 },
      { "productId": 3, "productName": "Filter Coffee", "quantity": 2, "price": 30 }
    ]
  },
  {
    "id": 102,
    "orderNumber": "ORD-5D9C44B2",
    "displayOrderId": "441",
    "totalAmount": 160,
    "status": "PAID",
    "paymentMethod": "RAZORPAY",
    "orderType": "STORE_ORDER",
    "minutesAgo": 6,
    "user": { "id": 2, "name": "Divya Shree", "mobileNumber": "9789012345", "membership": "Student" },
    "items": [
      { "productId": 2, "productName": "Chicken Fried Rice", "quantity": 1, "price": 110 },
      { "productId": 5, "productName": "Mango Lassi", "quantity": 1, "price": 50 }
    ]
  },
  {
    "id": 103,
    "orderNumber": "ORD-9B2E71A4",
    "displayOrderId": "440",
    "totalAmount": 95,
    "status": "PENDING",
    "paymentMethod": "COD",
    "orderType": "COUNTER_ORDER",
    "minutesAgo": 11,
    "user": { "id": 9, "name": "Arun Kumar", "mobileNumber": "9003456789", "membership": "Visitor" },
    "items": [
      { "productId": 4, "productName": "Paneer Puff", "quantity": 1, "price": 35 },
      { "productId": 6, "productName": "Veg Sandwich", "quantity": 1, "price": 60 }
    ]
  },
  {
    "id": 104,
    "orderNumber": "ORD-3C7F18E6",
    "displayOrderId": "439",
    "totalAmount": 130,
    "status": "CANCEL_PENDING",
    "paymentMethod": "WALLET",
    "orderType": "STORE_ORDER",
    "minutesAgo": 18,
    "user": { "id": 3, "name": "Priya Dharshini", "mobileNumber": "9884567123", "membership": "Student" },
    "items": [
      { "productId": 1, "productName": "Masala Dosa", "quantity": 2, "price": 65 }
    ]
  },
  {
    "id": 105,
    "orderNumber": "ORD-7A4D82F0",
    "displayOrderId": "438",
    "totalAmount": 215,
    "status": "COMPLETED",
    "paymentMethod": "RAZORPAY",
    "orderType": "STORE_ORDER",
    "minutesAgo": 27,
    "printedTerminalId": 1,
    "printedTerminalName": "Counter 1 Printer",
    "printedDeviceId": "Esp 32 - A4B2C3D4E5F6",
    "printedMinutesAgo": 24,
    "user": { "id": 4, "name": "Vikramaditya S", "mobileNumber": "9940987654", "membership": "Faculty" },
    "items": [
      { "productId": 7, "productName": "Mini Tiffin Combo", "quantity": 1, "price": 120 },
      { "productId": 3, "productName": "Filter Coffee", "quantity": 1, "price": 30 },
      { "productId": 8, "productName": "Brownie", "quantity": 1, "price": 65 }
    ]
  },
  {
    "id": 106,
    "orderNumber": "ORD-2E6B55D1",
    "displayOrderId": "437",
    "totalAmount": 110,
    "status": "COMPLETED",
    "paymentMethod": "CREDIT",
    "orderType": "COUNTER_ORDER",
    "minutesAgo": 39,
    "printedTerminalId": 2,
    "printedTerminalName": "Juice Bar Kiosk",
    "printedDeviceId": "Esp 32 - 112233445566",
    "printedMinutesAgo": 36,
    "user": { "id": 5, "name": "Nila Menon", "mobileNumber": "9500112233", "membership": "Student" },
    "items": [
      { "productId": 2, "productName": "Chicken Fried Rice", "quantity": 1, "price": 110 }
    ]
  },
  {
    "id": 107,
    "orderNumber": "ORD-1F8A90C3",
    "displayOrderId": "436",
    "totalAmount": 70,
    "status": "CANCELLED",
    "paymentMethod": "COD",
    "orderType": "COUNTER_ORDER",
    "minutesAgo": 52,
    "user": { "id": 10, "name": "Surya Prakash", "mobileNumber": "9841223344", "membership": "Visitor" },
    "items": [
      { "productId": 4, "productName": "Paneer Puff", "quantity": 2, "price": 35 }
    ]
  },
  {
    "id": 108,
    "orderNumber": "ORD-6H1K47M8",
    "displayOrderId": "435",
    "totalAmount": 145,
    "status": "COMPLETED",
    "paymentMethod": "WALLET",
    "orderType": "STORE_ORDER",
    "minutesAgo": 68,
    "printedTerminalId": 1,
    "printedTerminalName": "Counter 1 Printer",
    "printedDeviceId": "Esp 32 - A4B2C3D4E5F6",
    "printedMinutesAgo": 65,
    "user": { "id": 6, "name": "Harishankar R", "mobileNumber": "9790334455", "membership": "Student" },
    "items": [
      { "productId": 6, "productName": "Veg Sandwich", "quantity": 1, "price": 60 },
      { "productId": 5, "productName": "Mango Lassi", "quantity": 1, "price": 50 },
      { "productId": 4, "productName": "Paneer Puff", "quantity": 1, "price": 35 }
    ]
  }
]
```

## Archived Orders
<!-- key: archivedOrders -->
```json
[
  {
    "id": 91,
    "orderNumber": "ORD-PREV901",
    "displayOrderId": "410",
    "totalAmount": 175,
    "status": "COMPLETED",
    "paymentMethod": "UPI",
    "orderType": "STORE_ORDER",
    "daysAgo": 1,
    "user": { "id": 1, "name": "Karthik Raj", "mobileNumber": "9840123456", "membership": "Student" },
    "items": [
      { "productId": 2, "productName": "Chicken Fried Rice", "quantity": 1, "price": 110 },
      { "productId": 8, "productName": "Brownie", "quantity": 1, "price": 65 }
    ]
  },
  {
    "id": 92,
    "orderNumber": "ORD-PREV902",
    "displayOrderId": "409",
    "totalAmount": 130,
    "status": "COMPLETED",
    "paymentMethod": "RAZORPAY",
    "orderType": "STORE_ORDER",
    "daysAgo": 1,
    "user": { "id": 3, "name": "Priya Dharshini", "mobileNumber": "9884567123", "membership": "Student" },
    "items": [
      { "productId": 1, "productName": "Masala Dosa", "quantity": 2, "price": 65 }
    ]
  },
  {
    "id": 93,
    "orderNumber": "ORD-PREV903",
    "displayOrderId": "408",
    "totalAmount": 90,
    "status": "CANCELLED",
    "paymentMethod": "CASH",
    "orderType": "GUEST_ORDER",
    "daysAgo": 2,
    "user": { "id": 9, "name": "Arun Kumar", "mobileNumber": "9003456789", "membership": "Guest" },
    "items": [
      { "productId": 3, "productName": "Filter Coffee", "quantity": 3, "price": 30 }
    ]
  }
]
```

## Customers
<!-- key: customers -->
```json
[
  { "id": 1, "name": "Karthik Raj", "collegeId": "211722104012", "accountType": "student", "email": "karthik.raj@ritchennai.edu.in", "mobileNumber": "9840123456", "membership": "Student", "isSuspended": false, "loggedIn": true, "ritzTokenBalance": 420 },
  { "id": 2, "name": "Divya Shree", "collegeId": "211722104034", "accountType": "student", "email": "divya.shree@ritchennai.edu.in", "mobileNumber": "9789012345", "membership": "Student", "isSuspended": false, "loggedIn": true, "ritzTokenBalance": 285 },
  { "id": 3, "name": "Priya Dharshini", "collegeId": "211722104061", "accountType": "student", "email": "priya.d@ritchennai.edu.in", "mobileNumber": "9884567123", "membership": "Student", "isSuspended": false, "loggedIn": false, "ritzTokenBalance": 150 },
  { "id": 4, "name": "Vikramaditya S", "collegeId": "RIT-FAC-104", "accountType": "faculty", "email": "vikram.s@ritchennai.edu.in", "mobileNumber": "9940987654", "membership": "Faculty", "isSuspended": false, "loggedIn": true, "ritzTokenBalance": 960 },
  { "id": 5, "name": "Nila Menon", "collegeId": "211722104088", "accountType": "student", "email": "nila.m@ritchennai.edu.in", "mobileNumber": "9500112233", "membership": "Student", "isSuspended": false, "loggedIn": false, "ritzTokenBalance": 75 },
  { "id": 6, "name": "Harishankar R", "collegeId": "211722104099", "accountType": "student", "email": "harishankar@ritchennai.edu.in", "mobileNumber": "9790334455", "membership": "Student", "isSuspended": true, "loggedIn": false, "ritzTokenBalance": 0 },
  { "id": 7, "name": "Meera Krishnan", "collegeId": "RIT-FAC-118", "accountType": "faculty", "email": "meera.k@ritchennai.edu.in", "mobileNumber": "9444123789", "membership": "Faculty", "isSuspended": false, "loggedIn": true, "ritzTokenBalance": 640 },
  { "id": 9, "name": "Arun Kumar", "collegeId": null, "accountType": "member", "email": "arun.visitor@example.com", "mobileNumber": "9003456789", "membership": "Visitor", "isSuspended": false, "loggedIn": false, "ritzTokenBalance": 0 },
  { "id": 10, "name": "Surya Prakash", "collegeId": null, "accountType": "member", "email": null, "mobileNumber": "9841223344", "membership": "Visitor", "isSuspended": false, "loggedIn": true, "ritzTokenBalance": 0 }
]
```

## Products
<!-- key: products -->
```json
[
  { "id": 1, "productId": "RIT-101", "name": "Masala Dosa", "category": "Breakfast", "price": 65, "stock": 82, "description": "Crispy dosa with spiced potato filling and chutneys", "active": true, "veg": true, "parcellable": true, "stallIds": [1] },
  { "id": 2, "productId": "RIT-102", "name": "Chicken Fried Rice", "category": "Meals", "price": 110, "stock": 38, "description": "Wok-tossed basmati rice with roasted chicken and veggies", "active": true, "veg": false, "parcellable": true, "stallIds": [1] },
  { "id": 3, "productId": "RIT-103", "name": "Filter Coffee", "category": "Beverages", "price": 30, "stock": 120, "description": "Authentic South Indian degree filter coffee", "active": true, "veg": true, "parcellable": true, "stallIds": [3] },
  { "id": 4, "productId": "RIT-104", "name": "Paneer Puff", "category": "Snacks", "price": 35, "stock": 24, "description": "Flaky oven-baked puff stuffed with masala paneer", "active": true, "veg": true, "parcellable": true, "stallIds": [4] },
  { "id": 5, "productId": "RIT-105", "name": "Mango Lassi", "category": "Beverages", "price": 50, "stock": 44, "description": "Chilled Alphonso mango yogurt drink", "active": true, "veg": true, "parcellable": true, "stallIds": [2] },
  { "id": 6, "productId": "RIT-106", "name": "Veg Sandwich", "category": "Snacks", "price": 60, "stock": 9, "description": "Grilled triple-layer vegetable & cheese sandwich", "active": true, "veg": true, "parcellable": true, "stallIds": [4] },
  { "id": 7, "productId": "RIT-107", "name": "Mini Tiffin Combo", "category": "Breakfast", "price": 120, "stock": 19, "description": "Idli, vada, mini dosa, pongal & kesari", "active": true, "veg": true, "parcellable": true, "stallIds": [1] },
  { "id": 8, "productId": "RIT-108", "name": "Brownie", "category": "Desserts", "price": 65, "stock": 15, "description": "Warm walnut chocolate fudge brownie", "active": true, "veg": true, "parcellable": true, "stallIds": [4] }
]
```

## Base Items
<!-- key: baseItems -->
```json
[
  { "id": 1, "name": "Breakfast", "active": true, "description": "Morning South Indian dishes" },
  { "id": 2, "name": "Meals", "active": true, "description": "Full lunch combos & fried rice" },
  { "id": 3, "name": "Snacks", "active": true, "description": "Evening puffs, samosas & sandwiches" },
  { "id": 4, "name": "Beverages", "active": true, "description": "Coffee, tea, juices & lassi" },
  { "id": 5, "name": "Desserts", "active": true, "description": "Brownies, cakes & sundaes" }
]
```

## New Arrivals (Drafts)
<!-- key: drafts -->
```json
[
  { "id": 501, "productId": "RIT-DRF-1", "name": "Cold Brew Tonic", "category": "Beverages", "price": 75, "stock": 25, "description": "Chilled house cold brew over sparkling tonic", "veg": true },
  { "id": 502, "productId": "RIT-DRF-2", "name": "Ghee Roast Dosa", "category": "Breakfast", "price": 85, "stock": 30, "description": "Golden crispy cone dosa finished with pure ghee", "veg": true }
]
```

## Vendors
<!-- key: vendors -->
```json
[
  { "id": 1, "name": "Sunrise Dairy", "address": "Poonamallee, Chennai", "mobileNumber": "9840551100", "phone": "9840551100", "email": "orders@sunrisedairy.in", "volume": 8450, "orders": 6 },
  { "id": 2, "name": "Green Valley Agro", "address": "Avadi, Chennai", "mobileNumber": "9789442211", "phone": "9789442211", "email": "supply@greenvalley.in", "volume": 4120, "orders": 4 },
  { "id": 3, "name": "Garden Fresh Foods", "address": "Koyambedu, Chennai", "mobileNumber": "9940773322", "phone": "9940773322", "email": "sales@gardenfresh.in", "volume": 2230, "orders": 3 }
]
```

## Purchase Orders
<!-- key: purchases -->
```json
[
  {
    "id": 1,
    "purchaseId": "PO-2026-101",
    "status": "OPEN",
    "vendorId": 1,
    "amount": 5400,
    "balance": 5400,
    "items": [{ "name": "Full Cream Milk (L)", "productName": "Full Cream Milk (L)", "quantity": 60, "price": 55, "rate": 55 }]
  },
  {
    "id": 2,
    "purchaseId": "PO-2026-102",
    "status": "RECEIVED",
    "vendorId": 2,
    "amount": 4120,
    "balance": 2120,
    "items": [{ "name": "Fresh Potatoes (kg)", "productName": "Fresh Potatoes (kg)", "quantity": 40, "price": 38, "rate": 38 }]
  },
  {
    "id": 3,
    "purchaseId": "PO-2026-103",
    "status": "PAID",
    "vendorId": 3,
    "amount": 2230,
    "balance": 0,
    "items": [{ "name": "Coffee Powder (kg)", "productName": "Coffee Powder (kg)", "quantity": 5, "price": 446, "rate": 446 }]
  }
]
```

## Purchase Summary
<!-- key: purchaseSummary -->
```json
{
  "trend": [
    { "date": "Mon", "amount": 1200 },
    { "date": "Tue", "amount": 2400 },
    { "date": "Wed", "amount": 1850 },
    { "date": "Thu", "amount": 3100 },
    { "date": "Fri", "amount": 1950 },
    { "date": "Sat", "amount": 2200 },
    { "date": "Sun", "amount": 2100 }
  ],
  "totalAmount": 14800,
  "balanceAmount": 7520,
  "paidAmount": 7280,
  "unpaidCount": 2
}
```

## Procurement Dashboard
<!-- key: procurement -->
```json
{
  "stats": { "totalProcurement": 14800, "activeVendors": 3, "pendingPOs": 2 },
  "trends": [
    { "month": "Jul", "purchases": 4800, "orders": 4 },
    { "month": "Aug", "purchases": 6200, "orders": 5 },
    { "month": "Sep", "purchases": 5100, "orders": 4 },
    { "month": "Oct", "purchases": 8900, "orders": 7 },
    { "month": "Nov", "purchases": 7400, "orders": 6 },
    { "month": "Dec", "purchases": 14800, "orders": 9 }
  ]
}
```

## Feedback
<!-- key: feedback -->
```json
{
  "averageRating": 4.7,
  "totalReviews": 148,
  "distribution": [
    { "rating": 1, "count": 2 },
    { "rating": 2, "count": 3 },
    { "rating": 3, "count": 7 },
    { "rating": 4, "count": 29 },
    { "rating": 5, "count": 107 }
  ],
  "ratedItems": [
    { "name": "Masala Dosa", "average": 4.9, "count": 46 },
    { "name": "Filter Coffee", "average": 4.8, "count": 39 },
    { "name": "Chicken Fried Rice", "average": 4.6, "count": 28 },
    { "name": "Mango Lassi", "average": 4.7, "count": 21 },
    { "name": "Paneer Puff", "average": 4.4, "count": 14 }
  ],
  "details": [
    { "productName": "Masala Dosa", "comment": "Crispy dosa and hot sambar, quick pickup!", "rating": 5, "userName": "Karthik Raj", "orderNumber": "442" },
    { "productName": "Filter Coffee", "comment": "Filter coffee tastes great during morning breaks.", "rating": 5, "userName": "Divya Shree", "orderNumber": "441" },
    { "productName": "Chicken Fried Rice", "comment": "Fried rice portion was generous, slightly spicy.", "rating": 5, "userName": "Nila Menon", "orderNumber": "438" },
    { "productName": "Chicken Fried Rice", "comment": "Served piping hot with good aroma.", "rating": 4, "userName": "Vikramaditya S", "orderNumber": "435" },
    { "productName": "Mango Lassi", "comment": "Thick and refreshing mango lassi.", "rating": 5, "userName": "Priya Dharshini", "orderNumber": "432" },
    { "productName": "Paneer Puff", "comment": "Flaky crust and tasty paneer filling.", "rating": 4, "userName": "Arun Kumar", "orderNumber": "440" }
  ]
}
```

## Coupons
<!-- key: coupons -->
```json
[
  {
    "id": 1,
    "code": "RITWELCOME",
    "rewardAmount": 25,
    "expiryDate": "2026-12-31T23:59:59",
    "maxClaims": 500,
    "currentClaims": 142,
    "isActive": true,
    "description": "Welcome bonus for new campus sign-ups",
    "createdAt": "2026-12-01T09:00:00"
  },
  {
    "id": 2,
    "code": "COFFEE20",
    "rewardAmount": 20,
    "expiryDate": "2026-12-22T23:59:59",
    "maxClaims": 200,
    "currentClaims": 88,
    "isActive": true,
    "description": "Morning filter coffee & snacks reward",
    "createdAt": "2026-12-10T09:00:00"
  },
  {
    "id": 3,
    "code": "FEST50",
    "rewardAmount": 50,
    "expiryDate": "2026-12-15T23:59:59",
    "maxClaims": 100,
    "currentClaims": 100,
    "isActive": false,
    "description": "Campus cultural fest special credit",
    "createdAt": "2026-11-25T09:00:00"
  }
]
```

## Terminals (ESP32 Bill-Bots)
<!-- key: terminals -->
```json
[
  { "id": 1, "name": "Counter 1 Printer", "location": "Main Hall — East", "pin": "1234", "deviceId": "Esp 32 - A4B2C3D4E5F6", "paired": true, "apiKey": "POS-MOCK9A8B7C6D5E4F", "lastHeartbeatSecondsAgo": 4 },
  { "id": 2, "name": "Juice Bar Kiosk", "location": "Food Court — Block B", "pin": "4321", "deviceId": "Esp 32 - 112233445566", "paired": true, "apiKey": "POS-MOCK1122AABBCCDD", "lastHeartbeatSecondsAgo": 14 },
  { "id": 3, "name": "Corner Café Terminal", "location": "Library Walkway", "pin": "5678", "deviceId": null, "paired": false, "apiKey": "POS-MOCK7788DDEEFF00", "lastHeartbeatSecondsAgo": null }
]
```

## Staff & Managers
<!-- key: managers -->
```json
[
  { "id": 201, "name": "Meena Sundaram", "email": "meena.mgr@ritchennai.edu.in", "role": "MANAGER", "permissions": ["dashboard", "sale", "inventory", "reports", "feedback"] },
  { "id": 202, "name": "Rajesh Kannan", "email": "rajesh.mgr@ritchennai.edu.in", "role": "MANAGER", "permissions": ["dashboard", "purchases", "stores", "promotions"] }
]
```

<!-- key: staff -->
```json
[
  { "id": 301, "name": "Senthil Nathan", "email": "senthil@ritchennai.edu.in", "role": "STAFF", "stallId": 1 },
  { "id": 302, "name": "Kavitha M", "email": "kavitha@ritchennai.edu.in", "role": "STAFF", "stallId": 2 },
  { "id": 303, "name": "Prakash V", "email": "prakash@ritchennai.edu.in", "role": "STAFF", "stallId": 3 }
]
```

## Notifications
<!-- key: notifications -->
```json
[
  { "id": 1, "type": "FEEDBACK", "title": "New 5-star review", "message": "Karthik Raj rated Masala Dosa 5/5.", "link": "/feedback" },
  { "id": 2, "type": "PURCHASE", "title": "PO #101 awaiting approval", "message": "Sunrise Dairy order for ₹5,400 is open.", "link": "/purchases/orders" },
  { "id": 3, "type": "PRODUCT", "title": "Low stock alert", "message": "Veg Sandwich has only 9 units remaining.", "link": "/inventory/products" }
]
```

## Payment Gateway Config
<!-- key: paymentGateway -->
```json
{
  "testMode": true,
  "mode": "TEST",
  "configured": true,
  "testConfigured": true,
  "liveConfigured": false
}
```
