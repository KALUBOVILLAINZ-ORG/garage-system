'use client';
import { useEffect,useState } from 'react';import type { OutboxMessage } from '@/lib/notifications';import styles from '../../app.module.css';
export function OutboxClient(){const [messages,setMessages]=useState<OutboxMessage[]|null>(null);const [provider,setProvider]=useState(false);
 useEffect(()=>{fetch('/api/notifications',{cache:'no-store'}).then(async r=>{if(r.ok){const d=await r.json();setMessages(d.outbox);setProvider(d.providerConfigured);}else setMessages([]);}).catch(()=>setMessages([]));},[]);
 if(messages===null)return <p className={styles.lede}>Loading outbox…</p>;
 return <><p className={styles.demoNote}>{provider?'A messaging provider is configured, but the sending worker is not built yet — messages stay queued.':'No WhatsApp/SMS/email provider configured. Messages are queued only; nothing is sent or faked.'}</p>
 {messages.length===0?<div className={styles.empty}><h2>Outbox empty</h2><p>Booking confirmations and status changes will queue here.</p></div>:
 <div className={styles.grid}>{messages.map(m=><article key={m.id} className={styles.card}><h2 className={styles.cardTitle}>{m.reference} · {m.template}</h2><p className={styles.cardMeta}>{m.channel} to {m.to} · {m.status} · {new Date(m.createdAt).toLocaleString('en-LK')}</p><p className={styles.cardText}>{m.body}</p></article>)}</div>}</>;}
