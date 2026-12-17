import {dineUser,dineService,response,safeString} from '@/app/lib/dine-server';
import {rateLimitResponse} from '@/app/lib/provider-security';
import {PARTNER_VERTICALS,FOUNDING_PLAN} from '@/app/lib/founding-partner';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(request:Request){
 const user=await dineUser(request);
 if(!user?.phone||!user.phone_confirmed_at)return response({error:'Verified mobile sign-in required.'},401);
 const limited=rateLimitResponse(user.id,'partner-application');if(limited)return limited;
 if(Number(request.headers.get('content-length')||0)>8000)return response({error:'Application too large.'},413);
 const raw=await request.json().catch(()=>null);
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return response({error:'Invalid application.'},400);
 const x=raw as Record<string,unknown>;
 const vertical=PARTNER_VERTICALS.find(v=>v.id===x.vertical);
 const business=safeString(x.business,160),name=safeString(x.name,120),city=safeString(x.city,120),hours=safeString(x.hours,120);
 const phone=user.phone.match(/^\+?91([6-9]\d{9})$/)?.[1];
 if(!vertical||business.length<2||name.length<2||city.length<2||!phone||x.consent!==true)return response({error:'Complete business details and confirm contact consent.'},400);
 const db=await dineService();if(!db)return response({error:'Applications temporarily unavailable.'},503);
 const {data,error}=await db.from('partner_leads').insert({partner_type:vertical.lead,business_name:business,contact_person:name,contact_phone:'+91'+phone,city,status:'NEW',source:'PARTNER_PORTAL',consented_at:new Date().toISOString(),proposal:'Vertical: '+vertical.id+'; hours: '+(hours||'Not supplied')+'; pilot version viewed: '+FOUNDING_PLAN.version+'; preliminary intake only. No seller agreement, payment mandate, licence verification or activation.'}).select('id,status,created_at').single();
 if(error)return response({error:'Application could not be saved. Please retry or contact support.'},503);
 return response({application:data,note:'Request received; private KYC and manual approval remain required.'},201);
}
