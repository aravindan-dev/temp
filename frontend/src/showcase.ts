// Loaded only by the isolated preview build. Never contact the POS backend from this demo.
import sundae from './assets/sundae.webp';
import breakfast from './assets/canteen-breakfast.webp';

const date = new Date().toISOString();
const images = [breakfast,sundae].map(src=>new URL(src,location.href).href);
const users = ['Maya','Ashwin','Priya','Vikram','Nila','Arjun'].map((name, id) => ({
  id:id+1, name, email:name.toLowerCase()+'@example.invalid', membership:'Student',
  mobileNumber:'000000000'+id, isSuspended:false, loggedIn:id===0, createdAt:date, ritzTokenBalance:0
}));
const stalls = ['Campus Kitchen','The Juice Bar','Corner Café','Bakes & Bites'].map((name,i)=>({
  name, id:i+1, active:true, description:['Breakfast and lunch','Fresh juices','Coffee and tea','Breads and desserts'][i],
  sales:[18210,9620,8470,6520][i], orders:[178,92,81,67][i]
}));
const menu = ['Masala dosa','Berry sundae','Mango lassi','Filter coffee','Veg sandwich','Brownie'];
const products = menu.map((name,i)=>({id:i+1,productId:'RIT-10'+i, name,category:['Breakfast','Desserts','Drinks','Drinks','Snacks','Desserts'][i],
  price:[65,55,45,30,70,60][i], stock:[85,33,46,92,7,15][i], imageData:images[i], description:name, stalls:[stalls[i%4]],active:true,veg:true,parcellable:true}));
const top = products.slice(0,4).map((p,i)=>({name:p.name,category:p.category,imageUrl:p.imageData,orderCount:[186,128,105,76][i]}));
const vendors = ['Sunrise Dairy','Green Valley','Garden Foods'].map((name,i)=>({id:i+1,name,address:'Chennai',mobileNumber:'000000000'+i,phone:'000000000'+i,email:'vendor'+i+'@example.invalid',volume:[6850,3250,2150][i],orders:3+i}));
const purchases = vendors.map((vendor,i)=>({id:i+1,purchaseId:'PO-10'+(i+1),status:['OPEN','RECEIVED','PAID'][i],vendor,
  amount:vendor.volume,balance:i===2?0:vendor.volume, date:date.slice(0,10),createdAt:date,items:[{name:'Milk',quantity:15,price:50,rate:50,productName:'Milk'}]}));
const orders = users.map((user,i)=>({id:i+1,displayOrderId:'10'+(6-i),orderNumber:'PREVIEW-10'+(6-i),
  totalAmount:products[i].price*2,status:i<2?'PAID':'COMPLETED',paymentMethod:i%2?'UPI':'CASH',user,createdAt:new Date(Date.now()-i*420000).toISOString(),
  items:[{productId:i+1,productName:menu[i],quantity:2,price:products[i].price}]}));
const feedback = {averageRating:4.6, distribution:[1,2,4,21,84].map((count,i)=>({rating:i+1,count})),
  ratedItems:menu.map((name,i)=>({name, average:4.9-i/10, count:34-i*4}))};
const notices=[{id:1,title:'New meal review',type:'FEEDBACK',message:'Maya rated her breakfast.',link:'/feedback'}];
const storeOverview=stalls.map(s=>({name:s.name,sale:s.sales,orders:s.orders,taxes:0,purchase:0}));

