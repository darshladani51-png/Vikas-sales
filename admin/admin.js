(() => {
'use strict';
const SUPABASE_URL = 'https://uxyvvhdakyzcytzftjvv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_9qglbKH5uZFd4j1xwt7TCw_r0Q2pU3d';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $ = id => document.getElementById(id);
const state = {user:null,products:[],categories:[],dealers:[],brandFilter:'all',stockFilter:'all',bulkRows:[],importRows:[],imageTarget:null,toastTimer:null};
const clean = v => String(v == null ? '' : v).trim();
const money = v => '₹' + Number(v || 0).toLocaleString('en-IN',{maximumFractionDigits:2});
const slug = v => clean(v).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toUpperCase();
const esc = v => clean(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brandOf = p => clean(p.category_name) || clean(p.brand) || 'Other';
const notify = msg => {const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>t.classList.remove('show'),2600);};
const errorText = e => e && e.message ? e.message : String(e || 'Something went wrong');
const showDialog = id => $(id).classList.remove('hidden');
const hideDialog = id => $(id).classList.add('hidden');

async function adminGate(user) {
  const {data,error} = await sb.from('profiles').select('role,is_active').eq('id',user.id).maybeSingle();
  if(error) throw error;
  if(!data || data.role !== 'admin' || data.is_active !== true) throw new Error('This account is not an active Vikas Sales admin. Ask the project owner to enable your admin profile.');
}
async function enterApp(user) {
  try {
    await adminGate(user);
    state.user=user;
    $('loginScreen').classList.add('hidden');
    $('adminApp').classList.remove('hidden');
    $('adminEmail').textContent=user.email || '';
    await refreshAll();
  } catch(e) {
    await sb.auth.signOut();
    $('loginError').textContent=errorText(e);
    $('loginScreen').classList.remove('hidden');
    $('adminApp').classList.add('hidden');
  }
}
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();$('loginError').textContent='';
  const button=e.submitter;button.disabled=true;button.textContent='Signing in…';
  try {
    const {data,error}=await sb.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
    if(error) throw error;
    await enterApp(data.user);
  } catch(err) {$('loginError').textContent=errorText(err);}
  finally {button.disabled=false;button.textContent='Sign in';}
});
$('logoutBtn').addEventListener('click',async()=>{await sb.auth.signOut();state.user=null;$('adminApp').classList.add('hidden');$('loginScreen').classList.remove('hidden');});
sb.auth.onAuthStateChange((event,session)=>{if(session && !state.user) setTimeout(()=>enterApp(session.user),0);if(!session){state.user=null;$('adminApp').classList.add('hidden');$('loginScreen').classList.remove('hidden');}});
(async()=>{const {data}=await sb.auth.getSession();if(data.session)await enterApp(data.session.user);})();
async function refreshAll(){await loadCategories();await loadProducts();await loadDealers();renderAll();}
async function loadCategories(){
  const {data,error}=await sb.from('categories').select('id,name,sort_order,is_active').order('sort_order').order('name');
  if(error)throw error;state.categories=data||[];
}
async function loadProducts(){
  let rows=[],from=0;
  while(true){
    const {data,error}=await sb.from('products').select('id,sku,name,brand,category_id,unit,price,gst_rate,stock_qty,min_order_qty,is_active,updated_at,image_url,image_path').order('name').range(from,from+999);
    if(error)throw error;
    if(!data||!data.length)break;
    rows=rows.concat(data);if(data.length<1000)break;from+=1000;
  }
  const cats=new Map(state.categories.map(c=>[c.id,c.name]));
  state.products=rows.map(p=>Object.assign({},p,{category_name:cats.get(p.category_id)||p.brand||'Other'}));
}
async function loadDealers(){
  const {data,error}=await sb.from('dealers').select('code,shop_name,phone,default_discount,brand_discounts,is_active,created_at').order('shop_name');
  if(error)throw error;state.dealers=data||[];
}
function renderAll(){renderBrandFilters();renderProducts();renderImageList();renderDealers();fillBrandOptions();}
function brandNames(){return Array.from(new Set(state.products.map(brandOf).concat(state.categories.map(c=>c.name)))).filter(Boolean).sort((a,b)=>a.localeCompare(b));}
function renderBrandFilters(){
  const brands=brandNames();$('brandFilters').innerHTML=['all',...brands].map(b=>'<button class="pill '+(state.brandFilter===b?'selected':'')+'" data-brand="'+esc(b)+'">'+(b==='all'?'All brands':esc(b))+'</button>').join('');
  $('bulkBrand').innerHTML='<option value="">Select brand</option>'+brands.map(b=>'<option value="'+esc(b)+'">'+esc(b)+'</option>').join('');
}
$('brandFilters').addEventListener('click',e=>{const b=e.target.closest('[data-brand]');if(!b)return;state.brandFilter=b.dataset.brand;renderBrandFilters();renderProducts();});
document.querySelectorAll('[data-stock]').forEach(b=>b.addEventListener('click',()=>{state.stockFilter=b.dataset.stock;document.querySelectorAll('[data-stock]').forEach(x=>x.classList.toggle('selected',x===b));renderProducts();}));
$('productSearch').addEventListener('input',renderProducts);
function filteredProducts(){
  const q=$('productSearch').value.toLowerCase().trim();
  return state.products.filter(p=>{
    if(state.brandFilter!=='all'&&brandOf(p)!==state.brandFilter)return false;
    if(state.stockFilter==='in'&&Number(p.stock_qty)<=0)return false;
    if(state.stockFilter==='out'&&Number(p.stock_qty)>0)return false;
    return !q||[p.name,p.sku,p.brand,brandOf(p)].some(v=>clean(v).toLowerCase().includes(q));
  });
}
function renderProducts(){
  const all=state.products.length,inc=state.products.filter(p=>Number(p.stock_qty)>0).length;
  $('countAll').textContent=all.toLocaleString('en-IN');$('countIn').textContent=inc.toLocaleString('en-IN');$('countOut').textContent=(all-inc).toLocaleString('en-IN');
  const list=filteredProducts();$('productCountLabel').textContent=list.length+' shown';
  if(!list.length){$('productList').innerHTML='<div class="loading">No matching products found.</div>';return;}
  $('productList').innerHTML=list.map(p=>{
    const inStock=Number(p.stock_qty)>0;
    return '<article class="product-card" data-id="'+p.id+'"><div class="product-main"><div class="product-badges"><span class="tag">'+esc(brandOf(p))+'</span><span class="tag '+(inStock?'stock-in':'stock-out')+'">'+(inStock?'IN STOCK':'OUT OF STOCK')+'</span></div><button class="product-name" data-edit="'+p.id+'">'+esc(p.name)+'</button><p class="product-sub">SKU: '+esc(p.sku||'—')+' · '+esc(p.unit||'pcs')+'</p><div class="product-prices"><label><span class="muted">Price</span><input class="mini-input" data-price="'+p.id+'" type="number" min="0" step="0.01" value="'+Number(p.price||0)+'"></label><label><span class="muted">Stock</span><input class="mini-input" data-qty="'+p.id+'" type="number" min="0" step="1" value="'+Number(p.stock_qty||0)+'"></label><button class="mini-save" data-inline-save="'+p.id+'">Save</button></div></div><div class="product-actions"><button class="camera-btn" title="Manage image" data-image="'+p.id+'">📷</button><button class="stock-toggle '+(inStock?'in':'out')+'" data-toggle-stock="'+p.id+'">'+(inStock?'Mark Out':'Mark In')+'</button><button class="edit-link" data-edit="'+p.id+'">Edit details</button></div></article>';
  }).join('');
}
$('productList').addEventListener('click',async e=>{
  const edit=e.target.closest('[data-edit]');if(edit){openProductEditor(state.products.find(p=>p.id===edit.dataset.edit));return;}
  const image=e.target.closest('[data-image]');if(image){openImageEditor(state.products.find(p=>p.id===image.dataset.image));return;}
  const toggle=e.target.closest('[data-toggle-stock]');if(toggle){const p=state.products.find(x=>x.id===toggle.dataset.toggleStock);if(p)await updateStock(p,Number(p.stock_qty)>0?0:10);return;}
  const save=e.target.closest('[data-inline-save]');if(save){const id=save.dataset.inlineSave;const p=state.products.find(x=>x.id===id);if(!p)return;const price=Number(document.querySelector('[data-price="'+id+'"]').value);const stock=Number(document.querySelector('[data-qty="'+id+'"]').value);if(!Number.isFinite(price)||price<0||!Number.isFinite(stock)||stock<0){notify('Enter valid price and stock');return;}await saveInline(p,price,stock);}
});
async function updateStock(p,qty){try{const {error}=await sb.from('products').update({stock_qty:qty,updated_at:new Date().toISOString()}).eq('id',p.id);if(error)throw error;p.stock_qty=qty;renderProducts();notify(qty?'Marked In Stock (10)':'Marked Out of Stock');}catch(e){notify(errorText(e));}}
async function saveInline(p,price,stock){try{const {error}=await sb.from('products').update({price,stock_qty:stock,updated_at:new Date().toISOString()}).eq('id',p.id);if(error)throw error;p.price=price;p.stock_qty=stock;renderProducts();notify('Price and stock saved');}catch(e){notify(errorText(e));}}
function fillBrandOptions(){$('brandOptions').innerHTML=brandNames().map(b=>'<option value="'+esc(b)+'"></option>').join('');}
function openProductEditor(p){
  $('productForm').reset();$('productId').value=p?p.id:'';$('productDialogTitle').textContent=p?'Edit product':'Add product';
  $('productName').value=p?p.name:'';$('productSku').value=p?p.sku:'';$('productBrand').value=p?brandOf(p):'';
  $('productPrice').value=p?p.price:0;$('productStock').value=p?p.stock_qty:10;$('productGst').value=p?p.gst_rate:18;$('productMinQty').value=p?p.min_order_qty:1;$('productActive').checked=p?p.is_active!==false:true;
  $('productSku').readOnly=!!p;$('deleteProductBtn').classList.toggle('hidden',!p);showDialog('productDialog');
}
$('addProductBtn').addEventListener('click',()=>openProductEditor(null));
async function categoryIdFor(name){
  const value=clean(name)||'Other';
  let found=state.categories.find(c=>c.name.toLowerCase()===value.toLowerCase());
  if(found)return found.id;
  const {data,error}=await sb.from('categories').upsert({name:value,is_active:true},{onConflict:'name'}).select('id,name').single();
  if(error)throw error;state.categories.push(data);return data.id;
}
$('productForm').addEventListener('submit',async e=>{
  e.preventDefault();const id=$('productId').value;
  try{
    const brand=clean($('productBrand').value)||'Other',catId=await categoryIdFor(brand);
    const row={sku:clean($('productSku').value),name:clean($('productName').value),brand,category_id:catId,unit:'pcs',price:Number($('productPrice').value),gst_rate:Number($('productGst').value||18),stock_qty:Number($('productStock').value),min_order_qty:Number($('productMinQty').value||1),is_active:$('productActive').checked,updated_at:new Date().toISOString()};
    if(!row.sku||!row.name||row.price<0||row.stock_qty<0||row.min_order_qty<=0)throw new Error('Check the required product fields.');
    let result;if(id)result=await sb.from('products').update(row).eq('id',id);else result=await sb.from('products').upsert(row,{onConflict:'sku'});
    if(result.error)throw result.error;hideDialog('productDialog');await loadCategories();await loadProducts();renderAll();notify('Product saved');
  }catch(err){notify(errorText(err));}
});
$('deleteProductBtn').addEventListener('click',async()=>{
  const id=$('productId').value;if(!id||!confirm('Delete this product permanently?'))return;
  try{const {error}=await sb.from('products').delete().eq('id',id);if(error)throw error;hideDialog('productDialog');await loadProducts();renderAll();notify('Product deleted');}catch(e){notify(errorText(e));}
});
$('exportBtn').addEventListener('click',()=>{
  const headers=['sku','name','brand','category_id','unit','price','gst_rate','stock_qty','min_order_qty','is_active','image_url','image_path'];
  const quote=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const csv=[headers.join(','),...state.products.map(p=>headers.map(k=>quote(p[k])).join(','))].join('\r\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='vikas-sales-products-'+new Date().toISOString().slice(0,10)+'.csv';a.click();URL.revokeObjectURL(url);
});
$('broadcastBtn').addEventListener('click',()=>{
  const n=state.products.filter(p=>Number(p.stock_qty)>0).length;
  const msg='Good Morning from *Vikas Sales*! Today\'s live tyre stock ('+n+' sizes IN STOCK) & updated rates are now live... https://vikassales.store';
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(msg).then(()=>notify('WhatsApp broadcast copied')).catch(()=>prompt('Copy this WhatsApp message',msg));else prompt('Copy this WhatsApp message',msg);
  const url='https://wa.me/?text='+encodeURIComponent(msg);window.open(url,'_blank','noopener');
});
$('previewBulkBtn').addEventListener('click',()=>{
  const brand=$('bulkBrand').value,pct=Number($('bulkPercent').value);
  if(!brand||!Number.isFinite(pct)||pct<=-100){notify('Choose a brand and enter a valid percentage');return;}
  state.bulkRows=state.products.filter(p=>brandOf(p)===brand).map(p=>({p,old:Number(p.price||0),next:Math.round(Number(p.price||0)*(1+pct/100)*100)/100}));
  if(!state.bulkRows.length){notify('No products found for this brand');return;}
  $('bulkPreview').innerHTML='<strong>'+state.bulkRows.length+' products · '+(pct>0?'+':'')+pct+'%</strong><br>'+state.bulkRows.slice(0,4).map(x=>esc(x.p.name)+': '+money(x.old)+' → <b>'+money(x.next)+'</b>').join('<br>')+(state.bulkRows.length>4?'<br>…and '+(state.bulkRows.length-4)+' more':'');
  $('bulkPreview').classList.remove('hidden');$('applyBulkBtn').classList.remove('hidden');
});
$('applyBulkBtn').addEventListener('click',async()=>{
  if(!state.bulkRows.length||!confirm('Apply these new rates to '+state.bulkRows.length+' products?'))return;
  try{
    const rows=state.bulkRows.map(x=>Object.assign({},x.p,{price:x.next,category_name:undefined,updated_at:new Date().toISOString()}));
    for(let i=0;i<rows.length;i+=200){const {error}=await sb.from('products').upsert(rows.slice(i,i+200),{onConflict:'sku'});if(error)throw error;}
    await loadProducts();renderAll();state.bulkRows=[];$('bulkPreview').classList.add('hidden');$('applyBulkBtn').classList.add('hidden');notify('Bulk rates updated');
  }catch(e){notify(errorText(e));}
});

function normalizeHeader(v){return clean(v).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');}
const HEADER_ALIASES={
 sku:['sku','part no','part number','item code','prod code','product code','code','id'],
 brand:['brand','company','category','make','segment'],
 name:['tyre size','tire size','size','product','item','description','name','particular','particulars'],
 price:['net rate','dealer rate','dealer price','billing','ndp','price','rate'],
 mrp:['mrp','list price','retail price'],
 stock:['qty','quantity','count','closing','bal','balance','stock','status','avail','availability'],
 pattern:['pattern'],model:['model']
};
function findColumn(headers,aliases){
  for(const alias of aliases){const idx=headers.findIndex(h=>h===alias);if(idx>=0)return idx;}
  for(const alias of aliases){const idx=headers.findIndex(h=>h.includes(alias));if(idx>=0)return idx;}
  return -1;
}
function filenameBrand(name){
  let v=clean(name).replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ');
  v=v.replace(/\b(price\s*list|pricelist|rates?|stock|list|sheet|master|updated|new|final)\b/gi,' ').replace(/\s+/g,' ').trim();
  return v||'Other';
}
function numberValue(v){if(typeof v==='number')return v;const n=Number(String(v==null?'':v).replace(/[₹,\s]/g,'').replace(/[^\d.-]/g,''));return Number.isFinite(n)?n:null;}
function stockValue(v){
  if(v==null||clean(v)==='')return null;
  if(typeof v==='number')return Math.max(0,v);
  const s=clean(v).toLowerCase();
  if(/out|no stock|unavailable|nil|zero/.test(s))return 0;
  if(/^(in|yes)$|in stock|available|instock/.test(s))return 10;
  if(/^out$|out of stock/.test(s))return 0;
  const n=numberValue(s);return n==null?null:Math.max(0,n);
}
async function parseWorkbook(file){
  const buf=await file.arrayBuffer();const wb=XLSX.read(buf,{type:'array',cellDates:false});
  const output=[];
  for(const sheetName of wb.SheetNames){
    const ws=wb.Sheets[sheetName],matrix=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
    let headerIndex=-1,cols=null;
    for(let r=0;r<Math.min(20,matrix.length);r++){
      const hs=matrix[r].map(normalizeHeader);
      const candidate={sku:findColumn(hs,HEADER_ALIASES.sku),brand:findColumn(hs,HEADER_ALIASES.brand),name:findColumn(hs,HEADER_ALIASES.name),price:findColumn(hs,HEADER_ALIASES.price),mrp:findColumn(hs,HEADER_ALIASES.mrp),stock:findColumn(hs,HEADER_ALIASES.stock),pattern:findColumn(hs,HEADER_ALIASES.pattern),model:findColumn(hs,HEADER_ALIASES.model)};
      const score=(candidate.sku>=0?1:0)+(candidate.name>=0?1:0)+(candidate.price>=0||candidate.mrp>=0?1:0)+(candidate.brand>=0?1:0)+(candidate.stock>=0?1:0);
      if(candidate.name>=0&&(candidate.price>=0||candidate.mrp>=0)&&score>=2){headerIndex=r;cols=candidate;break;}
    }
    if(headerIndex<0)continue;
    const headers=matrix[headerIndex].map(normalizeHeader),fileBrand=filenameBrand(file.name);
    for(let r=headerIndex+1;r<matrix.length;r++){
      const row=matrix[r];if(!row||!row.some(x=>clean(x)))continue;
      const get=i=>i>=0?row[i]:'';
      let name=clean(get(cols.name)),pattern=clean(get(cols.pattern)),model=clean(get(cols.model));
      const extraPattern=[pattern,model].filter(Boolean).join(' ');
      if(extraPattern&&name.toLowerCase().indexOf(extraPattern.toLowerCase())<0)name=(extraPattern+' '+name).trim();
      if(!name)continue;
      const brand=clean(get(cols.brand))||fileBrand;
      const skuRaw=clean(get(cols.sku));
      const sku=skuRaw||slug(brand).replace(/[^A-Z0-9]/g,'').slice(0,6)+'-'+slug(name);
      const price=numberValue(get(cols.price))??numberValue(get(cols.mrp));
      if(price==null||price<0)continue;
      const stock=cols.stock>=0?stockValue(get(cols.stock)):null;
      output.push({sku,name,brand,price,stock,hasStockColumn:cols.stock>=0,source:file.name+' / '+sheetName});
    }
  }
  return output;
}
$('importFiles').addEventListener('change',async e=>{
  const files=Array.from(e.target.files||[]);if(!files.length)return;
  try{
    $('importSummary').textContent='Reading files and worksheets…';
    const parsed=(await Promise.all(files.map(parseWorkbook))).flat();
    const dedup=new Map();parsed.forEach(r=>dedup.set(r.sku.toUpperCase(),r));state.importRows=Array.from(dedup.values());
    if(!state.importRows.length)throw new Error('No usable rows found. Check the header row and price columns.');
    const withStock=state.importRows.filter(r=>r.hasStockColumn).length;
    $('importSummary').textContent=files.length+' file(s), '+state.importRows.length+' unique products. '+withStock+' rows contain a stock column; stock is preserved for rows without stock values.';
    $('importPreview').innerHTML='<table><thead><tr><th>SKU</th><th>Product</th><th>Brand</th><th>Price</th><th>Stock input</th></tr></thead><tbody>'+state.importRows.slice(0,25).map(r=>'<tr><td>'+esc(r.sku)+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.brand)+'</td><td>'+money(r.price)+'</td><td>'+(r.stock==null?'Preserve / default 10':r.stock)+'</td></tr>').join('')+'</tbody></table>';
    showDialog('importDialog');
  }catch(err){notify(errorText(err));}
  finally{e.target.value='';}
});
$('confirmImportBtn').addEventListener('click',async()=>{
  if(!state.importRows.length)return;const btn=$('confirmImportBtn');btn.disabled=true;btn.textContent='Importing…';
  try{
    const names=Array.from(new Set(state.importRows.map(r=>clean(r.brand)||'Other')));
    const catRows=names.map(name=>({name,is_active:true}));
    for(let i=0;i<catRows.length;i+=200){const {error}=await sb.from('categories').upsert(catRows.slice(i,i+200),{onConflict:'name'});if(error)throw error;}
    await loadCategories();const catMap=new Map(state.categories.map(c=>[c.name.toLowerCase(),c.id]));
    const existing=new Map(state.products.map(p=>[clean(p.sku).toUpperCase(),Number(p.stock_qty||0)]));
    const rows=state.importRows.map(r=>({sku:r.sku,name:r.name,brand:r.brand,category_id:catMap.get((r.brand||'Other').toLowerCase())||null,unit:'pcs',price:r.price,gst_rate:18,stock_qty:r.stock!=null?r.stock:(existing.has(r.sku.toUpperCase())?existing.get(r.sku.toUpperCase()):10),min_order_qty:1,is_active:true,updated_at:new Date().toISOString()}));
    for(let i=0;i<rows.length;i+=200){const {error}=await sb.from('products').upsert(rows.slice(i,i+200),{onConflict:'sku'});if(error)throw error;}
    hideDialog('importDialog');state.importRows=[];await loadCategories();await loadProducts();renderAll();notify('Imported '+rows.length+' products. Existing stock preserved where the file had no stock value.');
  }catch(err){notify(errorText(err));}
  finally{btn.disabled=false;btn.textContent='Upsert products';}
});

$('imageSearch').addEventListener('input',renderImageList);
function renderImageList(){
  const q=$('imageSearch').value.toLowerCase().trim();
  const rows=state.products.filter(p=>!q||[p.name,p.sku,p.brand,brandOf(p)].some(v=>clean(v).toLowerCase().includes(q)));
  $('imageList').innerHTML=rows.slice(0,250).map(p=>'<div class="image-row"><div class="thumb">'+(p.image_url?'<img loading="lazy" src="'+esc(p.image_url)+'" alt="">':'📷')+'</div><div class="image-info"><strong>'+esc(p.name)+'</strong><small>'+esc(brandOf(p))+' · '+esc(p.sku||'')+'</small><small>'+(p.image_path?'Image uploaded':'No image assigned')+'</small></div><button class="secondary" data-image="'+p.id+'">'+(p.image_url?'Manage':'Upload')+'</button></div>').join('')||'<div class="loading">No products found.</div>';
}
$('imageList').addEventListener('click',e=>{const b=e.target.closest('[data-image]');if(b)openImageEditor(state.products.find(p=>p.id===b.dataset.image));});
function openImageEditor(p){
  if(!p)return;state.imageTarget=p;$('imageProductId').value=p.id;$('imageDialogTitle').textContent=p.image_url?'Manage product image':'Upload tread image';$('imageProductLabel').textContent=p.name+' · '+p.sku;
  $('imageFile').value='';$('imagePreview').classList.add('hidden');$('imagePreview').removeAttribute('src');
  $('patternKeyword').value=p.name;$('patternWrap').classList.add('hidden');document.querySelector('input[name="imageApplyMode"][value="single"]').checked=true;
  $('existingImageActions').classList.toggle('hidden',!p.image_path);
  showDialog('imageDialog');
}
document.querySelectorAll('input[name="imageApplyMode"]').forEach(r=>r.addEventListener('change',()=>{$('patternWrap').classList.toggle('hidden',document.querySelector('input[name="imageApplyMode"]:checked').value!=='pattern');}));
$('imageFile').addEventListener('change',()=>{const f=$('imageFile').files[0];if(!f)return;$('imagePreview').src=URL.createObjectURL(f);$('imagePreview').classList.remove('hidden');});
async function compressWebp(file){
  const img=await createImageBitmap(file);const scale=Math.min(1,900/img.width);const w=Math.round(img.width*scale),h=Math.round(img.height*scale);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.getContext('2d',{alpha:false}).drawImage(img,0,0,w,h);img.close();
  let quality=.8,blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
  while(blob&&blob.size>2*1024*1024&&quality>.35){quality-=.1;blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));}
  if(!blob)throw new Error('Could not convert this image. Try another photo.');
  if(blob.type!=='image/webp')throw new Error('This browser cannot create WebP images. Try Chrome or a newer browser.');
  if(blob.size>2*1024*1024)throw new Error('Image is still larger than 2 MB after compression.');
  return blob;
}
$('imageForm').addEventListener('submit',async e=>{
  e.preventDefault();const p=state.imageTarget,file=$('imageFile').files[0];if(!p||!file){notify('Choose an image first');return;}
  const btn=$('uploadImageBtn');btn.disabled=true;btn.textContent='Compressing…';
  try{
    const blob=await compressWebp(file);const mode=document.querySelector('input[name="imageApplyMode"]:checked').value;
    let targets=[p];
    if(mode==='pattern'){
      const keyword=clean($('patternKeyword').value).toLowerCase();if(!keyword)throw new Error('Enter a pattern keyword.');
      targets=state.products.filter(x=>clean(x.name).toLowerCase().includes(keyword));
      if(!targets.length)throw new Error('No products match that pattern keyword.');
    }
    const path=slug(brandOf(p)).toLowerCase()+'/'+slug(mode==='pattern'?$('patternKeyword').value:p.name).toLowerCase()+'-'+Date.now()+'.webp';
    btn.textContent='Uploading…';
    const {error:uploadError}=await sb.storage.from('product-images').upload(path,blob,{contentType:'image/webp',cacheControl:'31536000',upsert:false});
    if(uploadError)throw uploadError;
    const {data:publicData}=sb.storage.from('product-images').getPublicUrl(path);
    const ids=targets.map(x=>x.id);
    const {error:updateError}=await sb.from('products').update({image_url:publicData.publicUrl,image_path:path,updated_at:new Date().toISOString()}).in('id',ids);
    if(updateError){await sb.storage.from('product-images').remove([path]);throw updateError;}
    hideDialog('imageDialog');await loadProducts();renderAll();notify('Image applied to '+targets.length+' product(s)');
  }catch(err){notify(errorText(err));}
  finally{btn.disabled=false;btn.textContent='Upload image';}
});
async function removeImageForRows(rows,path){
  if(rows.length){const {error}=await sb.from('products').update({image_url:null,image_path:null,updated_at:new Date().toISOString()}).in('id',rows.map(x=>x.id));if(error)throw error;}
  if(path){
    const {count,error}=await sb.from('products').select('id',{count:'exact',head:true}).eq('image_path',path);
    if(error)throw error;
    if(!count){const {error:storageError}=await sb.storage.from('product-images').remove([path]);if(storageError)throw storageError;}
  }
}
$('removeThisImageBtn').addEventListener('click',async()=>{
  const p=state.imageTarget;if(!p||!p.image_path)return;
  if(!confirm('Remove the image from this product? The file will be deleted only if no other product uses it.'))return;
  try{await removeImageForRows([p],p.image_path);hideDialog('imageDialog');await loadProducts();renderAll();notify('Image removed from this product');}catch(e){notify(errorText(e));}
});
$('deleteEverywhereBtn').addEventListener('click',async()=>{
  const p=state.imageTarget;if(!p||!p.image_path)return;
  if(!confirm('Remove this shared image from every product that uses it and delete the file?'))return;
  try{const {data,error}=await sb.from('products').select('id,image_path').eq('image_path',p.image_path);if(error)throw error;await removeImageForRows(data||[],p.image_path);hideDialog('imageDialog');await loadProducts();renderAll();notify('Image removed everywhere');}catch(e){notify(errorText(e));}
});

