/* Vikas Sales product quick-view and fullscreen image viewer. */
(() => {
  'use strict';
  const WHATSAPP_NUMBER = '919510734896';
  let activeImageToken = 0, previousFocus = null, currentProduct = null;
  const clean = v => String(v == null ? '' : v).trim();
  const slug = v => clean(v).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  const brandOf = p => clean(p.segment) || clean(p.brand) || 'Product';
  const brandFolder = p => { const b=brandOf(p).toLowerCase(); return b.includes('apollo')?'apollo':(b.includes('drf')||b.includes('rider maxx')?'drf-rider-maxx':slug(b)||'other'); };
  const titleOf = p => { const n=clean(p.name)||'Product', b=brandOf(p); return n.toLowerCase().startsWith(b.toLowerCase())?n:b+' '+n; };
  function patternSlug(p) {
    let n=clean(p.name);
    if(brandFolder(p)==='drf-rider-maxx'){
      const v=n.match(/\((TR\s*\d+[A-Z]?|V1\s*-?\s*\d+(?:\s*-\s*\d+)?|JS\s*\d+|TRJ\s*\d+[A-Z0-9]*|Kolos\s*\d+\s*bend)\)/i);
      if(v)return slug(v[1].replace(/\s+/g,''));
      if(/\bflap\b/i.test(n))return 'flap';
      return slug(n.replace(/\b(?:tube|new|reg\.?|regular|heavy duty|super heavy duty|normal duty|exp\.)\b/gi,' '));
    }
    n=n.replace(/\b\d{2,3}\s*\/\s*\d{2,3}\s*[A-Z]\b/gi,' ')
      .replace(/\b\d{2,3}\s*\/\s*\d{2,3}\s*(?:(?:-|R|ZR)\s*\d{2,3})?\b/gi,' ')
      .replace(/\b\d{1,2}(?:\.\d{1,2})?\s*[-x×]\s*\d{1,2}(?:\.\d{1,2})?\b/gi,' ')
      .replace(/\b\d{2,3}\s*[dD]\s*\d{2}\b/g,' ')
      .replace(/\b\d{2,3}\s*R\s*\d{2}\b/gi,' ')
      .replace(/\b\d{2,3}\s*[A-Z]\b/gi,' ')
      .replace(/\b\d+\s*PR\b/gi,' ')
      .replace(/\b(?:NA\s*)?\d{3}\b/gi,' ')
      .replace(/\b(?:APOLLO|LT|TL|TT|TUBELESS|TUBE\s*TYPE)\b/gi,' ')
      .replace(/\b(?:ZR|R)\s*\d{2}\b/gi,' ')
      .replace(/\(\s*APOLLO\s*\)/gi,' ').replace(/\s+/g,' ').trim();
    return slug(n)||slug(p.name);
  }
  function imageCandidates(p) {
    const explicit=clean(p.image_url||p.imageUrl||p.image);
    const base='/images/tyres/'+brandFolder(p)+'/'+patternSlug(p);
    const list=[base+'.webp',base+'.jpg',base+'.jpeg',base+'.png'];
    return explicit?[explicit,...list]:list;
  }
  function sizeOf(p) {
    const n=clean(p.name);
    const m=n.match(/\b\d{2,3}(?:\.\d+)?\s*\/\s*\d{2,3}(?:\.\d+)?(?:\s*(?:-|R|ZR)\s*\d{2,3})?\b|\b\d{1,2}(?:\.\d+)?\s*[-x×]\s*\d{1,2}(?:\.\d+)?\b|\b\d{2,3}\s*[dD]\s*\d{2}\b/i);
    return m?m[0].replace(/\s+/g,' ').trim():'';
  }
  function typeOf(p) {
    const s=(clean(p.name)+' '+clean(p.segment)+' '+clean(p.category)).toUpperCase();
    if(/\bTL\b|TUBELESS/.test(s))return 'Tubeless (TL)';
    if(/\bTT\b|TUBE[- ]TYPE/.test(s))return 'Tube-Type (TT)';
    return '';
  }
  function descriptionOf(p) {
    const supplied=clean(p.description||p.short_description||p.details);
    if(supplied)return supplied;
    const b=brandOf(p), noun=/\b(tube|tubes)\b/i.test(clean(p.name)+' '+clean(p.category))?'tube':'tyre';
    return 'Genuine '+b+' '+noun+' available through the Vikas Sales wholesale catalogue. Confirm the latest bulk rate, vehicle fitment and dispatch availability with our team.';
  }
  const modal=document.createElement('div');
  modal.className='tyre-modal'; modal.id='tyreImageModal'; modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true'); modal.setAttribute('aria-hidden','true'); modal.setAttribute('aria-labelledby','tyreModalTitle');
  modal.innerHTML=`
    <section class="tyre-modal-card">
      <header class="tyre-modal-header">
        <div class="tyre-modal-topline"><div class="tyre-modal-pills"><span class="tyre-modal-brand"></span><span class="tyre-modal-stock"></span></div><button type="button" class="tyre-modal-close" aria-label="Close">×</button></div>
        <h2 class="tyre-modal-title" id="tyreModalTitle"></h2>
        <div class="tyre-modal-rate" hidden></div>
      </header>
      <div class="tyre-modal-img-wrap" aria-live="polite">
        <div class="tyre-modal-loading"><span class="tyre-modal-spinner"></span><span>Loading product image…</span></div>
        <img class="tyre-modal-img" alt="" decoding="async" hidden>
        <div class="tyre-modal-fallback" hidden><strong>Product image coming soon</strong><p>Contact our team for a product photo.</p></div>
        <button type="button" class="tyre-modal-zoom-btn" hidden aria-label="Open zoom viewer">⌕ <span>Zoom</span></button>
      </div>
      <section class="tyre-modal-specs" aria-label="Product specifications">
        <div class="tyre-spec"><span>Brand</span><strong data-spec="brand"></strong></div>
        <div class="tyre-spec" data-spec-row="size"><span>Size / Spec</span><strong data-spec="size"></strong></div>
        <div class="tyre-spec" data-spec-row="type" hidden><span>Type</span><strong data-spec="type"></strong></div>
        <div class="tyre-spec"><span>Availability</span><strong data-spec="availability"></strong></div>
      </section>
      <p class="tyre-modal-description"></p>
      <footer class="tyre-modal-footer"><a class="tyre-modal-whatsapp" target="_blank" rel="noopener noreferrer">Send on WhatsApp</a><button type="button" class="tyre-modal-copy">Copy Details</button></footer>
    </section>
    <div class="tyre-lightbox" aria-hidden="true">
      <button type="button" class="tyre-lightbox-close" aria-label="Close zoom viewer">×</button>
      <div class="tyre-lightbox-stage"><img class="tyre-lightbox-image" alt=""></div>
      <div class="tyre-lightbox-controls"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="reset">Reset</button><button type="button" data-zoom="in" aria-label="Zoom in">+</button></div>
      <p class="tyre-lightbox-help">Pinch or use + / − to zoom · Drag to move</p>
    </div>`;
  document.body.appendChild(modal);
  const $=s=>modal.querySelector(s), card=$('.tyre-modal-card'), img=$('.tyre-modal-img'), loading=$('.tyre-modal-loading'), fallback=$('.tyre-modal-fallback'), zoomBtn=$('.tyre-modal-zoom-btn'), lightbox=$('.tyre-lightbox'), lightImg=$('.tyre-lightbox-image'), stage=$('.tyre-lightbox-stage');
  let zoom=1, panX=0, panY=0, drag=null, pinch=null;
  function applyTransform(){ lightImg.style.transform='translate3d('+panX+'px,'+panY+'px,0) scale('+zoom+')'; }
  function resetZoom(){zoom=1;panX=0;panY=0;applyTransform();}
  function openLightbox(){if(img.hidden||!img.src)return;lightImg.src=img.src;lightImg.alt=img.alt;resetZoom();lightbox.classList.add('open');lightbox.setAttribute('aria-hidden','false');$('.tyre-lightbox-close').focus();}
  function closeLightbox(){lightbox.classList.remove('open');lightbox.setAttribute('aria-hidden','true');lightImg.removeAttribute('src');}
  function changeZoom(delta){zoom=Math.max(1,Math.min(3,zoom+delta));if(zoom===1){panX=0;panY=0;}applyTransform();}
  function makeWhatsAppMessage(p){
    const price=clean(p.wholesale_rate||p.dealer_price||p.dealerPrice);
    return 'Hello Vikas Sales, I want to enquire about: '+titleOf(p)+' ('+brandOf(p)+').'+(Number(p.stock_qty||0)>0?' Stock status: In Stock.':' Stock status: Out of Stock.')+(price?' Wholesale rate shown: '+price+'.':'')+' Please share the latest wholesale rate and availability.';
  }
  function detailsText(p){
    const parts=[titleOf(p),'Brand: '+brandOf(p),'Stock: '+(Number(p.stock_qty||0)>0?'In Stock':'Out of Stock')];
    const sz=sizeOf(p),ty=typeOf(p),pr=clean(p.wholesale_rate||p.dealer_price||p.dealerPrice);
    if(sz)parts.push('Size: '+sz);if(ty)parts.push('Type: '+ty);if(pr)parts.push('Wholesale rate: '+pr);
    return parts.join('\n');
  }
  function closeModal(){if(!modal.classList.contains('open'))return;closeLightbox();modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('tyre-modal-open');activeImageToken++;img.onload=null;img.onerror=null;if(previousFocus&&previousFocus.focus)previousFocus.focus();}
  function showFallback(){img.hidden=true;img.removeAttribute('src');loading.hidden=true;fallback.hidden=false;zoomBtn.hidden=true;}
  function loadCandidate(list,index,token){
    if(token!==activeImageToken)return;if(index>=list.length){showFallback();return;}
    loading.hidden=false;fallback.hidden=true;img.hidden=true;
    img.onload=()=>{if(token!==activeImageToken)return;loading.hidden=true;img.hidden=false;zoomBtn.hidden=false;};
    img.onerror=()=>loadCandidate(list,index+1,token);img.src=list[index];
  }
  function openModal(p,trigger){
    if(!p)return;currentProduct=p;activeImageToken++;const token=activeImageToken;previousFocus=trigger||document.activeElement;
    const brand=brandOf(p),name=titleOf(p),inStock=Number(p.stock_qty||0)>0;
    $('.tyre-modal-brand').textContent=brand.toUpperCase();
    $('.tyre-modal-stock').textContent=inStock?'IN STOCK · '+Number(p.stock_qty||0)+' '+(Number(p.stock_qty)===1?'PC':'PCS'):'OUT OF STOCK';
    $('.tyre-modal-stock').classList.toggle('is-in-stock',inStock);$('.tyre-modal-stock').classList.toggle('is-out-of-stock',!inStock);
    $('.tyre-modal-title').textContent=name;
    const price=clean(p.wholesale_rate||p.dealer_price||p.dealerPrice);
    const rate=$('.tyre-modal-rate');rate.hidden=!price;rate.textContent=price?'Wholesale Rate  ·  '+price:'';
    $('[data-spec="brand"]').textContent=brand;
    const sz=sizeOf(p);$('[data-spec="size"]').textContent=sz;$('[data-spec-row="size"]').hidden=!sz;
    const ty=typeOf(p);$('[data-spec="type"]').textContent=ty;$('[data-spec-row="type"]').hidden=!ty;
    $('[data-spec="availability"]').textContent=inStock?'In Stock':'Out of Stock';
    $('.tyre-modal-description').textContent=descriptionOf(p);
    $('.tyre-modal-whatsapp').href='https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(makeWhatsAppMessage(p));
    $('.tyre-modal-copy').textContent='Copy Details';
    fallback.hidden=true;zoomBtn.hidden=true;img.hidden=true;img.alt=name+' product image';img.loading='eager';img.removeAttribute('src');loading.hidden=false;
    modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('tyre-modal-open');$('.tyre-modal-close').focus();
    loadCandidate(imageCandidates(p),0,token);
  }
  $('.tyre-modal-close').addEventListener('click',closeModal);
  modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
  card.addEventListener('click',e=>e.stopPropagation());
  img.addEventListener('click',openLightbox);zoomBtn.addEventListener('click',openLightbox);
  $('.tyre-modal-whatsapp').addEventListener('click',e=>{if(!currentProduct)return;});
  $('.tyre-modal-copy').addEventListener('click',async()=>{if(!currentProduct)return;const btn=$('.tyre-modal-copy');try{await navigator.clipboard.writeText(detailsText(currentProduct));btn.textContent='Copied';}catch(e){btn.textContent='Select details to copy';}setTimeout(()=>btn.textContent='Copy Details',1800);});
  $('.tyre-lightbox-close').addEventListener('click',closeLightbox);
  lightbox.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox();});
  $('.tyre-lightbox-controls').addEventListener('click',e=>{const b=e.target.closest('[data-zoom]');if(!b)return;const a=b.dataset.zoom;if(a==='in')changeZoom(.5);else if(a==='out')changeZoom(-.5);else resetZoom();});
  lightImg.addEventListener('dblclick',e=>{e.preventDefault();changeZoom(zoom===1?1:-1);});
  stage.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,px:panX,py:panY};});
  stage.addEventListener('pointermove',e=>{if(!drag||zoom===1)return;panX=drag.px+(e.clientX-drag.x);panY=drag.py+(e.clientY-drag.y);applyTransform();});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>stage.addEventListener(n,()=>{drag=null;}));
  stage.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY<0?.25:-.25);},{passive:false});
  stage.addEventListener('touchstart',e=>{if(e.touches.length===2)pinch={distance:Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY),zoom};},{passive:true});
  stage.addEventListener('touchmove',e=>{if(e.touches.length===2&&pinch){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);zoom=Math.max(1,Math.min(3,pinch.zoom*d/pinch.distance));applyTransform();}},{passive:false});
  stage.addEventListener('touchend',()=>{pinch=null;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(lightbox.classList.contains('open'))closeLightbox();else closeModal();}if(lightbox.classList.contains('open')&&e.key==='+')changeZoom(.5);if(lightbox.classList.contains('open')&&e.key==='-')changeZoom(-.5);});
  // Delegate from document in capture phase: this survives productList re-renders
  // and still catches taps when another product-row handler stops bubbling.
  function findCatalogProduct(sku){
    try {
      if(typeof catalog!=='undefined' && Array.isArray(catalog)){
        return catalog.find(item=>String(item.sku)===String(sku))||null;
      }
    } catch (_) {}
    return null;
  }
  window.openTyreImage=openModal;
  window.openTyreImageBySku=function(sku){
    const product=findCatalogProduct(sku);
    if(product)openModal(product,null);
    else console.warn('[Vikas Sales] Product quick-view could not find SKU:',sku);
  };
  window.closeTyreImage=closeModal;
  document.addEventListener('click',e=>{
    const button=e.target && e.target.closest ? e.target.closest('.product-name-trigger[data-view-sku]') : null;
    if(!button)return;
    const product=findCatalogProduct(button.getAttribute('data-view-sku'));
    if(!product)return;
    e.preventDefault();
    e.stopPropagation();
    openModal(product,button);
  },true);
})();