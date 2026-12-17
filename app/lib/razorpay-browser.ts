// Load the official SDK only after a payment action; no homepage tracking.
let pending: Promise<void> | null = null;
const ready=()=>typeof (window as Window & {Razorpay?:unknown}).Razorpay==='function';
export function ensureRazorpayCheckout():Promise<void>{
 if(ready())return Promise.resolve();
 if(pending)return pending;
 pending=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');
  script.id='razorpay-checkout-js';script.src='https://checkout.razorpay.com/v1/checkout.js';script.async=true;
  const fail=()=>{clearTimeout(timer);script.remove();reject(new Error('Payment SDK unavailable'));};
  const timer=window.setTimeout(fail,15000);
  script.onload=()=>{if(!ready()){fail();return;}clearTimeout(timer);resolve();};
  script.onerror=fail;document.head.appendChild(script);
 }).finally(()=>{pending=null;});
 return pending;
}
