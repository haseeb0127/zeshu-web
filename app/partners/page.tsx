import Link from 'next/link';
import PartnerLeadForm from '../components/PartnerLeadForm';

const opportunities = [
  { title: 'Sponsored products', body: 'Clearly labelled Sponsored placements in relevant shopping results or digital discovery. Nationwide digital campaigns can run independently from Jagtial-only physical fulfilment. Organic results remain distinguishable from paid placements.' },
  { title: 'Brand-funded cashback', body: 'Brands can fund customer rewards on eligible products so shoppers receive a visible benefit while Zeshu earns campaign revenue.' },
  { title: 'Featured collections', body: 'Time-bound festival, launch, bundle and category campaigns with clear commercial labelling where applicable.' },
  { title: 'Sampling & bundles', body: 'Brands can sponsor samples or bundles tied to genuine customer orders without forcing unrelated products into the cart.' },
  { title: 'Local supplier onboarding', body: 'Jagtial grocery, fresh-food, electronics, clothing and other eligible suppliers can be reviewed for fulfilment partnerships.' },
  { title: 'Licensed pharmacy partners', body: 'Only appropriately licensed pharmacies will be considered for medicine fulfilment. Prescription workflows remain disabled until compliance and provider operations are verified.' },
  { title: 'Recharge & bill providers', body: 'BBPS/Bharat Connect, recharge and utility providers can propose compliant API or agent-institution integrations with settlement, commission and dispute-support terms.' },
  { title: 'Mobility networks', body: 'Licensed ride aggregators, fleet operators and interoperable mobility networks can propose bike, auto, cab, rental or outstation integrations. No customer booking activates until licensing, serviceability, safety and support are verified.' },
  { title: 'Courier & logistics', body: 'Bike courier, parcel, hyperlocal logistics and cargo providers can propose API or marketplace integrations with live serviceability, tracking, proof-of-delivery, pricing and support terms.' },
  { title: 'Travel distribution', body: 'Flight, hotel, bus and authorised rail partners can propose API, white-label or affiliate distribution for India-wide travel discovery and booking.' },
];

