/**
 * Vehicle passport consent — PROPOSAL preview only. No cross-garage
 * network exists; this models owner-controlled, revocable, expiring
 * consent so the UI/copy can be reviewed. Owner owns the passport;
 * garage internal costs/notes are never shared.
 */
export type ConsentScope='service-history'|'invoices'|'inspection-photos';
export type PassportConsent={id:string;plate:string;garageName:string;scopes:ConsentScope[];grantedAt:string;expiresAt:string;revokedAt?:string};
export function grantConsent(input:{plate:string;garageName:string;scopes:ConsentScope[];days:number},now=new Date()):PassportConsent{
 if(input.plate.trim().length<4)throw new Error('Enter the vehicle plate.');
 if(!input.garageName.trim())throw new Error('Name the garage receiving access.');
 if(input.scopes.length===0)throw new Error('Choose at least one thing to share.');
 if(!Number.isInteger(input.days)||input.days<1||input.days>365)throw new Error('Consent length must be 1–365 days.');
 const expires=new Date(now);expires.setDate(expires.getDate()+input.days);
 return {id:`consent-${now.getTime()}`,plate:input.plate.trim().toUpperCase(),garageName:input.garageName.trim(),scopes:[...new Set(input.scopes)],grantedAt:now.toISOString(),expiresAt:expires.toISOString()};}
export function revokeConsent(c:PassportConsent,now=new Date()):PassportConsent{return {...c,revokedAt:now.toISOString()};}
export function consentAllows(c:PassportConsent,scope:ConsentScope,now=new Date()):boolean{
 return !c.revokedAt&&new Date(c.expiresAt)>now&&c.scopes.includes(scope);}
export const PASSPORT_KEY='garage-demo-passport-consents-v1';
export function loadConsents():PassportConsent[]{try{const raw=window.localStorage.getItem(PASSPORT_KEY);if(raw){const p=JSON.parse(raw);if(Array.isArray(p))return p;}}catch{}return[];}
export function saveConsents(list:PassportConsent[]):void{try{window.localStorage.setItem(PASSPORT_KEY,JSON.stringify(list));}catch{}}
