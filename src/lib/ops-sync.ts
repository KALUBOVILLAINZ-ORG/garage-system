/** Best-effort sync of demo browser state to staff ops API. Local storage remains fallback; failures are silent in UI but server state is authoritative when reachable. */
let timer:ReturnType<typeof setTimeout>|undefined;let pending:Record<string,unknown>={};
export function syncOps(patch:Record<string,unknown>):void{
 if(typeof window==='undefined')return;pending={...pending,...patch};
 if(timer)clearTimeout(timer);
 timer=setTimeout(()=>{const body=pending;pending={};fetch('/api/ops',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).catch(()=>{});},400);
}
export async function loadOps():Promise<Record<string,unknown>|null>{
 try{const res=await fetch('/api/ops',{cache:'no-store'});if(!res.ok)return null;const data=await res.json() as {ops?:Record<string,unknown>};return data.ops??null;}catch{return null;}
}
