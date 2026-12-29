import { seedInventory, type InventoryState } from '../lib/inventory.ts';
import type { JobCard } from '../lib/job-card.ts';
import { enqueue, type OutboxMessage } from '../lib/notifications.ts';
import { defaultSettings, validateSettings, type GarageSettings } from '../lib/settings.ts';
import { deriveCustomers } from '../lib/customers.ts';
import type { Booking } from '../lib/bookings.ts';
import { makeInvoiceNumber, nextInvoiceSequence } from '../lib/invoice.ts';
import type { RightsRequest } from '../lib/privacy.ts';
import type { SupportRequest } from '../lib/support.ts';
import { getDbPool } from './db.ts';
export type OpsState={jobCards:Record<string,JobCard>;inventory:InventoryState;settings:GarageSettings;outbox:OutboxMessage[];rightsRequests:RightsRequest[];supportRequests:SupportRequest[]};
export type AuditEntry={id:string;actor:string;actorRole:string;action:string;entity:string;entityId:string;detail:Record<string,unknown>;createdAt:string};
export interface OpsRepository{readonly mode:'demo-memory'|'postgresql';get():Promise<OpsState>;put(patch:Partial<OpsState>):Promise<OpsState>;enqueue(m:OutboxMessage):Promise<OutboxMessage[]>;
 audit(e:Omit<AuditEntry,'id'|'createdAt'>):Promise<void>;listAudit(limit?:number):Promise<AuditEntry[]>;
 syncCustomers(bookings:Booking[]):Promise<number>;nextInvoiceNumber(year:number,existing:string[]):Promise<string>;}
const seed=():OpsState=>({jobCards:{},inventory:seedInventory(),settings:defaultSettings(),outbox:[],rightsRequests:[],supportRequests:[]});
export class MemoryOpsRepository implements OpsRepository{readonly mode='demo-memory' as const;private state=seed();private auditLog:AuditEntry[]=[];private invoiceSeq=new Map<number,number>();
 async get(){return structuredClone(this.state);}
 async put(patch:Partial<OpsState>){this.state={...this.state,...structuredClone(patch)};return this.get();}
 async enqueue(m:OutboxMessage){this.state.outbox=enqueue(this.state.outbox,m);return structuredClone(this.state.outbox);}
 async audit(e:Omit<AuditEntry,'id'|'createdAt'>){this.auditLog.unshift({...e,id:`audit-${Date.now()}-${this.auditLog.length}`,createdAt:new Date().toISOString()});this.auditLog=this.auditLog.slice(0,500);}
 async listAudit(limit=100){return structuredClone(this.auditLog.slice(0,limit));}
 async syncCustomers(bookings:Booking[]){return deriveCustomers(bookings).length;}
 async nextInvoiceNumber(year:number,existing:string[]){const next=Math.max(this.invoiceSeq.get(year)??1,nextInvoiceSequence(existing,year));this.invoiceSeq.set(year,next+1);return makeInvoiceNumber(year,next);}}
type Q={query(text:string,params?:unknown[]):Promise<{rows:Record<string,unknown>[]}>};
/**
 * PostgreSQL ops repository: row-level where feasible.
 * settings -> garage_settings, inventory -> parts/stock_movements,
 * job cards -> job_cards/job_lines/payments when the booking row exists,
 * customers/vehicles -> customers/vehicles, audit -> audit_log,
 * invoice numbers -> invoice_sequences (transactional increment).
 * Orphan demo job cards (booking not in DB) fall back to ops_documents
 * JSONB bridge so nothing is silently lost. Live PG run still unverified
 * (docs/KNOWN_ISSUES.md).
 */
