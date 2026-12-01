/* Vikas Sales — lazy product/pattern image preview.
 * Upload one image per pattern/model under /images/tyres/<brand>/<pattern>.webp.
 * JPG/JPEG/PNG are also detected as fallbacks.
 */
(() => {
  'use strict';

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
        <p class="tyre-modal-description"></p>
      </header>
      <div class="tyre-modal-img-wrap" aria-live="polite">
        <div class="tyre-modal-loading"><span class="tyre-modal-spinner" aria-hidden="true"></span><span>Loading image…</span></div>
        <img class="tyre-modal-img" alt="" decoding="async" />
        <p class="tyre-modal-zoom-hint" hidden>Tap or double-click the image to zoom in. Tap again to zoom out.</p>
        <div class="tyre-modal-fallback" hidden>
          <span class="tyre-modal-camera" aria-hidden="true">📷</span>
          <strong>Image coming soon</strong>
          <p>We haven't added a photo of this pattern yet.</p>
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
  const descriptionNode = modal.querySelector('.tyre-modal-description');
  const imageWrap = modal.querySelector('.tyre-modal-img-wrap');
  const zoomHint = modal.querySelector('.tyre-modal-zoom-hint');
  const imageNode = modal.querySelector('.tyre-modal-img');
  const loadingNode = modal.querySelector('.tyre-modal-loading');
  const fallbackNode = modal.querySelector('.tyre-modal-fallback');
  const requestLink = modal.querySelector('.tyre-modal-request');

  const clean = value => String(value == null ? '' : value).trim();
  const slug = value => clean(value).toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  function productBrand(product) {
    return clean(product.segment) || clean(product.brand) || 'Product';
  }

  function brandFolder(product) {
    const brand = productBrand(product).toLowerCase();
    if (brand.includes('apollo')) return 'apollo';
    if (brand.includes('drf') || brand.includes('rider maxx')) return 'drf-rider-maxx';
    return slug(brand) || 'other';
  }

  function displayTitle(product) {
    const brand = productBrand(product);
    const name = clean(product.name) || 'Product';
    return name.toLowerCase().startsWith(brand.toLowerCase() + ' ') ? name : brand + ' ' + name;
  }

  function apolloPattern(name) {
    let model = clean(name);
    // Remove tyre size formats, including scooter, motorcycle and commercial sizes.
    model = model
      .replace(/\b\d{2,3}\s*\/\s*\d{2,3}\s*[A-Z]\b/gi, ' ')
      .replace(/\b\d{2,3}\s*\/\s*\d{2,3}\s*(?:(?:-|R|ZR)\s*\d{2,3})?\b/gi, ' ')
      .replace(/\b\d{1,2}(?:\.\d{1,2})?\s*[-x×]\s*\d{1,2}(?:\.\d{1,2})?\b/gi, ' ')
      .replace(/\b\d{2,3}\s*[dD]\s*\d{2}\b/g, ' ')
      .replace(/\b\d{2,3}\s*R\s*\d{2}\b/gi, ' ')
      .replace(/\b\d{2,3}\s*[A-Z]\b/gi, ' ')
      .replace(/\b\d+\s*PR\b/gi, ' ')
      .replace(/\b(?:NA\s*)?\d{3}\b/gi, ' ')
      .replace(/\b(?:APOLLO|LT|TL|TT|TUBELESS|TUBE\s*TYPE)\b/gi, ' ')
      .replace(/\b(?:ZR|R)\s*\d{2}\b/gi, ' ')
      .replace(/\(\s*APOLLO\s*\)/gi, ' ')
      .replace(/\s*-\s*D\.?\s*$/i, ' ')
      .replace(/\s+/g, ' ').trim();
    return slug(model);
  }

  function patternSlug(product) {
    const brand = brandFolder(product);
    const name = clean(product.name);

    if (brand === 'drf-rider-maxx') {
      // DRF catalogue entries are tubes/flaps; their valve designation identifies
      // the shared product pattern better than the tyre-size string.
      const valve = name.match(/\((TR\s*\d+[A-Z]?|V1\s*-?\s*\d+(?:\s*-\s*\d+)?|JS\s*\d+|TRJ\s*\d+[A-Z0-9]*|Kolos\s*\d+\s*bend)\)/i);
      if (valve) return slug(valve[1].replace(/\s+/g, ''));
      if (/\bflap\b/i.test(name)) return 'flap';
      return slug(name.replace(/\b(?:tube|new|reg\.?|regular|heavy duty|super heavy duty|normal duty|exp\.)\b/gi, ' '));
    }

    return apolloPattern(name) || slug(name);
  }

  function imageCandidates(product) {
    // Optional future per-product image URL fields take precedence.
    const explicit = clean(product.image_url || product.imageUrl || product.image);
    const base = '/images/tyres/' + brandFolder(product) + '/' + patternSlug(product);
    const fallbacks = [base + '.webp', base + '.jpg', base + '.jpeg', base + '.png'];
    return explicit ? [explicit, ...fallbacks] : fallbacks;
  }

  function productDescription(product) {
    const supplied = clean(product.description || product.short_description || product.details);
    if (supplied) return supplied;
    const category = clean(product.category_name || product.category || product.product_type);
    const categoryText = category ? category.toLowerCase() : 'product';
    return 'A ' + productBrand(product) + ' ' + categoryText +
      ' listed in the Vikas Sales wholesale catalogue. Contact our team to confirm vehicle fitment and current availability.';
  }

  function setZoom(zoomed) {
    imageWrap.classList.toggle('is-zoomed', Boolean(zoomed));
    zoomHint.textContent = zoomed
      ? 'Zoomed in · Tap or double-click again to zoom out.'
      : 'Tap or double-click the image to zoom in.';
  }

  function toggleZoom() {
    if (imageNode.hidden || !imageNode.getAttribute('src')) return;
    setZoom(!imageWrap.classList.contains('is-zoomed'));
  }

  function requestPhotoUrl(product) {
    const message = 'Hi Vikas Sales, please share a photo of ' + displayTitle(product) +
      ' (SKU: ' + clean(product.sku) + ').';
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  function showFallback() {
    imageNode.hidden = true;
    imageNode.removeAttribute('src');
    setZoom(false);
    zoomHint.hidden = true;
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
      zoomHint.hidden = false;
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
    const name = clean(product.name) || 'Product';
    const inStock = Number(product.stock_qty || 0) > 0;

    brandNode.textContent = brand;
    titleNode.textContent = displayTitle(product);
    descriptionNode.textContent = productDescription(product);
    sizeNode.textContent = name;
    stockNode.textContent = inStock ? '● IN STOCK' : '● OUT OF STOCK';
    stockNode.classList.toggle('is-in-stock', inStock);
    stockNode.classList.toggle('is-out-of-stock', !inStock);
    requestLink.href = requestPhotoUrl(product);
    fallbackNode.hidden = true;
    setZoom(false);
    zoomHint.hidden = true;
    imageNode.hidden = true;
    imageNode.alt = displayTitle(product) + ' tread / product image';
    // The image is hidden until onload; lazy loading can defer hidden images forever.
    // Start the request immediately so onload/onerror can reveal the image or fallback.
    imageNode.loading = 'eager';
    imageNode.removeAttribute('src');
    loadingNode.hidden = false;

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tyre-modal-open');
    closeButton.focus();
    // The image request starts only after the customer taps a product name.
    tryImage(imageCandidates(product), 0, token);
  }

  imageNode.addEventListener('click', toggleZoom);
  imageNode.addEventListener('dblclick', event => { event.preventDefault(); toggleZoom(); });
  closeButton.addEventListener('click', closeModal);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  card.addEventListener('click', event => event.stopPropagation());
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  // Event delegation keeps the clickable product name working for every rendered product,
  // including search results, stock filters, and products loaded by "Load More".
  const productList = document.getElementById('productList');
  if (productList) {
    productList.addEventListener('click', event => {
      const button = event.target.closest('.product-name-trigger[data-view-sku]');
      if (!button || !productList.contains(button)) return;
      event.preventDefault();
      event.stopPropagation();
      const sku = button.getAttribute('data-view-sku');
      const product = catalog.find(item => String(item.sku) === sku);
      if (product) openModal(product, button);
    });
  }

  window.openTyreImage = openModal;
  window.closeTyreImage = closeModal;
})();
