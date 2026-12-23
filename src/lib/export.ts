/** Data export/backup payload. Versioned so future imports can migrate. */
export type ExportPayload={format:'garage-system-export';version:1;exportedAt:string;dataMode:string;bookings:unknown[];ops:unknown;customers?:unknown[];audit?:unknown[]};
export function buildExport(input:{dataMode:string;bookings:unknown[];ops:unknown;customers?:unknown[];audit?:unknown[]},now=new Date()):ExportPayload{
 return {format:'garage-system-export',version:1,exportedAt:now.toISOString(),dataMode:input.dataMode,bookings:input.bookings,ops:input.ops,customers:input.customers,audit:input.audit};}
export function validateExport(v:unknown):{ok:true;payload:ExportPayload}|{ok:false;error:string}{
 if(!v||typeof v!=='object')return{ok:false,error:'Export must be a JSON object.'};
 const p=v as Record<string,unknown>;
 if(p.format!=='garage-system-export')return{ok:false,error:'Not a garage-system export.'};
 if(p.version!==1)return{ok:false,error:`Unsupported export version ${String(p.version)}.`};
 if(!Array.isArray(p.bookings))return{ok:false,error:'Export bookings must be a list.'};
 return{ok:true,payload:v as ExportPayload};}
