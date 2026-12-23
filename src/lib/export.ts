/** Data export/backup payload. Versioned so future imports can migrate. */
export type ExportPayload={format:'garage-system-export';version:1;exportedAt:string;dataMode:string;bookings:unknown[];ops:unknown;customers?:unknown[];audit?:unknown[]};
export function buildExport(input:{dataMode:string;bookings:unknown[];ops:unknown;customers?:unknown[];audit?:unknown[]},now=new Date()):ExportPayload{
 return {format:'garage-system-export',version:1,exportedAt:now.toISOString(),dataMode:input.dataMode,bookings:input.bookings,ops:input.ops,customers:input.customers,audit:input.audit};}
const isObj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
/** Deep validation for backup restore/import. Validate-only callers must
 * never partially apply a payload that fails here. */
export function validateExport(v:unknown):{ok:true;payload:ExportPayload;counts:{bookings:number;jobCards:number;parts:number}}|{ok:false;error:string}{
 if(!isObj(v))return{ok:false,error:'Export must be a JSON object.'};
 if(v.format!=='garage-system-export')return{ok:false,error:'Not a garage-system export.'};
 if(v.version!==1)return{ok:false,error:`Unsupported export version ${String(v.version)}.`};
 if(typeof v.exportedAt!=='string'||Number.isNaN(Date.parse(v.exportedAt)))return{ok:false,error:'Export exportedAt must be an ISO date.'};
 if(typeof v.dataMode!=='string'||!v.dataMode)return{ok:false,error:'Export dataMode is required.'};
 if(!Array.isArray(v.bookings))return{ok:false,error:'Export bookings must be a list.'};
 if(v.bookings.length>10000)return{ok:false,error:'Export has too many bookings.'};
 for(const b of v.bookings){if(!isObj(b)||typeof b.id!=='string'||typeof b.reference!=='string'
  ||typeof b.date!=='string'||typeof b.status!=='string')
  return{ok:false,error:'Every booking needs string id, reference, date and status.'};}
 if(!isObj(v.ops))return{ok:false,error:'Export ops must be an object.'};
 const ops=v.ops;let jobCards=0,parts=0;
 if(ops.jobCards!==undefined){if(!isObj(ops.jobCards))return{ok:false,error:'ops.jobCards must be an object.'};jobCards=Object.keys(ops.jobCards).length;}
 if(ops.inventory!==undefined){if(!isObj(ops.inventory)||!Array.isArray(ops.inventory.parts)||!Array.isArray(ops.inventory.movements))
  return{ok:false,error:'ops.inventory needs parts and movements lists.'};parts=ops.inventory.parts.length;}
 if(v.customers!==undefined&&!Array.isArray(v.customers))return{ok:false,error:'customers must be a list.'};
 if(v.audit!==undefined&&!Array.isArray(v.audit))return{ok:false,error:'audit must be a list.'};
 return{ok:true,payload:v as ExportPayload,counts:{bookings:v.bookings.length,jobCards,parts}};}
