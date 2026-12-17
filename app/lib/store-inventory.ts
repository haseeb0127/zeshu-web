// Central starter templates are generic identities, not product listings or stock.
// Packaged entries require exact GTIN, verified variant, and licensed media.
export type MasterItem={id:string;name:string;category:string;unit:string;barcode?:string;brand?:string;imageUrl?:string;mediaSource?:string;mediaLicense?:string};
export const MASTER_CATALOG:readonly MasterItem[]=[
 ...['Sona Masoori Rice','Toor Dal','Moong Dal','Urad Dal','Chana Dal','Wheat Flour','Sugar','Salt','Groundnuts','Rava'].map((name,i)=>({id:'staple-'+(i+1),name,category:'Staples & Cooking',unit:'kg'})),
 ...['Tomato','Onion','Potato','Carrot','Green Chilli','Brinjal','Cabbage','Cauliflower','Cucumber','Okra'].map((name,i)=>({id:'veg-'+(i+1),name,category:'Vegetables',unit:'kg'})),
 {id:'fresh-chicken-curry',name:'Chicken Curry Cut',category:'Chicken',unit:'kg'},
 {id:'fresh-mutton-curry',name:'Mutton Curry Cut',category:'Mutton',unit:'kg'},
 {id:'fresh-rohu',name:'Rohu Fish',category:'Fish & Seafood',unit:'kg'},
];
export function normalizeName(s:string){return s.trim().toLowerCase().replace(/\s+/g,' ');}
export function validGtin(s:string){
 if(!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(s))return false;
 let sum=0;for(let i=s.length-2,j=0;i>=0;i--,j++)sum+=Number(s[i])*(j%2===0?3:1);
 return (10-sum%10)%10===Number(s[s.length-1]);
}
export function gtinKey(s:string){return validGtin(s)?s.padStart(14,'0'):'';}
export function findMaster(barcode:string,name:string,master:readonly MasterItem[]=MASTER_CATALOG){
 if(barcode){const key=gtinKey(barcode);return key?master.find(x=>x.barcode&&gtinKey(x.barcode)===key):undefined;}
 // Never match an unverified packaged SKU by approximate name.
 return master.find(x=>!x.barcode&&normalizeName(x.name)===normalizeName(name));
}
export function parseCsv(raw:string):string[][]{
 if(raw.length>2_000_000)throw Error('CSV exceeds 2 MB.');
 const s=raw.replace(/^\uFEFF/,'');const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 const push=()=>{row.push(field.trim());field='';closed=false;};
 const finish=()=>{push();if(row.some(Boolean))rows.push(row);row=[];if(rows.length>2001)throw Error('Maximum 2,000 data rows per CSV.');};
 for(let i=0;i<s.length;i++){const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c===','){push();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;finish();continue;}
  if(closed){if(c===' '||c==='\t')continue;throw Error('Malformed quoted CSV field.');}
  if(c==='"'){if(field.trim())throw Error('Malformed CSV quote.');field='';quoted=true;}else field+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote.');if(field||row.length||closed)finish();return rows;
}
const alias:Record<string,string>={itemname:'name',productname:'name',name:'name',item:'name',barcode:'barcode',ean:'barcode',gtin:'barcode',upc:'barcode',mrp:'mrp',maximumretailprice:'mrp',sellingprice:'price',saleprice:'price',price:'price',gst:'gst',gstpercent:'gst',gstrate:'gst',taxrate:'gst',stock:'stock',stockqty:'stock',stockquantity:'stock',closingstock:'stock',quantity:'stock',qty:'stock',unit:'unit',uom:'unit',hsn:'hsn',hsncode:'hsn'};
const canonical=(s:string)=>alias[s.toLowerCase().replace(/%/g,'percent').replace(/[^a-z0-9]/g,'')]||'';
const decimal=(s:string)=>/^\d+(?:\.\d{1,3})?$/.test(s)?Number(s):null;
export type ImportRow={line:number;name:string;barcode:string;price:number|null;mrp:number|null;stock:number|null;gst:number|null;unit:string;hsn:string;master:MasterItem|null;issues:string[];duplicate:boolean};
export function previewImport(raw:string,master:readonly MasterItem[]=MASTER_CATALOG):ImportRow[]{
 const [header,...rows]=parseCsv(raw);if(!header)throw Error('CSV is empty.');
 const keys=header.map(canonical);for(const k of ['name','price','stock'])if(!keys.includes(k))throw Error('Required columns: Item Name, Selling Price, Stock Qty.');
 if(keys.filter(Boolean).length!==new Set(keys.filter(Boolean)).size)throw Error('Duplicate recognised headers; keep one column per field.');
 const seen=new Map<string,number>();
 const result=rows.map((row,i)=>{
  const get=(k:string)=>row[keys.indexOf(k)]||'';
  const name=get('name'),barcode=get('barcode'),price=decimal(get('price')),mrp=decimal(get('mrp')),stock=decimal(get('stock')),gst=decimal(get('gst').replace(/%$/,''));
  const matched=findMaster(barcode,name,master)||null;const unit=get('unit')||matched?.unit||'',hsn=get('hsn'),issues:string[]=[];
  if(row.length!==header.length)issues.push('Column count differs from header');
  if(!name||name.length>160)issues.push('Valid item name required');
  if(barcode&&!validGtin(barcode))issues.push('Invalid GTIN/check digit; retain leading zeros');
  if(price===null||price<=0||price>1000000||Math.abs(price*100-Math.round(price*100))>0.00001)issues.push('Valid selling price required (two decimals)');
  if(get('mrp')&&(mrp===null||mrp<=0))issues.push('Invalid MRP');
  if(price!==null&&mrp!==null&&price>mrp)issues.push('Selling price exceeds MRP');
  if(stock===null||stock<0||stock>1000000)issues.push('Valid stock quantity required');
  if(get('gst')&&(gst===null||gst>100))issues.push('Invalid GST rate');
  if(get('hsn')&&!/^\d{4,8}$/.test(hsn))issues.push('Review HSN');
  if(!unit)issues.push('Unit required');
  if(!matched)issues.push('Unmatched item: review identity and licensed photo');
  if(matched?.barcode&&normalizeName(matched.name)!==normalizeName(name))issues.push('Barcode/name mismatch: review pack and variant');
  if(barcode&&stock!==null&&!Number.isInteger(stock))issues.push('Packaged stock must be whole units');
  const key=barcode?(gtinKey(barcode)||barcode):normalizeName(name)+'|'+normalizeName(unit);
  if(key)seen.set(key,(seen.get(key)||0)+1);
  return {line:i+2,name,barcode,price,mrp,stock,gst,unit,hsn,master:matched,issues,duplicate:false,key};
 });
 return result.map(({key,...row})=>({...row,duplicate:(seen.get(key)||0)>1,issues:(seen.get(key)||0)>1?[...row.issues,'Duplicate SKU in file']:row.issues}));
}
export function onlineStockPreview(quantity:number|null,buffer=2){
 if(quantity===null||!Number.isFinite(quantity)||quantity<0||!Number.isFinite(buffer)||buffer<0)return 0;
 return Math.max(0,quantity-buffer);
}
export const CSV_TEMPLATE='Item Name,Barcode,MRP,Selling Price,GST%,Stock Qty,Unit,HSN\r\nSona Masoori Rice,,,60,,20,kg,\r\n';