export default function PartnersPage() {
  return (
    <main className="min-h-screen bg-[#f8fbf8] px-4 py-10 text-slate-900 md:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-black text-[#075E45]">← Back to Zeshu</Link>
        <header className="mt-8 rounded-3xl bg-[#083b27] p-7 text-white md:p-10">
          <p className="text-xs font-black uppercase tracking-[.18em] text-[#a6dfba]">Zeshu for brands & suppliers</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight md:text-5xl">Grow with Zeshu</h1>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-[#d9f3e3]">Commercial placements should create value for customers, not clutter. Zeshu is building transparent local promotion, cashback and supplier partnerships for eligible businesses.</p>
        </header>

        <section className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((item) => (
            <article key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-black">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-3xl border border-emerald-200 bg-[#ebf8ef] p-6">
          <h2 className="text-xl font-black">Licensed pharmacy partners — Jagtial pilot</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">Zeshu is reviewing a proposed 0% commission, ₹299/month pharmacy membership. No medicine orders, prescriptions, payments or pharmacy subscription purchases are enabled. Licensed local shops can register interest for private Form 20/21 and pharmacist review.</p>
          <Link href="/pharmacy" className="mt-3 inline-flex rounded-xl bg-[#075e45] px-4 py-3 text-sm font-bold text-white">Explore Zeshu Pharmacy</Link>
        </section>

        <section id="seller-pricing" className="mt-6 rounded-3xl border border-emerald-200 bg-white p-6 md:p-8">
          <p className="text-xs font-black uppercase tracking-[.16em] text-[#075E45]">Jagtial seller onboarding · proposal</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">A simple, proposed 0% sales-commission plan</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Founding Partner pilot: first 10 eligible completed orders per outlet per India calendar month carry no membership charge; the 11th qualifies for one ₹299 membership fee (inclusive of applicable GST) for that month. Eligible delivery, self-pickup, fulfilled pre-orders and genuine Table-QR dine-in orders count together. Cancelled, fully refunded, duplicate, test, fraudulent and ordinary manual walk-in POS entries are excluded initially. Initial 12 months from approved activation, reviewed every 90 days and extendable up to 24 months; material changes require at least 30 days’ written notice and respect existing commitments. No collection or automatic deduction without accepted terms and separate payment authorization. This plan is not yet collecting fees. The proposed sales commission is 0%.</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">Each seller keeps its inventory, sets lawful product prices, issues the required product invoice, and confirms dispatch. Where Zeshu provides an approved payment collection and split-settlement flow, seller payouts will show actual agreed payment-provider costs, applicable statutory deductions, valid refunds or chargebacks and seller-funded delivery promotions. Seller-fault returns are handled fairly; a seller is not automatically charged for every customer-choice or courier-fault return.</p>
          <p className="mt-3 text-sm font-semibold text-amber-800">Proposed settlement targets, not live SLAs: local restaurants, kirana and meat/fish every Wednesday for prior Mon–Sun eligible orders; eligible nationwide fashion/electronics after delivery plus seven days; rider earnings Tuesday and Friday. All depend on approved provider and legal settlement timing, cleared/reconciled funds, bank holidays and disclosed lawful adjustments. No pooling third-party customer funds in an ordinary Zeshu bank account. Customer refunds are not contingent on seller payout. Actual agreed payment-provider charges, seller-attributable adjustments and statutory withholding are itemized; no unapproved automatic deductions. Nationwide courier checkout and automated seller payouts are not live.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/partner" className="rounded-xl bg-[#075E45] px-4 py-2.5 text-xs font-black text-white">Partner login &amp; application</Link><Link href="/business-details" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-black text-[#075E45]">Business &amp; GST details</Link>
            <Link href="/policies#seller-payouts-taxes" className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-black text-slate-800">Seller payout and fee policy</Link>
          </div>
        </section>

        <section id="fashion-sellers" className="mt-6 rounded-3xl border border-fuchsia-100 bg-white p-6 md:p-8">
          <p className="text-xs font-black uppercase tracking-[.16em] text-[#075E45]">Zeshu Fashion sellers</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight">Sell on Zeshu — keep your inventory with you</h2>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
            Zeshu is onboarding clothing manufacturers, boutiques, wholesalers and D2C brands without buying their stock. Priority categories include sarees, kurtis, women’s western wear, men’s shirts and T-shirts, jeans, kidswear, footwear and accessories.
          </p>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-emerald-50 p-5">
              <h3 className="font-black text-slate-900">What to include in your proposal</h3>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {[
                  'Catalogue/API feed or structured product file',
                  'Seller price, proposed zero-commission membership terms and fulfilment economics',
                  'Drop-shipping or direct-fulfilment capability',
                  'Return, exchange and refund responsibility',
                  'Shipping responsibility, serviceability and tracking',
                  'Settlement, tax and invoicing requirements',
                  'Permission for Zeshu to promote eligible products nationally without purchasing inventory',
                ].map((item) => <li key={item} className="flex gap-2"><span aria-hidden="true">✓</span><span>{item}</span></li>)}
              </ul>
            </div>
            <div className="rounded-2xl bg-slate-50 p-5">
              <h3 className="font-black text-slate-900">Seller growth options</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Sponsored Products','Featured Store','Featured Brand','Fashion Deals','New Launch','Telangana Spotlight','Free-Delivery Campaigns'].map((label) => (
                  <span key={label} className="rounded-full bg-white px-3 py-2 text-xs font-black text-slate-700 ring-1 ring-slate-200">{label}</span>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                Paid placements will be clearly labelled to customers. Zeshu will publish seller fees only after real network, payment, shipping, return and tax costs are known.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-emerald-100 bg-white p-6 md:p-8">
          <h2 className="text-xl font-black">What Zeshu will not do</h2>
          <div className="mt-3 grid gap-3 text-sm leading-6 text-slate-600 md:grid-cols-2">
            <p>Paid placements must not be disguised as neutral recommendations.</p>
            <p>Customer personal data is not offered for sale to advertisers.</p>
            <p>Campaigns must not override product availability, safety or statutory information.</p>
            <p>Cashback claims must match the actual eligible benefit and campaign terms.</p>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-blue-100 bg-blue-50 p-6 md:p-8">
          <h2 className="text-xl font-black">Individual rider or driver?</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Delivery riders, bike couriers, auto drivers, cab drivers and goods drivers should use the privacy-safe Drive & Deliver form. Do not put Aadhaar, PAN, driving-licence numbers, RC numbers, bank details or OTPs in a public enquiry.</p>
          <Link href="/earn" className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-3 text-sm font-black text-white">Open Drive & Deliver</Link>
        </section>

        <section id="partner-apply" className="mt-6 scroll-mt-16 rounded-3xl bg-emerald-50 p-6 md:p-8">
          <h2 className="text-xl font-black">Become a Zeshu partner</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Jagtial electricians, plumbers, AC/RO technicians, salons, beauticians, makeup and mehndi professionals can choose <strong>Home-service professional / salon</strong> below. Applications are free during the pilot; there is no approved booking, verified badge, monthly pass or prepaid wallet on submission. Do not share Aadhaar, OTPs, school details or complete identity scans in this public form.</p>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Apply directly below. Local physical-fulfilment partners should include their Jagtial capability. Recharge/bill, mobility, logistics and travel providers should include API/white-label, commission, settlement, serviceability, tracking and support terms. Sponsors should include campaign budget and the products/services they want to promote. Pharmacy or medicine-distribution applicants must include valid licence details.</p>
          <PartnerLeadForm />
        </section>
      </div>
    </main>
  );
}