function fixture(url:URL) {
  const path=url.pathname.replace(/^\/api/,'');
  const q=url.searchParams;
  const page=<T extends object>(rows:T[])=>{
    const query=(q.get('search')||'').toLowerCase();
    const filtered=rows.filter(r=>(!query || JSON.stringify(r).toLowerCase().includes(query)) &&
      (!q.get('status') || !('status' in r) || r.status===q.get('status')) &&
      (!q.get('paymentType') || !('paymentMethod' in r) || r.paymentMethod===q.get('paymentType')));
    const size=Number(q.get('size'))||10, start=Number(q.get('page'))*size;
    return {content:filtered.slice(start,start+size),totalElements:filtered.length,totalPages:Math.ceil(filtered.length/size)};
  };
  switch(path){
    case '/dashboard/stats': {
      const days=Math.max(1,Math.round((Date.parse(q.get('to')||date)-Date.parse(q.get('from')||date))/86400000));
      const factor=days===1 && (q.get('from')||'').slice(0,10)!==date.slice(0,10)?0.85:days;
      return {stats:{periodRevenue:Math.round(42820*factor),periodStoreRevenue:Math.round(27150*factor),activeOrders:Math.round(418*factor),
        dailyCustomers:Math.round(302*Math.sqrt(factor)),periodExpenses:Math.round(12250*factor),suspendedUserCount:0,totalSales:1850200,totalStoreRevenue:1150700},
        storeOverview:storeOverview.map(s=>({...s,sale:Math.round(s.sale*factor),orders:Math.round(s.orders*factor)})),
        hourlySales:[0,0,0,1280,5630,4280,11600,8170,4690,5230,1940,0].map((v,i)=>({time:['12am','2am','4am','6am','8am','10am','12pm','2pm','4pm','6pm','8pm','10pm'][i],value:Math.round(v*factor)})),
        trendingItems:top.map(t=>({...t,orderCount:Math.round(t.orderCount*factor)})), insights:[{text:'The busiest period was noon to 2 pm.'}]};
    }
    case '/notifications': return notices;
    case '/products':return page(products);
    case '/products/drafts':return [];
    case '/base-items':return page(['Breakfast','Desserts','Drinks','Snacks'].map((name,i)=>({id:i+1,name,active:true})));
    case '/orders/all':return page(q.get('archived')==='true'?orders.slice(2):orders);
    case '/auth/users':return page(users);
    case '/stalls':return stalls;
    case '/system/managers':return [{...users[2],role:'MANAGER',permissions:['inventory','reports']}];
    case '/system/staff':return [{...users[3],role:'STAFF',stall:stalls[0]}];
    case '/feedback/stats':return feedback;
    case '/feedback/item-stats':return {...feedback,totalReviews:112};
    case '/feedback/item-details':return page([{date,comment:'The dosa was crisp and hot.',rating:5,userName:'Maya',orderNumber:'106'}]);
    case '/purchases/vendors':return vendors;
    case '/purchases/orders':return purchases;
    case '/admin/payments/gateway':return {testMode:true,mode:'TEST',configured:false,testConfigured:false,liveConfigured:false};
    case '/purchases/summary':return {trend:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((date,i)=>({date,amount:[800,1900,1400,2850,1250,1850,2200][i]})),totalAmount:12250,balanceAmount:10100,paidAmount:2150,unpaidCount:2};
    case '/purchases/intent/summary':return {openCount:1, openItems:1,payableAmount:10100,unbilledCount:1,recentOrders:purchases,trend:[1,3,2,4,2,3].map((count,i)=>[new Date(Date.now()-(5-i)*86400000).toISOString().slice(0,10),count])};
    case '/dashboard/procurement':return {stats:{totalProcurement:12250,activeVendors:3,pendingPOs:1},topVendors:vendors,
      trends:['Jul','Aug','Sep','Oct','Nov','Dec'].map((month,i)=>({month,purchases:[4500,5700,4300,8300,6400,12250][i],orders:3+i}))};
    case '/reports/monthly':return {totalSales:42820,totalPurchases:12250,totalOrders:418,topVendor:vendors[0].name,storeOverview,
      vendorSummary:vendors.map(v=>({name:v.name,amount:v.volume,orderCount:v.orders})),topSellingItems:products.map((p,i)=>({name:p.name,quantity:60-i*4,revenue:p.price*(60-i*4)}))};
    default: return [];
  }
}
export function useSampleData(){
  window.fetch=async (resource,options)=>{
    const url=new URL(resource instanceof Request?resource.url:resource.toString(),location.href);
    await new Promise(resolve=>setTimeout(resolve,185));
    if (options?.method && options.method!=='GET') {
      if (url.pathname.startsWith('/api/notifications/mark-')) {notices.splice(0);return Response.json({success:true});}
      return Response.json({success:false,message:'Read-only preview'},{status:405});
    }
    return Response.json(fixture(url));
  };
}
