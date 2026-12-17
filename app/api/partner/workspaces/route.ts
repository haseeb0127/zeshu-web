import {dineUser,dineService,response} from '@/app/lib/dine-server';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(request:Request){
 const user=await dineUser(request); if(!user?.phone||!user.phone_confirmed_at)return response({error:'Verified mobile sign-in required.'},401);
 const db=await dineService(); if(!db)return response({error:'Partner workspace unavailable.'},503);
 const phone=user.phone.replace(/\D/g,'').slice(-10);
 if(!/^\d{10}$/.test(phone))return response({error:'Verified Indian mobile required.'},403);
 const [staff,stores,riders,promoters]=await Promise.all([
  db.from('dine_restaurant_staff').select('restaurant_id,role').eq('user_id',user.id).eq('active',true).limit(30),
  db.from('vendors').select('id,business_name,admin_suspended').eq('owner_id',user.id).limit(30),
  db.from('riders').select('id,admin_suspended').eq('user_id',user.id).limit(5),
  db.from('field_promoters').select('id,status').in('phone',[phone,'91'+phone,'+91'+phone]).eq('status','APPROVED').limit(2),
 ]);
 if([staff,stores,riders,promoters].some(x=>x.error))return response({error:'Could not verify partner membership. Try again.'},503);
 const ids=(staff.data||[]).map(x=>x.restaurant_id);
 const dine=ids.length?await db.from('dine_restaurants').select('id,name').in('id',ids):{data:[],error:null};
 if(dine.error)return response({error:'Could not verify restaurant membership.'},503);
 return response({workspaces:[
  ...(dine.data?.length?[{kind:'dine',label:'Dine Lite POS',path:'/partner/dine',outlets:dine.data.map(x=>({id:x.id,name:x.name}))}]:[]),
  ...(stores.data?.length===1&&!stores.data[0].admin_suspended?[{kind:'store',label:'Store / Meat & Fish',path:'/partner/store',outlets:[{id:stores.data[0].id,name:stores.data[0].business_name}]}]:[]),
  ...(riders.data?.length===1&&!riders.data[0].admin_suspended?[{kind:'move',label:'Rider duty & earnings',path:'/partner/move',outlets:[]}]:[]),
  ...(promoters.data?.length===1?[{kind:'promoter',label:'Field promoter',path:'/partner/promoter',outlets:[]}]:[]),
 ],multipleStoresNeedReview:(stores.data?.length||0)>1,billingEnabled:false});
}
