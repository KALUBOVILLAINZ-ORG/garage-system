'use client';
import Link from 'next/link';import { useEffect,useState,type ReactNode } from 'react';
import { hasModule,loadPackage,PACKAGES,type ModuleKey } from '@/lib/modules';import styles from '../app/app.module.css';
export function ModuleGate({module,children}:{module:ModuleKey;children:ReactNode}){
 const [pkg,setPkg]=useState<'web'|'pos'|'pro'>('pro');
 useEffect(()=>{const read=()=>setPkg(loadPackage());read();window.addEventListener('garage-package-changed',read);return()=>window.removeEventListener('garage-package-changed',read);},[]);
 if(hasModule(pkg,module))return <>{children}</>;
 return <div className={styles.empty}><h2>Not in the {PACKAGES[pkg].label} package</h2><p>This module is gated in the entitlement preview. Packages are proposals, not locked pricing.</p><div className={styles.actions} style={{justifyContent:'center'}}><Link className={styles.primary} href="/staff/setup">Open setup preview</Link></div></div>;
}
