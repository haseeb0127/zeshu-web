import {dineUser,dineService,response} from '@/app/lib/dine-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){
 const user=await dineUser(request);if(!user?.phone||!user.phone_confirmed_at)return response({error:'Verified partner login required.'},401);
 const db=await dineService();if(!db)return response({error:'Inventory unavailable.'},503);
 const {data:stores,error}=await db.from('vendors').select('id,business_name,admin_suspended').eq('owner_id',user.id).limit(2);
 if(error)return response({error:'Could not verify store.'},503);
 if(stores?.length!==1||stores[0].admin_suspended)return response({error:'One approved store is required.'},403);
 const {data:products,error:failure}=await db.from('products').select('id,name,price,quantity,unit,in_stock').eq('vendor_id',stores[0].id).order('name').limit(2000);
 if(failure)return response({error:'Could not load your stock.'},503);
 return response({store:stores[0].business_name,products:products||[],previewOnly:true});
}
