# Tillo Counter POS — Mock Data

Mock data for testing **Counter POS** (`POS`, `Orders`, `Categories`, `Products`) without a running backend.
- To disable mock mode: `localStorage.setItem('useCounterMockData', 'false'); location.reload();`
- To re-enable mock mode: `localStorage.removeItem('useCounterMockData'); location.reload();`

## Categories
<!-- key: categories -->
```json
[
  { "id": 1, "name": "Breakfast", "description": "Morning South Indian dishes", "active": true },
  { "id": 2, "name": "Meals", "description": "Full lunch combos & fried rice", "active": true },
  { "id": 3, "name": "Snacks", "description": "Evening puffs, samosas & sandwiches", "active": true },
  { "id": 4, "name": "Beverages", "description": "Coffee, tea, juices & lassi", "active": true },
  { "id": 5, "name": "Desserts", "description": "Brownies, cakes & sundaes", "active": true }
]
```

## Products
<!-- key: products -->
```json
[
  { "id": 1, "productId": "RIT-101", "name": "Masala Dosa", "category": "Breakfast", "price": 65, "stock": 82, "imageData": "/products/masala-dosa.jpg", "description": "Crispy dosa with spiced potato filling", "active": true },
  { "id": 2, "productId": "RIT-102", "name": "Chicken Fried Rice", "category": "Meals", "price": 110, "stock": 38, "imageData": "/products/chicken-fried-rice.jpg", "description": "Wok-tossed basmati rice with roasted chicken", "active": true },
  { "id": 3, "productId": "RIT-103", "name": "Filter Coffee", "category": "Beverages", "price": 30, "stock": 120, "imageData": "/products/filter-coffee.jpg", "description": "Authentic South Indian degree filter coffee", "active": true },
  { "id": 4, "productId": "RIT-104", "name": "Paneer Puff", "category": "Snacks", "price": 35, "stock": 24, "imageData": "/products/paneer-puff.jpg", "description": "Flaky oven-baked puff stuffed with masala paneer", "active": true },
  { "id": 5, "productId": "RIT-105", "name": "Mango Lassi", "category": "Beverages", "price": 50, "stock": 44, "imageData": "/products/mango-lassi.jpg", "description": "Chilled Alphonso mango yogurt drink", "active": true },
  { "id": 6, "productId": "RIT-106", "name": "Veg Sandwich", "category": "Snacks", "price": 60, "stock": 9, "imageData": "/products/veg-sandwich.jpg", "description": "Grilled triple-layer vegetable & cheese sandwich", "active": true },
  { "id": 7, "productId": "RIT-107", "name": "Mini Tiffin Combo", "category": "Breakfast", "price": 120, "stock": 19, "imageData": "/products/mini-tiffin-combo.jpg", "description": "Idli, vada, mini dosa, pongal & kesari", "active": true },
  { "id": 8, "productId": "RIT-108", "name": "Brownie", "category": "Desserts", "price": 65, "stock": 15, "imageData": "/products/brownie.jpg", "description": "Warm walnut chocolate fudge brownie", "active": true }
]
```

## Customers
<!-- key: customers -->
```json
[
  { "id": 1, "name": "Karthik Raj", "collegeId": "211722104012", "accountType": "student", "mobileNumber": "9840123456" },
  { "id": 2, "name": "Divya Shree", "collegeId": "211722104034", "accountType": "student", "mobileNumber": "9789012345" },
  { "id": 4, "name": "Vikramaditya S", "collegeId": "RIT-FAC-104", "accountType": "faculty", "mobileNumber": "9940987654" },
  { "id": 5, "name": "Nila Menon", "collegeId": "211722104088", "accountType": "student", "mobileNumber": "9500112233" },
  { "id": 7, "name": "Meera Krishnan", "collegeId": "RIT-FAC-118", "accountType": "faculty", "mobileNumber": "9444123789" },
  { "id": 9, "name": "Arun Kumar", "collegeId": null, "accountType": "member", "mobileNumber": "9003456789" }
]
```

