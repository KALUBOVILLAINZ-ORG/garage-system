/** Package/module proposals (not locked pricing). Entitlement gating demo. */
export type ModuleKey='website'|'booking'|'portal'|'pos'|'inventory'|'customers'|'reports'|'notifications'|'settings';
export type PackageKey='web'|'pos'|'pro';
export const PACKAGES:Record<PackageKey,{label:string;modules:ModuleKey[];note:string}>={
 web:{label:'Web Presence (proposal)',modules:['website','booking'],note:'Commercial website + booking enquiry/booking.'},
 pos:{label:'Garage POS (proposal)',modules:['website','booking','pos','customers','settings'],note:'Job cards, customers/vehicles, settings.'},
 pro:{label:'Garage Pro (proposal)',modules:['website','booking','portal','pos','inventory','customers','reports','notifications','settings'],note:'Full hero journey + inventory/reports/outbox.'},
};
export function hasModule(pkg:PackageKey,mod:ModuleKey):boolean{return PACKAGES[pkg].modules.includes(mod);}
export const PACKAGE_KEY='garage-demo-package-v1';
export function loadPackage():PackageKey{try{const v=window.localStorage.getItem(PACKAGE_KEY);if(v==='web'||v==='pos'||v==='pro')return v;}catch{}return 'pro';}
export function savePackage(pkg:PackageKey):void{try{window.localStorage.setItem(PACKAGE_KEY,pkg);}catch{}window.dispatchEvent(new Event('garage-package-changed'));}
