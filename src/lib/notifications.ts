import { garage } from '../config/garage.ts';
import { STATUS_LABELS, serviceById, type Booking } from './bookings.ts';
/** Outbox only: messages are queued, never sent without provider config. */
export type NotificationChannel='whatsapp'|'sms'|'email';
export type OutboxMessage={id:string;bookingId:string;reference:string;channel:NotificationChannel;to:string;template:'booking-confirmation'|'status-change'|'ready-for-collection';body:string;status:'queued'|'sent'|'failed';createdAt:string;dedupeKey:string};
export function notificationFor(booking:Booking,kind:OutboxMessage['template'],channel:NotificationChannel='whatsapp'):OutboxMessage{
 const service=serviceById(booking.serviceId)?.name??booking.serviceId;
 const body=kind==='booking-confirmation'
  ?`Hello ${booking.customerName}, ${garage.name} received your ${service} booking ${booking.reference} for ${booking.date} at ${booking.timeSlot} (${booking.vehiclePlate}). We will confirm shortly.`
  :kind==='ready-for-collection'
  ?`Hello ${booking.customerName}, your vehicle ${booking.vehiclePlate} is ready for collection at ${garage.name}. Booking ${booking.reference}.`
  :`Hello ${booking.customerName}, your ${service} booking ${booking.reference} is now: ${STATUS_LABELS[booking.status]}.`;
 return {id:`msg-${booking.id}-${kind}-${booking.status}`,bookingId:booking.id,reference:booking.reference,channel,to:booking.phone,template:kind,body,status:'queued',createdAt:new Date().toISOString(),dedupeKey:`${booking.id}:${kind}:${booking.status}:${channel}`};
}
export function enqueue(existing:OutboxMessage[],message:OutboxMessage):OutboxMessage[]{
 return existing.some(m=>m.dedupeKey===message.dedupeKey)?existing:[message,...existing];
}
export function providerConfigured(env:Record<string,string|undefined>):boolean{
 return Boolean(env.WHATSAPP_PROVIDER_TOKEN||env.SMS_PROVIDER_API_KEY||env.EMAIL_PROVIDER_API_KEY);
}
