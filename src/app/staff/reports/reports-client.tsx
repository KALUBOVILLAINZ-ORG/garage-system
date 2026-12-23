'use client';
import { useEffect,useMemo,useState } from 'react';import { STATUS_LABELS } from '@/lib/bookings';import { formatPrice,todayIso } from '@/lib/format';
import { loadJobCards } from '@/lib/job-card';import { buildReport,type ReportSummary } from '@/lib/reports';import { serviceById } from '@/lib/bookings';
import { useBookings } from '@/lib/use-bookings';import styles from '../../app.module.css';
export function ReportsClient(){const {bookings}=useBookings();const [apiReport,setApiReport]=useState<ReportSummary|null>(null);
 useEffect(()=>{fetch('/api/reports',{cache:'no-store'}).then(async r=>{if(r.ok)setApiReport((await r.json()).report);}).catch(()=>{});},[]);
 const local=useMemo(()=>bookings?buildReport(bookings,loadJobCards(),todayIso()):null,[bookings]);
 const report=apiReport??local; if(!report)return <p className={styles.lede}>Loading reports…</p>;
 const max=Math.max(1,...report.last7Days.map(d=>d.salesLkr));
 return <><div className={styles.actions}><a className={styles.secondary} href="/api/reports?format=csv">Download report CSV</a><a className={styles.secondary} href="/api/reports?format=bookings-csv">Download bookings CSV</a></div><div className={styles.stats} aria-label="Report summary">
 {[['Bookings today',report.bookingsToday],['Sales today',formatPrice(report.dailySalesLkr)],['Collected',formatPrice(report.collectedLkr)],['Pending payments',`${formatPrice(report.pendingPaymentsLkr)} (${report.pendingJobs} jobs)`]].map(([l,v])=><div key={l} className={styles.stat}><p className={styles.statValue}>{v}</p><p className={styles.statLabel}>{l}</p></div>)}
 </div><section className={styles.card}><h2 className={styles.cardTitle}>Last 7 days sales</h2>{report.last7Days.map(d=><div key={d.date}><p className={styles.cardMeta}>{d.date} · {d.bookings} bookings · {formatPrice(d.salesLkr)}</p><div aria-hidden="true" style={{height:10,background:'var(--line)',borderRadius:5}}><div style={{height:10,width:`${Math.round(d.salesLkr/max*100)}%`,background:'var(--brand)',borderRadius:5}}/></div></div>)}</section>
 <div className={styles.grid}><section className={styles.card}><h2 className={styles.cardTitle}>Job status counts</h2><ul>{Object.entries(report.statusCounts).map(([s,n])=><li key={s}>{STATUS_LABELS[s as keyof typeof STATUS_LABELS]??s}: {n}</li>)}</ul></section>
 <section className={styles.card}><h2 className={styles.cardTitle}>Service mix</h2><ul>{report.serviceMix.map(m=><li key={m.serviceId}>{serviceById(m.serviceId)?.name??m.serviceId}: {m.count} · {formatPrice(m.revenueLkr)}</li>)}</ul></section></div>
 <p className={styles.demoNote}>{apiReport?'Server report from booking + ops repositories.':'Local demo report (API unavailable).'} Cancelled jobs excluded from sales.</p></>;}
