import {garage} from '../config/garage.ts';
import type {Booking} from './bookings.ts';
/** Bay schedule view model: slots x bays for one date. Bay count defaults
 * to booking capacity; assignment is deterministic by slot order (demo),
 * production bay assignment belongs on the booking row. */
export type BayCell={bay:number;booking:Booking|null};
export type ScheduleRow={timeSlot:string;cells:BayCell[];load:number;capacity:number;full:boolean};
export function baySchedule(bookings:Booking[],date:string,bays=garage.booking.capacityPerSlot,slots=garage.booking.timeSlots):ScheduleRow[]{
 const capacity=Math.max(1,Math.min(20,bays));
 return slots.map(timeSlot=>{
  const inSlot=bookings.filter(b=>b.date===date&&b.timeSlot===timeSlot&&b.status!=='cancelled')
   .sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  return {timeSlot,load:inSlot.length,capacity,full:inSlot.length>=capacity,
   cells:Array.from({length:capacity},(_,i)=>({bay:i+1,booking:inSlot[i]??null}))};});}
export function weekDates(startIso:string):string[]{const [y,m,d]=startIso.split('-').map(Number);
 return Array.from({length:7},(_,i)=>{const dt=new Date(y,m-1,d+i);return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;});}
