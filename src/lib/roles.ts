/**
 * Staff roles/permissions — PROPOSAL, not locked yet.
 * Owner/manager/receptionist/mechanic is a starting model to validate
 * with a real garage. Deny by default: unknown role/permission = false.
 */
export type StaffRole='owner'|'manager'|'receptionist'|'mechanic';
export type Permission='booking.view'|'booking.advance'|'booking.cancel'|'jobcard.edit'|'payment.record'|'inventory.edit'|'settings.edit'|'customers.view'|'reports.view'|'data.export'|'audit.view'|'staff.manage'|'privacy.rights'|'customer.contact.view'|'support.view';
export const ROLE_LABELS:Record<StaffRole,string>={owner:'Owner',manager:'Manager',receptionist:'Receptionist',mechanic:'Mechanic'};
const MATRIX:Record<StaffRole,Permission[]>={
 owner:['support.view','privacy.rights','customer.contact.view','booking.view','booking.advance','booking.cancel','jobcard.edit','payment.record','inventory.edit','settings.edit','customers.view','reports.view','data.export','audit.view','staff.manage'],
 manager:['support.view','privacy.rights','customer.contact.view','booking.view','booking.advance','booking.cancel','jobcard.edit','payment.record','inventory.edit','settings.edit','customers.view','reports.view','audit.view'],
 receptionist:['support.view','customer.contact.view','booking.view','booking.advance','booking.cancel','customers.view','payment.record'],
 mechanic:['booking.view','booking.advance','jobcard.edit','inventory.edit'],
};
export function isStaffRole(v:unknown):v is StaffRole{return typeof v==='string'&&v in MATRIX;}
export function can(role:unknown,permission:Permission):boolean{return isStaffRole(role)&&MATRIX[role].includes(permission);}
export function permissionsFor(role:StaffRole):Permission[]{return [...MATRIX[role]];}
