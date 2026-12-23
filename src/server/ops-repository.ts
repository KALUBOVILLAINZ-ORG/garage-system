import { seedInventory, type InventoryState } from '../lib/inventory.ts';
import type { JobCard } from '../lib/job-card.ts';
import { enqueue, type OutboxMessage } from '../lib/notifications.ts';
import { defaultSettings, validateSettings, type GarageSettings } from '../lib/settings.ts';
export type OpsState={jobCards:Record<string,JobCard>;inventory:InventoryState;settings:GarageSettings;outbox:OutboxMessage[]};
export interface OpsRepository{readonly mode:'demo-memory'|'postgresql';get():Promise<OpsState>;put(patch:Partial<OpsState>):Promise<OpsState>;enqueue(m:OutboxMessage):Promise<OutboxMessage[]>;}
const seed=():OpsState=>({jobCards:{},inventory:seedInventory(),settings:defaultSettings(),outbox:[]});
export class MemoryOpsRepository implements OpsRepository{readonly mode='demo-memory' as const;private state=seed();
 async get(){return structuredClone(this.state);}
 async put(patch:Partial<OpsState>){this.state={...this.state,...structuredClone(patch)};return this.get();}
 async enqueue(m:OutboxMessage){this.state.outbox=enqueue(this.state.outbox,m);return structuredClone(this.state.outbox);}}
type Q={query(text:string,params?:unknown[]):Promise<{rows:Record<string,unknown>[]}>};
export class PostgresOpsRepository implements OpsRepository{readonly mode='postgresql' as const;private db:Q;constructor(db:Q){this.db=db;}
 async get():Promise<OpsState>{const base=seed();try{const {rows}=await this.db.query("SELECT key,value FROM ops_documents WHERE key IN('jobCards','inventory','settings')");for(const r of rows){if(r.key==='jobCards')base.jobCards=r.value as OpsState['jobCards'];if(r.key==='inventory')base.inventory=r.value as InventoryState;if(r.key==='settings'){const v=validateSettings(r.value);if(v.ok)base.settings=v.settings;}}
  const out=await this.db.query('SELECT * FROM notification_outbox ORDER BY created_at DESC LIMIT 200');
  base.outbox=out.rows.map(r=>({id:String(r.id),bookingId:String(r.booking_id??''),reference:String(r.reference),channel:r.channel as OutboxMessage['channel'],to:String(r.recipient),template:r.template as OutboxMessage['template'],body:String(r.body),status:r.status as OutboxMessage['status'],createdAt:new Date(String(r.created_at)).toISOString(),dedupeKey:String(r.dedupe_key)}));}catch{/* migrations not applied: demo seed, documented unverified */}
  return base;}
 async put(patch:Partial<OpsState>){for(const key of ['jobCards','inventory','settings'] as const){if(patch[key]!==undefined)await this.db.query('INSERT INTO ops_documents(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=now()',[key,JSON.stringify(patch[key])]);}return this.get();}
 async enqueue(m:OutboxMessage){await this.db.query('INSERT INTO notification_outbox(id,booking_id,reference,channel,recipient,template,body,status,dedupe_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(dedupe_key) DO NOTHING',[m.id,m.bookingId||null,m.reference,m.channel,m.to,m.template,m.body,m.status,m.dedupeKey]);return (await this.get()).outbox;}}
let singleton:OpsRepository|undefined;
export function getOpsRepository():OpsRepository{if(singleton)return singleton;const url=process.env.DATABASE_URL;if(!url){singleton=new MemoryOpsRepository();return singleton;}
 // eslint-disable-next-line @typescript-eslint/no-require-imports
 const {Pool}=require('pg') as typeof import('pg');singleton=new PostgresOpsRepository(new Pool({connectionString:url}) as unknown as Q);return singleton;}
export function validateOpsPatch(body:unknown):Partial<OpsState>{
 if(!body||typeof body!=='object'||Array.isArray(body))throw new Error('Body must be an object.');
 const b=body as Record<string,unknown>;const patch:Partial<OpsState>={};
 if(b.jobCards!==undefined){if(!b.jobCards||typeof b.jobCards!=='object'||Array.isArray(b.jobCards))throw new Error('jobCards must be an object.');patch.jobCards=b.jobCards as OpsState['jobCards'];}
 if(b.inventory!==undefined){const inv=b.inventory as InventoryState;if(!Array.isArray(inv?.parts)||!Array.isArray(inv?.movements))throw new Error('inventory needs parts and movements.');patch.inventory=inv;}
 if(b.settings!==undefined){const v=validateSettings(b.settings);if(!v.ok)throw new Error(v.error);patch.settings=v.settings;}
 if(Object.keys(patch).length===0)throw new Error('Nothing to update: send jobCards, inventory or settings.');
 return patch;}
