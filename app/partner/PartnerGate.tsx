'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {partnerSupabase} from '@/app/lib/browser-supabase';
export default function PartnerGate({children}:{children:ReactNode}){
 const path=usePathname()||'';const workspace=path.startsWith('/partner/store/')?'/partner/store':path;const gated=['/partner/dine','/partner/store','/partner/move','/partner/promoter'].includes(workspace);
 const [allowed,setAllowed]=useState(''),[error,setError]=useState('');
 useEffect(()=>{if(!gated)return;let active=true;setAllowed('');setError('');
 (async()=>{try{const {data}=await partnerSupabase().auth.getSession();if(!data.session)throw Error('Please sign in to Zeshu Partner.');
 const r=await fetch('/api/partner/workspaces',{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store'});const b=await r.json();if(!r.ok||!b.workspaces?.some((w:{path:string})=>w.path===workspace))throw Error('An approved workspace is required.');if(active)setAllowed(path);
 }catch(e){if(active)setError(e instanceof Error?e.message:'Workspace unavailable.');}})();return()=>{active=false};},[path,gated,workspace]);
 if(gated&&allowed!==path)return <main className="mx-auto max-w-lg p-6 text-slate-900"><h1 className="text-xl font-black">Partner access</h1><p className="my-4">{error||'Checking your approved workspace…'}</p><a className="font-bold text-emerald-800 underline" href="/partner">Back to partner login</a></main>;
 return <>{gated&&<nav className="bg-emerald-950 px-4 py-3 text-white"><a className="font-bold" href="/partner">← Zeshu Partner workspaces</a></nav>}{children}</>;
}
