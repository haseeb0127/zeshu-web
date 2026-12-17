'use client';

import {useEffect, useState} from 'react';
import {adminSupabase} from '@/app/lib/browser-supabase';

type Lead = {
  id: string;
  business_name: string;
  contact_person: string;
  contact_phone: string;
  city: string;
  partner_type: string;
  status: string;
  proposal: string;
  created_at: string;
};

export default function PartnerApplicationQueue() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const {data} = await adminSupabase().auth.getSession();
        if (!data.session) throw new Error('Internal admin sign-in required.');
        const res = await fetch('/api/admin/partner-applications', {
          headers: {Authorization: 'Bearer ' + data.session.access_token},
          cache: 'no-store',
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Queue unavailable.');
        if (active) {
          setRows(Array.isArray(body.applications) ? body.applications : []);
          setLoaded(true);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Queue unavailable.');
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-5 text-slate-900">
      <a className="font-bold text-emerald-800" href="/admin">← Master Admin</a>
      <h1 className="text-3xl font-black">Partner intake queue</h1>
      {error && <p role="alert">{error} <a className="underline" href="/admin/login">Admin login</a></p>}
      {!error && !loaded && <p>Checking internal permissions…</p>}
      {loaded && !error && (
        <section className="space-y-4">
          <p>Preliminary verified-phone applications only. No automatic approval, billing or payout.</p>
          {rows.map(row => (
            <article key={row.id} className="rounded-2xl border bg-white p-4">
              <h2 className="font-black">{row.business_name}</h2>
              <p>{row.city} · {row.partner_type} · {row.status}</p>
              <p className="text-sm">{row.contact_person} · {row.contact_phone}</p>
              <p className="text-sm">{row.proposal}</p>
            </article>
          ))}
          {rows.length === 0 && <p>No portal applications yet.</p>}
        </section>
      )}
    </main>
  );
}
