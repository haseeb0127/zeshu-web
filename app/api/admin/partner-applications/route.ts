import {requireMarketingAdmin} from '@/app/lib/marketing-server';
import {response} from '@/app/lib/dine-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){
 const {context,response:denied}=await requireMarketingAdmin(request);if(!context)return denied!;
 const {data,error}=await context.service.from('partner_leads').select('id,business_name,contact_person,contact_phone,city,partner_type,status,proposal,created_at').eq('source','PARTNER_PORTAL').order('created_at',{ascending:false}).limit(200);
 if(error)return response({error:'Application queue unavailable.'},503);
 return response({applications:data||[],activationEnabled:false});
}
