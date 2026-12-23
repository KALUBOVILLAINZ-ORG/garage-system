'use client';
import { useEffect, useState } from 'react';import styles from '../../app.module.css';
type Entry={id:string;actor:string;actorRole:string;action:string;entity:string;entityId:string;createdAt:string};
export function AuditClient(){const [entries,setEntries]=useState<Entry[]|null>(null);const [error,setError]=useState('');
 useEffect(()=>{fetch('/api/audit?limit=100',{cache:'no-store'}).then(async r=>{
  if(!r.ok)throw new Error(r.status===403?'Your role cannot view the audit log.':'Could not load audit log.');
  const d=await r.json() as {audit:Entry[]};setEntries(d.audit);}).catch(e=>setError(e instanceof Error?e.message:'Could not load.'));},[]);
 if(error)return <p className={styles.error} role="alert">{error}</p>;
 if(entries===null)return <p className={styles.lede}>Loading audit log…</p>;
 if(entries.length===0)return <div className={styles.empty}><h2>No audit entries yet</h2><p>Staff actions will appear here.</p></div>;
 return <div className={styles.grid}>{entries.map(e=><article key={e.id} className={styles.card}>
  <h2 className={styles.cardTitle}>{e.action}</h2>
  <p className={styles.cardMeta}>{e.actor}{e.actorRole?` (${e.actorRole})`:''} · {new Date(e.createdAt).toLocaleString('en-LK')}</p>
  <p>{e.entity}: {e.entityId}</p></article>)}</div>;}