export class PostgresOpsRepository implements OpsRepository{readonly mode='postgresql' as const;private db:Q;constructor(db:Q){this.db=db;}
 async get():Promise<OpsState>{const base=seed();
  try{const s=await this.db.query('SELECT settings FROM garage_settings WHERE id=1');
   if(s.rows[0]){const v=validateSettings(s.rows[0].settings);if(v.ok)base.settings=v.settings;}
   const parts=await this.db.query(`SELECT p.*,COALESCE(SUM(m.delta),0) AS stock FROM parts p LEFT JOIN stock_movements m ON m.part_id=p.id GROUP BY p.id ORDER BY p.name`);
   if(parts.rows.length){const moves=await this.db.query('SELECT * FROM stock_movements ORDER BY recorded_at DESC LIMIT 500');
    base.inventory={parts:parts.rows.map(r=>({id:String(r.id),sku:String(r.sku),name:String(r.name),unit:String(r.unit),costLkr:Number(r.cost_lkr),priceLkr:Number(r.price_lkr),stock:Number(r.stock),reorderAt:Number(r.reorder_at)})),
     movements:moves.rows.map(r=>({id:String(r.id),partId:String(r.part_id),delta:Number(r.delta),reason:r.reason as never,bookingId:r.booking_id?String(r.booking_id):undefined,note:String(r.note??''),recordedAt:new Date(String(r.recorded_at)).toISOString()}))};}
   const cards=await this.db.query('SELECT * FROM job_cards');
   for(const c of cards.rows){const lines=await this.db.query('SELECT * FROM job_lines WHERE job_card_id=$1 ORDER BY created_at',[c.id]);
    const pays=await this.db.query('SELECT * FROM payments WHERE job_card_id=$1 ORDER BY recorded_at',[c.id]);
    base.jobCards[String(c.booking_id)]={bookingId:String(c.booking_id),approval:c.approval as JobCard['approval'],discountLkr:Number(c.discount_lkr),updatedAt:new Date(String(c.updated_at)).toISOString(),
     lines:lines.rows.map(r=>({id:String(r.id),kind:r.kind as never,description:String(r.description),quantity:Number(r.quantity),unitPriceLkr:Number(r.unit_price_lkr),partId:r.part_id?String(r.part_id):undefined})),
     payments:pays.rows.map(r=>({id:String(r.id),method:r.method as never,amountLkr:Number(r.amount_lkr),note:String(r.note??''),recordedAt:new Date(String(r.recorded_at)).toISOString()}))};}
   // JSONB bridge fallback for orphan cards / pre-row-level data.
   const docs=await this.db.query("SELECT key,value FROM ops_documents WHERE key IN('jobCards','inventory','settings')");
   for(const r of docs.rows){if(r.key==='jobCards'){for(const [k,v] of Object.entries(r.value as Record<string,JobCard>))if(!base.jobCards[k])base.jobCards[k]=v;}
    if(r.key==='inventory'&&parts.rows.length===0)base.inventory=r.value as InventoryState;}
   const out=await this.db.query('SELECT * FROM notification_outbox ORDER BY created_at DESC LIMIT 200');
   base.outbox=out.rows.map(r=>({id:String(r.id),bookingId:String(r.booking_id??''),reference:String(r.reference),channel:r.channel as OutboxMessage['channel'],to:String(r.recipient),template:r.template as OutboxMessage['template'],body:String(r.body),status:r.status as OutboxMessage['status'],createdAt:new Date(String(r.created_at)).toISOString(),dedupeKey:String(r.dedupe_key)}));
   try{const rr=await this.db.query('SELECT * FROM privacy_rights_requests ORDER BY created_at DESC LIMIT 200');
    base.rightsRequests=rr.rows.map(r=>({id:String(r.id),type:r.type as RightsRequest['type'],reference:String(r.reference),note:String(r.note??''),status:r.status as RightsRequest['status'],createdAt:new Date(String(r.created_at)).toISOString(),completedAt:r.completed_at?new Date(String(r.completed_at)).toISOString():null,staffNote:String(r.staff_note??'')}));}catch{/* migration 007 not applied yet */}
   try{const sr=await this.db.query('SELECT * FROM support_requests ORDER BY created_at DESC LIMIT 200');
    base.supportRequests=sr.rows.map(r=>({id:String(r.id),category:r.category as SupportRequest['category'],description:String(r.description),contact:String(r.contact??''),reference:String(r.reference??''),status:r.status as SupportRequest['status'],createdAt:new Date(String(r.created_at)).toISOString(),staffNote:String(r.staff_note??'')}));}catch{/* migration 010 not applied yet */}
  }catch{/* migrations not applied: demo seed, documented unverified */}
  return base;}
 async put(patch:Partial<OpsState>){
  if(patch.settings)await this.db.query('INSERT INTO garage_settings(id,settings) VALUES(1,$1::jsonb) ON CONFLICT(id) DO UPDATE SET settings=EXCLUDED.settings,updated_at=now()',[JSON.stringify(patch.settings)]);
  if(patch.inventory){for(const p of patch.inventory.parts)await this.db.query('INSERT INTO parts(id,sku,name,unit,cost_lkr,price_lkr,reorder_at) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO UPDATE SET sku=EXCLUDED.sku,name=EXCLUDED.name,unit=EXCLUDED.unit,cost_lkr=EXCLUDED.cost_lkr,price_lkr=EXCLUDED.price_lkr,reorder_at=EXCLUDED.reorder_at',[p.id,p.sku,p.name,p.unit,p.costLkr,p.priceLkr,p.reorderAt]);
   for(const m of patch.inventory.movements)await this.db.query('INSERT INTO stock_movements(id,part_id,delta,reason,booking_id,note,recorded_at) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING',[m.id,m.partId,m.delta,m.reason,m.bookingId??null,m.note,m.recordedAt]).catch(()=>{});}
  if(patch.jobCards){const orphans:Record<string,JobCard>={};
   for(const card of Object.values(patch.jobCards)){const cardId=`job-${card.bookingId}`;
    try{await this.db.query('INSERT INTO job_cards(id,booking_id,approval,discount_lkr,updated_at) VALUES($1,$2,$3,$4,now()) ON CONFLICT(booking_id) DO UPDATE SET approval=EXCLUDED.approval,discount_lkr=EXCLUDED.discount_lkr,updated_at=now()',[cardId,card.bookingId,card.approval,card.discountLkr]);
     await this.db.query('DELETE FROM job_lines WHERE job_card_id=$1',[cardId]);
     for(const l of card.lines)await this.db.query('INSERT INTO job_lines(id,job_card_id,kind,description,quantity,unit_price_lkr,part_id) VALUES($1,$2,$3,$4,$5,$6,$7)',[l.id,cardId,l.kind,l.description,l.quantity,l.unitPriceLkr,l.partId??null]);
     for(const p of card.payments)await this.db.query('INSERT INTO payments(id,job_card_id,method,amount_lkr,note,recorded_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO NOTHING',[p.id,cardId,p.method,p.amountLkr,p.note,p.recordedAt]);
    }catch{orphans[card.bookingId]=card;}}
   await this.db.query("INSERT INTO ops_documents(key,value) VALUES('jobCards',$1::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=now()",[JSON.stringify(orphans)]);}
  if(patch.rightsRequests){for(const r of patch.rightsRequests)await this.db.query('INSERT INTO privacy_rights_requests(id,type,reference,note,status,created_at,completed_at,staff_note) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO UPDATE SET status=EXCLUDED.status,completed_at=EXCLUDED.completed_at,staff_note=EXCLUDED.staff_note',[r.id,r.type,r.reference,r.note,r.status,r.createdAt,r.completedAt,r.staffNote]).catch(()=>{});}
  if(patch.supportRequests){for(const r of patch.supportRequests)await this.db.query('INSERT INTO support_requests(id,category,description,contact,reference,status,staff_note,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO UPDATE SET status=EXCLUDED.status,staff_note=EXCLUDED.staff_note',[r.id,r.category,r.description,r.contact,r.reference,r.status,r.staffNote,r.createdAt]).catch(()=>{});}
  return this.get();}
 async enqueue(m:OutboxMessage){await this.db.query('INSERT INTO notification_outbox(id,booking_id,reference,channel,recipient,template,body,status,dedupe_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(dedupe_key) DO NOTHING',[m.id,m.bookingId||null,m.reference,m.channel,m.to,m.template,m.body,m.status,m.dedupeKey]);return (await this.get()).outbox;}
 async audit(e:Omit<AuditEntry,'id'|'createdAt'>){await this.db.query('INSERT INTO audit_log(actor,actor_role,action,entity,entity_id,detail) VALUES($1,$2,$3,$4,$5,$6::jsonb)',[e.actor,e.actorRole,e.action,e.entity,e.entityId,JSON.stringify(e.detail)]).catch(()=>{});}
 async listAudit(limit=100){try{const {rows}=await this.db.query('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT $1',[Math.min(500,limit)]);
  return rows.map(r=>({id:String(r.id),actor:String(r.actor),actorRole:String(r.actor_role??''),action:String(r.action),entity:String(r.entity),entityId:String(r.entity_id),detail:(r.detail??{}) as Record<string,unknown>,createdAt:new Date(String(r.created_at)).toISOString()}));}catch{return[];}}
 async syncCustomers(bookings:Booking[]){const customers=deriveCustomers(bookings);let n=0;
  for(const c of customers){const cid=`cust-${c.id}`;await this.db.query('INSERT INTO customers(id,name,phone) VALUES($1,$2,$3) ON CONFLICT(phone) DO UPDATE SET name=EXCLUDED.name',[cid,c.name,c.phone]).catch(()=>{});
   for(const v of c.vehicles)await this.db.query('INSERT INTO vehicles(id,customer_id,plate,model) VALUES($1,$2,$3,$4) ON CONFLICT(plate) DO UPDATE SET model=EXCLUDED.model',[`veh-${v.plate}`,cid,v.plate,v.model]).catch(()=>{});n++;}
  return n;}
 async nextInvoiceNumber(year:number,_existing:string[]){void _existing;
  const {rows}=await this.db.query('INSERT INTO invoice_sequences(year,next_value) VALUES($1,2) ON CONFLICT(year) DO UPDATE SET next_value=invoice_sequences.next_value+1 RETURNING next_value',[year]);
  return makeInvoiceNumber(year,Number(rows[0].next_value)-1);}}