function renderDealers(){
  $('dealerList').innerHTML=state.dealers.map(d=>{
    const discounts=d.brand_discounts&&typeof d.brand_discounts==='object'?Object.entries(d.brand_discounts):[];
    return '<article class="dealer-card"><div class="dealer-info"><strong>'+esc(d.shop_name)+' · '+esc(d.code)+'</strong><small>'+esc(d.phone||'No phone')+' · Default '+Number(d.default_discount||0)+'% · '+(d.is_active?'Active':'Inactive')+'</small><div class="dealer-discounts">'+(discounts.length?discounts.map(x=>esc(x[0])+' '+Number(x[1])+'%').join(' · '):'No brand-specific discounts')+'</div></div><button class="secondary" data-edit-dealer="'+esc(d.code)+'">Edit</button></article>';
  }).join('')||'<div class="loading">No dealers added yet.</div>';
}
$('dealerList').addEventListener('click',e=>{const b=e.target.closest('[data-edit-dealer]');if(b)openDealerEditor(state.dealers.find(d=>d.code===b.dataset.editDealer));});
function addDiscountRow(brand,pct){
  const row=document.createElement('div');row.className='discount-row';row.innerHTML='<input class="discount-brand" placeholder="Brand name" value="'+esc(brand||'')+'"><input class="discount-value" type="number" min="0" max="100" step="0.01" placeholder="Discount %" value="'+(pct==null?'':esc(pct))+'"><button type="button" aria-label="Remove discount row">✕</button>';
  row.querySelector('button').addEventListener('click',()=>row.remove());$('discountRows').appendChild(row);
}
$('addDiscountRowBtn').addEventListener('click',()=>addDiscountRow('',''));
function openDealerEditor(d){
  $('dealerForm').reset();$('dealerDialogTitle').textContent=d?'Edit dealer':'Add dealer';$('dealerCode').value=d?d.code:'';$('dealerCode').readOnly=!!d;
  $('dealerShop').value=d?d.shop_name:'';$('dealerPhone').value=d?d.phone||'':'';$('dealerDefaultDiscount').value=d?d.default_discount||0:0;$('dealerActive').checked=d?d.is_active!==false:true;
  $('discountRows').innerHTML='';if(d&&d.brand_discounts)Object.entries(d.brand_discounts).forEach(([b,v])=>addDiscountRow(b,v));
  $('deleteDealerBtn').classList.toggle('hidden',!d);showDialog('dealerDialog');
}
$('addDealerBtn').addEventListener('click',()=>openDealerEditor(null));
$('dealerForm').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const discounts={};document.querySelectorAll('.discount-row').forEach(row=>{const b=clean(row.querySelector('.discount-brand').value),v=Number(row.querySelector('.discount-value').value);if(b&&Number.isFinite(v)&&v>=0&&v<=100)discounts[b]=v;});
    const row={code:clean($('dealerCode').value),shop_name:clean($('dealerShop').value),phone:clean($('dealerPhone').value),default_discount:Number($('dealerDefaultDiscount').value||0),brand_discounts:discounts,is_active:$('dealerActive').checked};
    if(!row.code||!row.shop_name||row.default_discount<0||row.default_discount>100)throw new Error('Check dealer code, shop name and discount.');
    const {error}=await sb.from('dealers').upsert(row,{onConflict:'code'});if(error)throw error;
    hideDialog('dealerDialog');await loadDealers();renderDealers();notify('Dealer saved');
  }catch(err){notify(errorText(err));}
});
$('deleteDealerBtn').addEventListener('click',async()=>{
  const code=$('dealerCode').value;if(!code||!confirm('Delete dealer code '+code+'?'))return;
  try{const {error}=await sb.from('dealers').delete().eq('code',code);if(error)throw error;hideDialog('dealerDialog');await loadDealers();renderDealers();notify('Dealer deleted');}catch(e){notify(errorText(e));}
});

document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>hideDialog(b.dataset.close)));
document.querySelectorAll('.dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)hideDialog(d.id);}));
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{
  const tab=b.dataset.tab;document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===b));
  document.querySelectorAll('.tab-page').forEach(x=>x.classList.toggle('active',x.id==='tab-'+tab));
}));
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/admin/sw.js',{scope:'/admin/'}).catch(()=>{}));}
})();