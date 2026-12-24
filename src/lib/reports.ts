import type { Booking, BookingStatus } from './bookings.ts';
import { STATUS_FLOW } from './bookings.ts';
import { jobTotals, type JobCard } from './job-card.ts';
export type ReportSummary={date:string;bookingsToday:number;dailySalesLkr:number;collectedLkr:number;pendingPaymentsLkr:number;pendingJobs:number;statusCounts:Record<string,number>;serviceMix:{serviceId:string;count:number;revenueLkr:number}[];last7Days:{date:string;bookings:number;salesLkr:number}[]};
export function buildReport(bookings:Booking[],cards:Record<string,JobCard>,today:string):ReportSummary{
 const statusCounts:Record<string,number>={}; for(const s of [...STATUS_FLOW,'cancelled'] as BookingStatus[])statusCounts[s]=bookings.filter(b=>b.status===s).length;
 let dailySalesLkr=0,collectedLkr=0,pendingPaymentsLkr=0,pendingJobs=0;
 const mix=new Map<string,{serviceId:string;count:number;revenueLkr:number}>();
 const days=new Map<string,{date:string;bookings:number;salesLkr:number}>();
 for(let i=6;i>=0;i--){const d=new Date(`${today}T00:00:00Z`);d.setUTCDate(d.getUTCDate()-i);const iso=d.toISOString().slice(0,10);days.set(iso,{date:iso,bookings:0,salesLkr:0});}
 for(const b of bookings){
  const day=days.get(b.date); if(day&&b.status!=='cancelled')day.bookings++;
  const card=cards[b.id]; const totals=card?jobTotals(card):null;
  const revenue=b.status==='cancelled'?0:(totals?.totalLkr??0);
  if(b.date===today&&b.status!=='cancelled')dailySalesLkr+=revenue;
  if(day)day.salesLkr+=revenue;
  if(totals&&b.status!=='cancelled'){collectedLkr+=totals.paidLkr;if(totals.balanceLkr>0){pendingPaymentsLkr+=totals.balanceLkr;pendingJobs++;}}
  const m=mix.get(b.serviceId)??{serviceId:b.serviceId,count:0,revenueLkr:0}; if(b.status!=='cancelled'){m.count++;m.revenueLkr+=revenue;} mix.set(b.serviceId,m);
 }
 return {date:today,bookingsToday:bookings.filter(b=>b.date===today&&b.status!=='cancelled').length,dailySalesLkr,collectedLkr,pendingPaymentsLkr,pendingJobs,statusCounts,serviceMix:[...mix.values()].sort((a,b)=>b.count-a.count),last7Days:[...days.values()]};
}