## Orders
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
    "minutesAgo": 3,
    "reprintCount": 0,
    "user": { "id": 1, "name": "Karthik Raj", "collegeId": "211722104012", "accountType": "student", "mobileNumber": "9840123456" },
    "items": [
      { "productId": 1, "productName": "Masala Dosa", "quantity": 2, "price": 65 },
      { "productId": 3, "productName": "Filter Coffee", "quantity": 2, "price": 30 }
    ]
  },
  {
    "id": 104,
    "orderNumber": "ORD-5D9C44B2",
    "displayOrderId": "441",
    "totalAmount": 160,
    "status": "COMPLETED",
    "paymentMethod": "RAZORPAY",
    "orderType": "STORE_ORDER",
    "minutesAgo": 8,
    "printedTerminalName": "Counter 1 Printer",
    "printedDeviceId": "Esp 32 - A4B2C3D4E5F6",
    "printedMinutesAgo": 6,
    "reprintCount": 1,
    "user": { "id": 2, "name": "Divya Shree", "collegeId": "211722104034", "accountType": "student", "mobileNumber": "9789012345" },
    "items": [
      { "productId": 2, "productName": "Chicken Fried Rice", "quantity": 1, "price": 110 },
      { "productId": 5, "productName": "Mango Lassi", "quantity": 1, "price": 50 }
    ]
  },
  {
    "id": 102,
    "orderNumber": "ORD-9B2E71A4",
    "displayOrderId": "440",
    "totalAmount": 95,
    "status": "COMPLETED",
    "paymentMethod": "COD",
    "orderType": "COUNTER_ORDER",
    "minutesAgo": 12,
    "printedTerminalName": "Counter 1 Printer",
    "printedDeviceId": "Esp 32 - A4B2C3D4E5F6",
    "printedMinutesAgo": 11,
    "reprintCount": 0,
    "user": { "id": 9, "name": "Arun Kumar", "accountType": "member", "mobileNumber": "9003456789" },
    "items": [
      { "productId": 4, "productName": "Paneer Puff", "quantity": 1, "price": 35 },
      { "productId": 6, "productName": "Veg Sandwich", "quantity": 1, "price": 60 }
    ]
  },
  {
    "id": 103,
    "orderNumber": "ORD-2E6B55D1",
    "displayOrderId": "437",
    "totalAmount": 110,
    "status": "PAID",
    "paymentMethod": "CREDIT",
    "orderType": "COUNTER_ORDER",
    "minutesAgo": 25,
    "reprintCount": 0,
    "user": { "id": 4, "name": "Vikramaditya S", "collegeId": "RIT-FAC-104", "accountType": "faculty", "mobileNumber": "9940987654" },
    "items": [
      { "productId": 2, "productName": "Chicken Fried Rice", "quantity": 1, "price": 110 }
    ]
  }
]
```

## Terminals
<!-- key: terminals -->
```json
[
  { "id": 1, "name": "Counter 1 Printer", "location": "Main Hall — East", "deviceId": "Esp 32 - A4B2C3D4E5F6", "paired": true, "blocked": false, "lastHeartbeatSecondsAgo": 4 },
  { "id": 2, "name": "Juice Bar Kiosk", "location": "Food Court — Block B", "deviceId": "Esp 32 - 112233445566", "paired": true, "blocked": false, "lastHeartbeatSecondsAgo": 14 },
  { "id": 3, "name": "Corner Café Terminal", "location": "Library Walkway", "deviceId": null, "paired": false, "blocked": false, "lastHeartbeatSecondsAgo": null }
]
```

## Workers
<!-- key: workers -->
```json
[
  { "id": 1, "name": "Krishna", "role": "Head Cashier", "counter": "Main Counter 1", "shift": "Morning (7AM–2PM)", "mobile": "9840011223", "onDuty": true },
  { "id": 2, "name": "Senthil Nathan", "role": "Counter Cashier", "counter": "Main Counter 2", "shift": "Morning (7AM–2PM)", "mobile": "9840022334", "onDuty": true },
  { "id": 3, "name": "Kavitha M", "role": "Parcel & KOT Desk", "counter": "Parcel Counter", "shift": "Morning (7AM–2PM)", "mobile": "9840033445", "onDuty": true },
  { "id": 4, "name": "Prakash V", "role": "Counter Cashier", "counter": "Juice Bar Kiosk", "shift": "Afternoon (2PM–8PM)", "mobile": "9840044556", "onDuty": false }
]
```
