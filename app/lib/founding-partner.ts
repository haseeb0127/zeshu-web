// Pure pilot calculations, not an active billing or settlement engine.
export const FOUNDING_PLAN={version:'founding-2026-12-v1',freeOrders:10,monthlyFeePaise:29900,commissionBps:0,pilotMonths:12,maxMonths:24,noticeDays:30,reviewDays:90,appealDays:7,billingEnabled:false} as const;
export const PARTNER_VERTICALS=[
{id:'DINE',label:'Restaurants & cafés',lead:'OTHER',requirements:['FSSAI registration/licence','PAN and bank proof','GSTIN where applicable','Dine-in menu and starter catalogue','Kitchen alert and QR test'],schedule:'Wednesday — prior Mon–Sun fulfilled orders'},
{id:'STORE',label:'Kirana, fashion & electronics',lead:'LOCAL_VENDOR',requirements:['PAN and bank proof','Applicable shop/trade licence','GST registration/enrolment where applicable; verify interstate eligibility','MRP, stock and packing dimensions','Starter catalogue and shipping readiness'],schedule:'Local: Wednesday; approved nationwide: delivery + 7 days'},
{id:'MEAT',label:'Meat & fish',lead:'LOCAL_VENDOR',requirements:['FSSAI registration/licence','Applicable municipal/shop permit','PAN and bank proof','Hygiene and cold-storage verification','Fresh batches, weights and sealed packing'],schedule:'Wednesday — prior Mon–Sun fulfilled orders'},
{id:'PHARMACY',label:'Licensed pharmacy (restricted)',lead:'LICENSED_PHARMACY',requirements:['Applicable retail drug licences (Form 20/21 as relevant)','Registered pharmacist','PAN, GST as applicable and bank proof','Private licence and compliance review'],schedule:'Held pending written approval'},
{id:'MOVE',label:'Riders & drivers',lead:'MOBILITY',requirements:['Permitted identity and PAN proof','DL, RC, insurance and applicable permits','Bank verification and consent','Background check and safety briefing'],schedule:'Tuesday and Friday — reconciled earnings'},
{id:'SERVICES',label:'Home services, weddings & interiors',lead:'HOME_SERVICE_PRO',requirements:['Permitted identity and PAN proof','Bank and address proof','Trade/skill proof or references','Service area and transparent visit/quote rates'],schedule:'Agreed after verified service fulfilment'},
{id:'PAY_TRAVEL',label:'Pay, travel & other providers',lead:'OTHER',requirements:['Provider authorization and commercial contract','Entity KYC and bank verification','Refund and settlement agreement'],schedule:'Provider contract only'},
] as const;
export const ELIGIBLE_CHANNELS=['DELIVERY','TABLE_QR','SELF_PICKUP','PRE_ORDER','SHIPPED'] as const;
export type MembershipEvent={id:string;outletId:string;completedAt:string;channel:string;status:string;test:boolean;fraud:boolean};
export function indiaMonth(date:Date){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit'}).formatToParts(date);return p.find(x=>x.type==='year')?.value+'-'+p.find(x=>x.type==='month')?.value;}
export function previewMembership(events:MembershipEvent[],outletId:string,month:string){
 const eligible=new Set<string>(),excluded=new Set<string>();
 for(const e of events){if(e.outletId!==outletId||!e.id)continue;const d=new Date(e.completedAt);if(!Number.isFinite(d.getTime())||indiaMonth(d)!==month)continue;
 if(e.test||e.fraud||e.status!=='COMPLETED'||!(ELIGIBLE_CHANNELS as readonly string[]).includes(e.channel)){excluded.add(e.id);continue;}eligible.add(e.id);}
 for(const id of excluded)eligible.delete(id);
 return {eligibleOrders:eligible.size,remainingFree:Math.max(0,FOUNDING_PLAN.freeOrders-eligible.size),proposedFeePaise:eligible.size>FOUNDING_PLAN.freeOrders?FOUNDING_PLAN.monthlyFeePaise:0,billingEnabled:false};
}

// Date estimates only. Never transfer or withhold funds using this preview.
export type PayoutLane='LOCAL_SELLER'|'NATIONWIDE_SHIPPER'|'RIDER';
export function proposedPayoutDate(lane:PayoutLane,fulfilledAt:Date):string{
 if(!Number.isFinite(fulfilledAt.getTime()))throw Error('Invalid fulfilment date');
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(fulfilledAt);
 const val=(key:string)=>Number(parts.find(p=>p.type===key)?.value);
 const local=new Date(Date.UTC(val('year'),val('month')-1,val('day')));const day=local.getUTCDay();
 // Monday-Sunday local orders, Wednesday of following week; Sunday +3.
 const delta=lane==='LOCAL_SELLER'?((7-((day+6)%7))+2):lane==='NATIONWIDE_SHIPPER'?7:Array.from({length:7},(_,i)=>i+1).find(i=>[2,5].includes((day+i)%7))!;
 local.setUTCDate(local.getUTCDate()+delta);return local.toISOString().slice(0,10);
}
export function previewSettlementPaise(input:{reconciledGross:number;authorizedGatewayCosts:number;validRefunds:number;statutoryDeductions:number;authorizedOtherCosts:number}){
 if(Object.values(input).some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Amounts must be nonnegative integer paise');
 const deductions=input.authorizedGatewayCosts+input.validRefunds+input.statutoryDeductions+input.authorizedOtherCosts;
 if(!Number.isSafeInteger(deductions))throw Error('Invalid total');
 const balance=input.reconciledGross-deductions;
 return {grossPaise:input.reconciledGross,deductionsPaise:deductions,proposedPayoutPaise:Math.max(balance,0),unresolvedAdjustmentPaise:Math.max(-balance,0),releaseEnabled:false};
}
