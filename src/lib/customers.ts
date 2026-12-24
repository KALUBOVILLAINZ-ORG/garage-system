import type { Booking } from './bookings.ts';
import { serviceById } from './bookings.ts';
/** Customers/vehicles derived from bookings/jobs. Production: own tables (migration 003) linked by phone/plate; derivation keeps demo + API consistent. */
export type VehicleRecord={plate:string;model:string;bookingCount:number;lastVisit:string;history:Booking[]};
export type CustomerRecord={id:string;name:string;phone:string;vehicles:VehicleRecord[];bookingCount:number;lastVisit:string;history:Booking[]};
const normPhone=(p:string)=>p.replace(/\D/g,'');
export function deriveCustomers(bookings:Booking[]):CustomerRecord[]{
 const map=new Map<string,Booking[]>();
 for(const b of bookings){const k=normPhone(b.phone)||b.customerName.toLowerCase();map.set(k,[...(map.get(k)??[]),b]);}
 return [...map.entries()].map(([id,list])=>{
  const history=[...list].sort((a,b)=>`${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`));
  const vmap=new Map<string,Booking[]>();
  for(const b of history){const plate=b.vehiclePlate.toUpperCase();vmap.set(plate,[...(vmap.get(plate)??[]),b]);}
  return {id,name:history[0].customerName,phone:history[0].phone,bookingCount:history.length,lastVisit:history[0].date,history,
   vehicles:[...vmap.entries()].map(([plate,v])=>({plate,model:v.find(x=>x.vehicleModel)?.vehicleModel??'',bookingCount:v.length,lastVisit:v[0].date,history:v}))};
 }).sort((a,b)=>b.lastVisit.localeCompare(a.lastVisit));
}
export function searchCustomers(customers:CustomerRecord[],query:string):CustomerRecord[]{
 const q=query.trim().toLowerCase(); if(!q)return customers;
 return customers.filter(c=>[c.name,c.phone,...c.vehicles.flatMap(v=>[v.plate,v.model])].join(' ').toLowerCase().includes(q));
}
export function vehicleHistory(bookings:Booking[],plate:string):Booking[]{
 return bookings.filter(b=>b.vehiclePlate.toUpperCase()===plate.trim().toUpperCase())
  .sort((a,b)=>`${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`));
}
export function historyLabel(b:Booking):string{return `${b.date} · ${serviceById(b.serviceId)?.name??b.serviceId} · ${b.status}`;}
