import type {Booking} from './bookings.ts';
import {jobTotals,type JobCard} from './job-card.ts';
/** Invoice numbering: INV-YYYY-NNNN, sequence supplied by repository/caller.
 * Demo sequence derives from existing numbers; production must allocate
 * transactionally in PostgreSQL (invoice_sequences table, migration 004). */
export function makeInvoiceNumber(year:number,sequence:number):string{
 if(!Number.isInteger(year)||year<2000||year>9999)throw new Error('Invoice year is invalid.');
 if(!Number.isInteger(sequence)||sequence<1)throw new Error('Invoice sequence must start at 1.');
 return `INV-${year}-${String(sequence).padStart(4,'0')}`;}
export function nextInvoiceSequence(existing:string[],year:number):number{
 const prefix=`INV-${year}-`;let max=0;
 for(const n of existing){if(n.startsWith(prefix)){const v=Number(n.slice(prefix.length));if(Number.isInteger(v))max=Math.max(max,v);}}
 return max+1;}
export type Invoice={number:string;issuedAt:string;bookingReference:string;customerName:string;phone:string;vehiclePlate:string;lines:JobCard['lines'];totals:ReturnType<typeof jobTotals>;approval:JobCard['approval'];isTaxInvoice:boolean;taxNote:string};
export function buildInvoice(card:JobCard,booking:Booking,number:string,tax:{label:string;ratePercent:number},opts:{taxRegistered?:boolean;issuedAt?:string}={}):Invoice{
 if(card.lines.length===0)throw new Error('Cannot invoice an empty job card.');
 const registered=opts.taxRegistered===true&&tax.ratePercent>0;
 return {number,issuedAt:opts.issuedAt??new Date().toISOString(),bookingReference:booking.reference,customerName:booking.customerName,phone:booking.phone,vehiclePlate:booking.vehiclePlate,lines:card.lines,totals:jobTotals(card,tax),approval:card.approval,isTaxInvoice:registered,taxNote:registered?`${tax.label} at ${tax.ratePercent}% included as configured.`:'Not a tax invoice: garage tax registration/rate not configured or demo preset.'};}
