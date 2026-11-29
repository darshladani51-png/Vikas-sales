/* Product image preview and lightbox for the Vikas Sales stock list. */
(() => {
  'use strict';

  // Add pattern keywords here; the first matching key wins. Place product images in /images/.
  const PATTERN_IMAGES = {
    'apollo actigrip s3': '/images/apollo-actigrip-s3.png'
  };
  const WHATSAPP_NUMBER = '919510734896';
  let activeImageToken = 0;
  let previousFocus = null;

  const modal = document.createElement('div');
  modal.className = 'tyre-modal';
  modal.id = 'tyreImageModal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'tyreModalTitle');
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
    <section class="tyre-modal-card" role="document">
      <button type="button" class="tyre-modal-close" aria-label="Close image preview">✕</button>
      <header class="tyre-modal-header">
        <span class="tyre-modal-brand"></span>
        <h2 class="tyre-modal-title" id="tyreModalTitle"></h2>
        <div class="tyre-modal-meta">
          <span class="tyre-modal-size"></span>
          <span class="tyre-modal-stock"></span>
        </div>
      </header>
      <div class="tyre-modal-img-wrap" aria-live="polite">
        <div class="tyre-modal-loading"><span class="tyre-modal-spinner" aria-hidden="true"></span><span>Loading image…</span></div>
        <img class="tyre-modal-img" alt="" />
        <div class="tyre-modal-fallback" hidden>
          <span class="tyre-modal-camera" aria-hidden="true">📷</span>
          <strong>Product image coming soon</strong>
          <p>Ask us for a photo of this product.</p>
          <a class="tyre-modal-request" target="_blank" rel="noopener noreferrer">Request photo on WhatsApp <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>`;
  document.body.appendChild(modal);

  const card = modal.querySelector('.tyre-modal-card');
  const closeButton = modal.querySelector('.tyre-modal-close');
  const brandNode = modal.querySelector('.tyre-modal-brand');
  const titleNode = modal.querySelector('.tyre-modal-title');
  const sizeNode = modal.querySelector('.tyre-modal-size');
  const stockNode = modal.querySelector('.tyre-modal-stock');
  const imageNode = modal.querySelector('.tyre-modal-img');
  const loadingNode = modal.querySelector('.tyre-modal-loading');
  const fallbackNode = modal.querySelector('.tyre-modal-fallback');
  const requestLink = modal.querySelector('.tyre-modal-request');

  function text(value) { return String(value == null ? '' : value).trim(); }
  function productBrand(product) { return text(product.segment) || text(product.brand) || 'Product'; }
  function displayTitle(product) {
    const brand = productBrand(product);
    const name = text(product.name) || 'Product';
    return name.toLowerCase().startsWith(brand.toLowerCase() + ' ') ? name : `${brand} ${name}`;
  }
  function patternText(product) {
    return `${text(product.brand)} ${text(product.segment)} ${text(product.name)}`.toLowerCase();
  }
  function removeSize(value) {
    return value
      .replace(/\b\d{2,3}\s*\/\s*\d{2,3}\s*[-–]\s*\d{2,3}\b/gi, ' ')
      .replace(/\b\d{1,2}(?:\.\d{1,2})?\s*[-x×]\s*\d{1,2}(?:\.\d{1,2})?\b/gi, ' ')
      .replace(/\b(?:front|rear|tl|tt|tubeless|tube\s*type)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function slugFor(product) {
    const brand = productBrand(product);
    let model = removeSize(text(product.name));
    const brandPrefix = brand.toLowerCase() + ' ';
    if (model.toLowerCase().startsWith(brandPrefix)) model = model.slice(brand.length).trim();
    return `${brand} ${model}`.toLowerCase()
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function imageCandidates(product) {
    // Explicit data URLs take precedence when present on the product record.
    const explicit = text(product.image || product.imageUrl || product.image_url);
    if (explicit) return [explicit];

    const combined = patternText(product);
    const mappingKey = Object.keys(PATTERN_IMAGES).find(key => combined.includes(key.toLowerCase()));
    const imagePath = mappingKey ? PATTERN_IMAGES[mappingKey] : `/images/${slugFor(product)}.png`;
    const match = imagePath.match(/^(.*)\.(png|webp|jpg|jpeg)$/i);
    if (!match || /^https?:\/\//i.test(imagePath)) return [imagePath];
    const base = match[1];
    return [...new Set([`${base}.png`, `${base}.webp`, `${base}.jpg`])];
  }
  function requestPhotoUrl(product) {
    const message = `Hi Vikas Sales, please share a photo of ${displayTitle(product)} (SKU: ${text(product.sku)}).`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }
  function showFallback() {
    imageNode.hidden = true;
    imageNode.removeAttribute('src');
    loadingNode.hidden = true;
    fallbackNode.hidden = false;
  }
  function tryImage(candidates, index, token) {
    if (token !== activeImageToken) return;
    if (index >= candidates.length) { showFallback(); return; }
    imageNode.hidden = true;
    loadingNode.hidden = false;
    imageNode.onload = () => {
      if (token !== activeImageToken) return;
      loadingNode.hidden = true;
      imageNode.hidden = false;
    };
    imageNode.onerror = () => tryImage(candidates, index + 1, token);
    imageNode.src = candidates[index];
  }
  function closeModal() {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tyre-modal-open');
    activeImageToken += 1;
    imageNode.onload = null;
    imageNode.onerror = null;
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  }
  function openModal(product, trigger) {
    if (!product) return;
    activeImageToken += 1;
    const token = activeImageToken;
    previousFocus = trigger || document.activeElement;
    const brand = productBrand(product);
    const name = text(product.name) || 'Product';
    const inStock = Number(product.stock_qty || 0) > 0;

    brandNode.textContent = brand;
    titleNode.textContent = displayTitle(product);
    sizeNode.textContent = name;
    stockNode.textContent = inStock ? '● IN STOCK' : '● OUT OF STOCK';
    stockNode.classList.toggle('is-in-stock', inStock);
    stockNode.classList.toggle('is-out-of-stock', !inStock);
    requestLink.href = requestPhotoUrl(product);
    fallbackNode.hidden = true;
    imageNode.hidden = true;
    imageNode.alt = `${displayTitle(product)} product image`;
    loadingNode.hidden = false;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tyre-modal-open');
    closeButton.focus();
    tryImage(imageCandidates(product), 0, token);
  }

  closeButton.addEventListener('click', closeModal);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  card.addEventListener('click', event => event.stopPropagation());
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });
  window.openTyreImage = openModal;
  window.closeTyreImage = closeModal;

  function addImageButtons() {
    const list = document.getElementById('productList');
    if (!list || typeof catalog === 'undefined') return;
    list.querySelectorAll(':scope > div').forEach(row => {
      if (row.querySelector('.view-img-btn')) return;
      const heading = row.querySelector('h3');
      const details = heading && heading.parentElement;
      if (!heading || !details) return;
      const skuLine = Array.from(details.querySelectorAll('p')).find(node => node.textContent.includes('SKU:'));
      const sku = skuLine ? skuLine.textContent.split('SKU:').pop().trim() : '';
      const product = catalog.find(item => String(item.sku) === sku);
      if (!product) return;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'view-img-btn';
      button.textContent = '👁 View';
      button.setAttribute('aria-label', `View image for ${displayTitle(product)}`);
      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        openModal(product, button);
      });
      details.appendChild(button);
    });
  }

  const productList = document.getElementById('productList');
  if (productList) {
    new MutationObserver(addImageButtons).observe(productList, { childList: true, subtree: true });
    addImageButtons();
  }
})();
