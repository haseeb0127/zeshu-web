import { useState } from "react";
import { safeProductImage, displayProductName } from "../lib/product-media";
import QuantityControl from "./QuantityControl";
import { Heart } from "lucide-react";
import { marketplaceDeliveryPromise, sellerTrustBadges, type MarketplaceSeller } from "../lib/marketplace";
import { useCustomerLanguage } from "./CustomerLanguageProvider";

type Product = { id: string | number; name: string; brand?: string; price?: number; weight?: string; unit?: string; image_url?: string; in_stock?: boolean; quantity?: number; vendor_id?: string | null; delivery_mode?: string; fresh_eligible?: boolean; nationwide_shipping_enabled?: boolean; requires_cold_chain?: boolean; packed_weight_grams?: number | null; shipping_class?: string | null; min_nationwide_quantity?: number; min_nationwide_order_value?: number };
type Props = { product: Product; quantity?: number; onAdd: () => void; onRemove: () => void; isFavorite?: boolean; favoriteBusy?: boolean; onFavoriteToggle?: () => void; reviewAverage?: number; reviewCount?: number; onReviews?: () => void; sponsored?: boolean; localThirtyMinuteAvailable?: boolean; nationwideCheckoutEnabled?: boolean; seller?: MarketplaceSeller | null };

export default function ProductCard({ product, quantity, onAdd, onRemove, isFavorite = false, favoriteBusy = false, onFavoriteToggle, reviewAverage, reviewCount = 0, onReviews, sponsored = false, localThirtyMinuteAvailable = false, nationwideCheckoutEnabled = false, seller = null }: Props) {
  const { t } = useCustomerLanguage();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageUrl = safeProductImage(product.image_url);
  const name = displayProductName(product.name);
  const unavailable = !product.vendor_id || product.in_stock === false || Number(product.quantity) <= 0;
  const promise = marketplaceDeliveryPromise(product, { localThirtyMinuteAvailable, nationwideCheckoutEnabled });
  const trustBadges = sellerTrustBadges(seller).slice(0, 2);
  const indiaLocked = product.delivery_mode === "INDIA_STANDARD" && !(product.nationwide_shipping_enabled === true && nationwideCheckoutEnabled);
  const nationwideMinimum = Number(product.min_nationwide_order_value || 0);
  const nationwideQty = Math.max(1, Number(product.min_nationwide_quantity || 1));
  const nationwideDeliveryCopy = nationwideQty > 1
    ? `${t('India delivery from')} ${nationwideQty}+ ${t('units')}`
    : `${t('India delivery on eligible baskets')}${nationwideMinimum > 0 ? ` ${t('above')} ₹${nationwideMinimum}` : ''}`;
  return <article data-product-card="marketplace" className="zeshu-gloss-card group flex min-h-[270px] flex-col rounded-2xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_4px_rgba(15,23,42,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,23,42,.08)] md:p-3">
    <div className="zeshu-product-stage relative mb-2.5 aspect-square overflow-hidden rounded-xl bg-slate-50 p-3">
      {onFavoriteToggle && <button type="button" aria-label={isFavorite ? `${t('Remove from favorites')}: ${product.name}` : `${t('Add to favorites')}: ${product.name}`} aria-pressed={isFavorite} disabled={favoriteBusy} onClick={onFavoriteToggle} className="absolute right-1.5 top-1.5 z-10 grid h-10 w-10 place-items-center rounded-full border border-slate-100 bg-white/95 text-[#075E45] shadow-sm disabled:opacity-50"><Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} /></button>}
      {imageUrl && failedImage !== imageUrl ? <img src={imageUrl} alt={name} loading="lazy" decoding="async" onError={() => setFailedImage(imageUrl)} className="zeshu-product-photo h-full w-full object-contain transition-transform duration-200 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-center text-xs font-bold text-[#374151]">{t('Image unavailable')}</div>}
    </div>
    <div className="mb-2 flex flex-wrap items-center gap-1.5">{sponsored && <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-black uppercase tracking-[.12em] text-amber-700">{t('Sponsored')}</span>}<span className={`rounded-full px-2 py-1 text-[9px] font-black ${promise.group === "NOW" ? "bg-emerald-50 text-emerald-700" : promise.group === "NATIONAL" ? "bg-blue-50 text-blue-700" : promise.group === "LOCKED" ? "bg-slate-100 text-slate-700" : "bg-teal-50 text-teal-700"}`}>{t(promise.label)}</span></div>
    <h3 className="min-h-10 text-[13px] font-bold leading-5 text-slate-900 line-clamp-2 md:text-sm">{name}</h3>
    {product.brand && <p className="mt-1 truncate text-[11px] font-black uppercase tracking-wide text-[#075E45]">{product.brand}</p>}
    {seller?.business_name && <p className="mt-1 hidden truncate text-[10px] font-semibold text-slate-700 sm:block">{t('Sold by')} <span className="font-black text-slate-700">{seller.business_name}</span></p>}
    {trustBadges.length > 0 && <div className="mt-2 hidden flex-wrap gap-1 sm:flex">{trustBadges.map((trust) => <span key={trust.label} className={`rounded-full px-2 py-1 text-[9px] font-black ${trust.tone === 'green' ? 'bg-emerald-50 text-emerald-700' : trust.tone === 'blue' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>✓ {t(trust.label)}</span>)}</div>}
    <p className="mt-1 min-h-5 text-xs font-medium text-[#374151]">{product.weight || product.unit || t("1 unit")}</p>{product.delivery_mode === "INDIA_STANDARD" && product.nationwide_shipping_enabled && (nationwideQty > 1 || nationwideMinimum > 0) && <p className="mt-1 text-[10px] font-bold text-blue-700">{nationwideDeliveryCopy}</p>}
    <div className="mt-1 flex items-center justify-between gap-2">{reviewCount > 0 ? <p className="text-xs font-black text-amber-800">★ {Number(reviewAverage || 0).toFixed(1)} <span className="font-medium text-slate-700">({reviewCount})</span></p> : <p className="text-[11px] font-medium text-slate-600">{t('No reviews yet')}</p>}{onReviews && <button type="button" onClick={onReviews} className="text-[10px] font-black text-[#075E45]">{t('See reviews')}</button>}</div>
    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
      <span className="text-lg font-black tracking-tight text-slate-950">₹{product.price || 0}</span>
      {unavailable ? <span className="rounded-lg bg-[#f3f5f3] px-2 py-2 text-[10px] font-black uppercase tracking-wide text-[#374151]">{t('Currently unavailable')}</span> : indiaLocked ? <span className="rounded-lg bg-blue-50 px-2 py-2 text-[10px] font-black uppercase tracking-wide text-blue-700">{t('India delivery soon')}</span> : quantity ? <QuantityControl quantity={quantity} label={product.name} onAdd={onAdd} onRemove={onRemove} /> : <button type="button" onClick={onAdd} className="zeshu-gloss-cta h-9 min-w-[76px] rounded-xl border border-[#075E45] px-3 text-xs font-black text-white transition active:scale-95">{t('ADD')}</button>}
    </div>
  </article>;
}
