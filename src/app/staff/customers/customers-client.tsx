'use client';
import { useMemo,useState } from 'react';import { deriveCustomers,historyLabel,searchCustomers } from '@/lib/customers';
import { useBookings } from '@/lib/use-bookings';import styles from '../../app.module.css';
export function CustomersClient(){const {bookings}=useBookings();const [q,setQ]=useState('');
 const customers=useMemo(()=>searchCustomers(deriveCustomers(bookings??[]),q),[bookings,q]);
 if(bookings===null)return <p className={styles.lede}>Loading customers…</p>;
 return <><div className={`${styles.field} ${styles.searchRow}`}><label className={styles.label} htmlFor="cust-q">Search customers or vehicles</label><input id="cust-q" className={styles.input} type="search" placeholder="Name, phone, plate or model" value={q} onChange={e=>setQ(e.target.value)}/></div>
 {customers.length===0?<div className={styles.empty}><h2>No customers found</h2><p>Bookings create customer and vehicle records automatically.</p></div>:
 <div className={styles.grid}>{customers.map(c=><article key={c.id} className={styles.card}><h2 className={styles.cardTitle}>{c.name}</h2><p className={styles.cardMeta}>{c.phone} · {c.bookingCount} bookings · last visit {c.lastVisit}</p>
 {c.vehicles.map(v=><div key={v.plate}><h3>{v.plate}{v.model?` · ${v.model}`:''}</h3><ul>{v.history.map(b=><li key={b.id}>{historyLabel(b)} ({b.reference})</li>)}</ul></div>)}
 </article>)}</div>}<p className={styles.demoNote}>Derived from bookings in demo/API mode. Production tables: migration 003. Vehicle passport sharing remains a proposal.</p></>;}
