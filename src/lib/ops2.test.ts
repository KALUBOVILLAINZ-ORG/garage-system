import assert from 'node:assert/strict';import test from 'node:test';
import {can,permissionsFor} from './roles.ts';
import {buildInvoice,makeInvoiceNumber,nextInvoiceSequence} from './invoice.ts';
import {baySchedule,weekDates} from './schedule.ts';
import {consentAllows,grantConsent,revokeConsent} from './passport.ts';
import {buildExport,validateExport} from './export.ts';
import {seedBookings} from './bookings.ts';
import {emptyJobCard} from './job-card.ts';
test('roles deny by default and mechanic cannot export/settings/reports',()=>{
 assert.equal(can('mechanic','data.export'),false);assert.equal(can('mechanic','settings.edit'),false);
 assert.equal(can('mechanic','reports.view'),false);assert.equal(can('receptionist','inventory.edit'),false);
 assert.equal(can('manager','data.export'),false);assert.equal(can('owner','data.export'),true);
 assert.equal(can('unknown','booking.view'),false);assert.equal(can(undefined,'booking.view'),false);
 assert.ok(permissionsFor('owner').length>permissionsFor('mechanic').length);});
test('invoice numbering and tax honesty',()=>{
 assert.equal(makeInvoiceNumber(2026,7),'INV-2026-0007');
 assert.equal(nextInvoiceSequence(['INV-2026-0007','INV-2025-0099','junk'],2026),8);
 const b=seedBookings('2026-12-23','2026-12-24')[0];const card=emptyJobCard(b);
 const inv=buildInvoice(card,b,'INV-2026-0001',{label:'Tax',ratePercent:0});
 assert.equal(inv.isTaxInvoice,false);assert.match(inv.taxNote,/Not a tax invoice/);
 const tax=buildInvoice(card,b,'INV-2026-0002',{label:'VAT',ratePercent:18},{taxRegistered:true});
 assert.equal(tax.isTaxInvoice,true);assert.throws(()=>buildInvoice({...card,lines:[]},b,'INV-2026-0003',{label:'Tax',ratePercent:0}));});
test('bay schedule capacity and week dates',()=>{
 const bs=seedBookings('2026-12-23','2026-12-24');const rows=baySchedule(bs,'2026-12-23',2);
 assert.equal(rows[0].cells.length,2);assert.ok(rows.some(r=>r.load>0));
 assert.deepEqual(weekDates('2026-12-28')[6],'2027-01-03');});
test('passport consent expiry, scope and revocation',()=>{
 const now=new Date('2026-12-23T00:00:00Z');
 const c=grantConsent({plate:'cab-4821',garageName:'Demo Garage',scopes:['service-history'],days:30},now);
 assert.equal(c.plate,'CAB-4821');assert.equal(consentAllows(c,'service-history',now),true);
 assert.equal(consentAllows(c,'invoices',now),false);
 assert.equal(consentAllows(revokeConsent(c,now),'service-history',now),false);
 assert.equal(consentAllows(c,'service-history',new Date('2027-02-01T00:00:00Z')),false);
 assert.throws(()=>grantConsent({plate:'CAB-1',garageName:'x',scopes:[],days:1},now));});
test('export payload validates and rejects foreign JSON',()=>{
 const p=buildExport({dataMode:'demo-memory',bookings:[],ops:{}});
 assert.equal(validateExport(p).ok,true);assert.equal(validateExport({format:'other'}).ok,false);
 assert.equal(validateExport(null).ok,false);});