let singleton:OpsRepository|undefined;
export function getOpsRepository():OpsRepository{if(singleton)return singleton;const pool=getDbPool();if(!pool){singleton=new MemoryOpsRepository();return singleton;}singleton=new PostgresOpsRepository(pool as unknown as Q);return singleton;}
const isObj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max;
const num=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const int=(v:unknown,min:number,max:number)=>Number.isInteger(v)&&num(v,min,max);
/**
 * Deep allowlist validation for ops sync. The previous shallow check let
 * any staff session with one permission write arbitrary job-card /
 * inventory JSON (negative payments, forged approvals, oversold stock,
 * prototype keys). Every field is now type/range/enum checked and
 * unknown fields are dropped (mass-assignment defence).
 */
export function validateOpsPatch(body:unknown):Partial<OpsState>{
 if(!isObj(body))throw new Error('Body must be an object.');
 const patch:Partial<OpsState>={};
 if(body.jobCards!==undefined){
  if(!isObj(body.jobCards))throw new Error('jobCards must be an object.');
  const entries=Object.entries(body.jobCards);
  if(entries.length>500)throw new Error('Too many job cards.');
  const cards:OpsState['jobCards']={};
  for(const [key,raw] of entries){
   if(!isObj(raw)||raw.bookingId!==key)throw new Error('Job card key must match bookingId.');
   if(!['draft','sent','approved','declined'].includes(String(raw.approval)))throw new Error('Invalid approval state.');
   if(!int(raw.discountLkr,0,100_000_000))throw new Error('Invalid discount.');
   if(!Array.isArray(raw.lines)||raw.lines.length>200)throw new Error('Invalid job lines.');
   if(!Array.isArray(raw.payments)||raw.payments.length>200)throw new Error('Invalid payments.');
   const lines=raw.lines.map((l:unknown)=>{
    if(!isObj(l)||!str(l.id,80)||!['service','labour','part','other'].includes(String(l.kind))
     ||!str(l.description,160)||!num(l.quantity,0.01,999)||!int(l.unitPriceLkr,0,100_000_000)
     ||(l.partId!==undefined&&!str(l.partId,80)))throw new Error('Invalid job line.');
    return {id:l.id as string,kind:l.kind as never,description:l.description as string,
     quantity:l.quantity as number,unitPriceLkr:l.unitPriceLkr as number,
     ...(l.partId?{partId:l.partId as string}:{})};});
   const payments=raw.payments.map((pay:unknown)=>{
    if(!isObj(pay)||!str(pay.id,80)
     ||!['cash','bank-transfer','card-at-garage'].includes(String(pay.method))
     ||!int(pay.amountLkr,1,100_000_000)||!str(pay.note??'',200)
     ||!str(pay.recordedAt,40))throw new Error('Invalid payment.');
    return {id:pay.id as string,method:pay.method as never,amountLkr:pay.amountLkr as number,
     note:(pay.note as string)??'',recordedAt:pay.recordedAt as string};});
   cards[key]={bookingId:key,approval:raw.approval as never,discountLkr:raw.discountLkr as number,
    lines,payments,updatedAt:str(raw.updatedAt,40)?raw.updatedAt as string:new Date().toISOString()};}
  patch.jobCards=cards;}
 if(body.inventory!==undefined){
  const inv=body.inventory;
  if(!isObj(inv)||!Array.isArray(inv.parts)||!Array.isArray(inv.movements))throw new Error('inventory needs parts and movements.');
  if(inv.parts.length>1000||inv.movements.length>5000)throw new Error('Inventory payload too large.');
  const parts=inv.parts.map((part:unknown)=>{
   if(!isObj(part)||!str(part.id,80)||!str(part.sku,60)||!str(part.name,160)||!str(part.unit,30)
    ||!int(part.costLkr,0,100_000_000)||!int(part.priceLkr,0,100_000_000)
    ||!num(part.stock,0,1_000_000)||!num(part.reorderAt,0,1_000_000))throw new Error('Invalid part (stock cannot be negative).');
   return {id:part.id as string,sku:part.sku as string,name:part.name as string,unit:part.unit as string,
    costLkr:part.costLkr as number,priceLkr:part.priceLkr as number,stock:part.stock as number,reorderAt:part.reorderAt as number};});
  const partIds=new Set(parts.map(x=>x.id));
  const movements=inv.movements.map((m:unknown)=>{
   if(!isObj(m)||!str(m.id,80)||!str(m.partId,80)||!partIds.has(m.partId as string)
    ||!num(m.delta,-1_000_000,1_000_000)||m.delta===0
    ||!['opening','received','issued-to-job','returned-from-job','adjustment'].includes(String(m.reason))
    ||!str(m.note??'',200)||!str(m.recordedAt,40)
    ||(m.bookingId!==undefined&&!str(m.bookingId,80)))throw new Error('Invalid stock movement.');
   return {id:m.id as string,partId:m.partId as string,delta:m.delta as number,reason:m.reason as never,
    note:(m.note as string)??'',recordedAt:m.recordedAt as string,
    ...(m.bookingId?{bookingId:m.bookingId as string}:{})};});
  patch.inventory={parts,movements};}
 if(body.settings!==undefined){const v=validateSettings(body.settings);if(!v.ok)throw new Error(v.error);patch.settings=v.settings;}
 if(Object.keys(patch).length===0)throw new Error('Nothing to update: send jobCards, inventory or settings.');
 return patch;}
