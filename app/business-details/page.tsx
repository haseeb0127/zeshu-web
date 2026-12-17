import Link from 'next/link';
import type { Metadata } from 'next';
import { ZESHU_LEGAL_BUSINESS as business } from '../lib/legal-business-details';

export const metadata: Metadata = {
  title: 'Business & GST Details | Zeshu',
  description: 'Registered Zeshu business details, marketplace activities, payment flows, delivery and customer-support policies.',
  alternates: { canonical: '/business-details' },
};

const details = [
  ['Trade name', business.tradeName],
  ['Registered legal name', business.legalName],
  ['Business constitution', business.constitution],
  ['GSTIN', business.gstin],
  ['GST registration type', business.gstRegistrationType],
  ['GST certificate effective from', business.gstEffectiveDate],
  ['Registered business address', business.registeredAddress],
  ['Website', business.website],
];

const responsibilities = [
  {
    title: 'Zeshu marketplace',
    body: 'Zeshu provides an online shopfront, order coordination, customer support and, where supported, a payment and delivery interface. Independent sellers retain their inventory, set eligible product prices and are responsible for lawful product descriptions, stock, quality, correct dispatch and product tax invoices. Zeshu remains responsible for its own legal duties and customer support obligations.',
  },
  {
    title: 'Payments and seller settlements',
    body: 'Zeshu currently uses a Razorpay TEST checkout for testing. Production gateway activation, seller-linked accounts, split settlements and automated seller payouts are not represented as operational until each feature is approved and verified. Once enabled, seller payments will follow the applicable approved gateway agreement, verified sale/refund status, statutory deductions, and separately accepted seller terms. Zeshu does not promise instant settlement or hold deposits as a bank. Proposed settlement targets, not live SLAs: local restaurants, kirana and meat/fish every Wednesday for prior Mon–Sun eligible orders; eligible nationwide fashion/electronics after delivery plus seven days; rider earnings Tuesday and Friday. All depend on approved provider and legal settlement timing, cleared/reconciled funds, bank holidays and disclosed lawful adjustments. No pooling third-party customer funds in an ordinary Zeshu bank account. Customer refunds are not contingent on seller payout. Actual agreed payment-provider charges, seller-attributable adjustments and statutory withholding are itemized; no unapproved automatic deductions.',
  },
  {
    title: 'Seller pricing and marketplace fees',
    body: 'The proposed model is 0% sales commission. Founding Partner pilot: first 10 eligible completed orders per outlet per India calendar month carry no membership charge; the 11th qualifies for one ₹299 membership fee (inclusive of applicable GST) for that month. Eligible delivery, self-pickup, fulfilled pre-orders and genuine Table-QR dine-in orders count together. Cancelled, fully refunded, duplicate, test, fraudulent and ordinary manual walk-in POS entries are excluded initially. Initial 12 months from approved activation, reviewed every 90 days and extendable up to 24 months; material changes require at least 30 days’ written notice and respect existing commitments. No collection or automatic deduction without accepted terms and separate payment authorization. No automated membership billing is currently enabled. Proposed ₹8 Dine delivery and ₹10 grocery handling fees (including applicable GST), zero ordinary table-QR customer handling, and revised delivery tiers are not activated. The actual checkout is authoritative for current buyer charges.',
  },
  {
    title: 'Local and nationwide shipping',
    body: 'Physical local orders are limited to supported areas of Jagtial, Telangana, using available verified sellers and appropriate delivery fulfilment. India-wide physical courier checkout is not currently enabled. Before any expansion, seller pickup locations, courier eligibility, shipment tracking, charges, returns and cold-chain restrictions must be verified.',
  },
  {
    title: 'Cancellations, returns and refunds',
    body: 'Customers can request help through Zeshu Support. Consumer rights apply regardless of whether a product was supplied by a third-party seller. Seller-fault issues such as wrong, damaged or defective goods must be corrected under applicable law and agreed seller terms. Courier claims and customer-choice returns are assessed by fault, published eligibility and law. An approved monetary refund is returned to the original payment method where supported; Zeshu Cash is not substituted without the customer choosing it.',
  },
  {
    title: 'GST and statutory roles',
    body: 'Zeshu has an issued Regular GST REG-06 certificate. Zeshu’s GSTIN identifies its registered proprietor and does not make Zeshu the seller or tax-invoice issuer for every third-party product. Sellers must provide their own statutory details and invoices where required. Additional marketplace e-commerce operator TCS registration, withholding, invoice treatment and delivery-service taxes are reviewed separately; a Regular GST certificate alone does not prove those registrations or approvals.',
  },
];

