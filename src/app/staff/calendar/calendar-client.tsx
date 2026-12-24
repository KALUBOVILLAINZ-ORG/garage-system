'use client';
import Link from 'next/link';import { useEffect, useMemo, useState } from 'react';
import { STATUS_LABELS } from '@/lib/bookings';import { formatDate, todayIso } from '@/lib/format';
import { baySchedule, weekDates } from '@/lib/schedule';import { useBookings } from '@/lib/use-bookings';
import styles from '../../app.module.css';
export function CalendarClient(){const {bookings}=useBookings();const [date,setDate]=useState('');useEffect(()=>{
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(todayIso());},[]);
 const rows=useMemo(()=>baySchedule(bookings??[],date),[bookings,date]);
 if(bookings===null)return <p className={styles.lede}>Loading schedule…</p>;
 return(<>
  <div className={styles.chips} role="group" aria-label="Choose day">
   {(date?weekDates(date):[]).map(d=><button key={d} type="button" aria-pressed={date===d}
    className={`${styles.chip} ${date===d?styles.chipActive:''}`} onClick={()=>setDate(d)}>{formatDate(d)}</button>)}
  </div>
  <div className={styles.field}><label className={styles.label} htmlFor="schedule-date">Or pick a date</label>
   <input id="schedule-date" className={styles.input} type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
  <div className={styles.grid}>{rows.map(row=>(
   <article key={row.timeSlot} className={styles.card} aria-label={`${row.timeSlot}, ${row.load} of ${row.capacity} bays booked${row.full?', full':''}`}>
    <h2 className={styles.cardTitle}>{row.timeSlot}{row.full?' · Full':''}</h2>
    <p className={styles.cardMeta}>{row.load}/{row.capacity} bays booked</p>
    <ul>{row.cells.map(cell=><li key={cell.bay}>Bay {cell.bay}: {cell.booking
      ?<><Link href={`/staff/${encodeURIComponent(cell.booking.id)}`}>{cell.booking.vehiclePlate}</Link> · {cell.booking.customerName} · {STATUS_LABELS[cell.booking.status]}</>
      :'Free'}</li>)}</ul>
   </article>))}</div>
 </>);}