export default function BusinessDetailsPage() {
  return (
    <main className="min-h-screen bg-[#f8fbf8] px-4 py-10 text-slate-900 md:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-black text-[#075E45]">← Back to Zeshu</Link>
        <header className="mt-8 rounded-3xl bg-[#083b27] p-7 text-white md:p-10">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#a6dfba]">Zeshu · Official business information</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight md:text-5xl">Business, GST &amp; marketplace information</h1>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-[#d9f3e3]">Clear legal identity and how products, payments, sellers, deliveries and customer protections are handled.</p>
        </header>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-lg font-black">Registered business details</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl bg-[#f4f8f5] p-3">
                <dt className="text-xs font-bold text-slate-500">{label}</dt>
                <dd className="mt-1 break-words text-sm font-bold text-[#103e2e]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-5 text-slate-600">These details are transcribed from Zeshu's issued GST REG-06 certificate. For live GST taxpayer status, use the Government of India's GST portal Search Taxpayer feature. The GST registration certificate must also be displayed at the registered premises as required by law; private KYC files are not published here.</p>
          <a href="https://www.gst.gov.in/" target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs font-black text-[#075E45] underline">Official GST portal</a>
        </section>

        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-lg font-black">Products, pricing &amp; service availability</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Zeshu's shopping catalogue includes eligible seller-listed groceries, snacks, dairy, drinks, household essentials and other categories where valid stock and delivery serviceability are shown. Chicken, mutton and fish categories are being onboarded with appropriate food-safety and cold-chain checks. Fashion, electronics and other seller-marketplace categories may be discoverable before shipment is available; availability and price must be checked on the actual product and checkout screens.</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">Product prices are set by the relevant selling shop and must comply with MRP, statutory tax and labelling requirements. Any enabled local delivery charge, shipping quote, applicable platform fee and Zeshu Cash redemption must be shown separately before payment. Zeshu does not promise that all services on its roadmap are currently bookable or payable.</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">National parcel checkout, courier-on-demand, real telecom/utility payment execution, pharmacy fulfilment and certain mobility/travel services remain disabled or limited to discovery until specifically enabled after compliance and operational verification.</p>
        </section>

        <section className="mt-5 grid gap-4 md:grid-cols-2" aria-label="How Zeshu operates">
          {responsibilities.map(item => (
            <article key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-black text-[#075E45]">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{item.body}</p>
            </article>
          ))}
        </section>

        <section className="mt-5 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-lg font-black">Customer care, grievance and privacy</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">For order, delivery, payment or refund assistance, use the Help Center. For grievances and privacy requests, contact the dedicated addresses below. Never send passwords, OTPs, UPI PINs or full card details.</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-[#075E45]">
            <Link href="/help" className="underline">Help Center</Link>
            <a href={'mailto:' + business.supportEmail} className="underline">{business.supportEmail}</a>
            <a href={'mailto:' + business.grievanceEmail} className="underline">{business.grievanceEmail}</a>
            <a href={'mailto:' + business.privacyEmail} className="underline">{business.privacyEmail}</a>
            <Link href="/policies" className="underline">Terms, Privacy, Refunds &amp; Delivery</Link>
          </div>
          <p className="mt-3 text-xs text-slate-600">Customer Service / Help Center: {business.supportPhone}</p>
        </section>
        <p className="mt-5 text-xs text-slate-500">Last reviewed: 23 November 2026. Service features and payment availability are confirmed at checkout, not by a future business roadmap.</p>
      </div>
    </main>
  );
}
