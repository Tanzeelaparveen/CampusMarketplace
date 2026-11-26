/* ==========================================================================
   Product Details Page Controller (Gallery, AI Report, Auth-Gated Actions)
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('marketplace');
  CMUI.renderFooter();

  const productId = CMUtils.getQueryParam('id');
  const container = document.getElementById('productDetailContainer');
  const student = CMAuth.getCurrentStudent();
  const products = CMStorage.getProducts();
  const product = products.find(p => p.id === productId);

  if (!product || (product.verificationStatus !== 'Verified' && (!student || product.sellerId !== student.id) && !CMAuth.getAdminSession())) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Product Not Found</h2>
        <p>This listing may have been removed or is not publicly available.</p>
        <a href="marketplace.html" class="btn btn-primary">Return to Marketplace</a>
      </div>
    `;
    return;
  }

  // Track Recently Viewed for logged-in student only
  if (student) {
    const rvMap = CMStorage.getRecentlyViewedMap();
    const list = (rvMap[student.id] || []).filter(id => id !== product.id);
    list.unshift(product.id);
    rvMap[student.id] = list.slice(0, 8);
    CMStorage.saveRecentlyViewedMap(rvMap);
  }

  const images = (product.images && product.images.length) ? product.images : ['assets/images/books-1.jpg'];
  const wlMap = CMStorage.getWishlistsMap();
  const isWishlisted = student ? (wlMap[student.id] || []).includes(product.id) : false;
  const isOwn = student && product.sellerId === student.id;
  const ai = product.aiReport || {};

  container.innerHTML = `
    <div class="product-detail-grid">
      <!-- Image Gallery -->
      <div>
        <div class="gallery-main">
          <img id="pdMainImg" src="${CMUtils.escapeHTML(images[0])}" alt="${CMUtils.escapeHTML(product.title)}">
        </div>
        <div class="gallery-thumbs" id="pdThumbs">
          ${images.map((src, i) => `
            <button type="button" class="gallery-thumb ${i === 0 ? 'active' : ''}" data-thumb-idx="${i}">
              <img src="${CMUtils.escapeHTML(src)}" alt="View ${i + 1}">
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Product Info & Actions -->
      <div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="badge badge-primary">${CMUtils.escapeHTML(product.category)}</span>
          <span class="badge badge-neutral">Condition: ${CMUtils.escapeHTML(product.condition)}</span>
          <span class="badge ${product.verificationStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">
            ✓ ${CMUtils.escapeHTML(product.verificationStatus)}
          </span>
        </div>

        <h1 style="font-size:1.75rem;font-weight:800;line-height:1.25;">${CMUtils.escapeHTML(product.title)}</h1>
        <div style="font-size:2rem;font-weight:800;color:var(--primary);margin:12px 0;">
          ${CMUtils.formatINR(product.price)}
        </div>

        <p class="text-secondary" style="font-size:0.96rem;line-height:1.65;margin-bottom:18px;">
          ${CMUtils.escapeHTML(product.description)}
        </p>

        <!-- Seller Card: Strictly hides seller name & personal details for Guests -->
        <div class="card" style="margin-bottom:18px;">
          <div class="card-body" style="padding:16px;">
            <div style="font-size:0.78rem;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-muted);font-weight:700;">Seller Information</div>
            ${student ? `
              <div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div>
                  <strong style="font-size:1rem;">${CMUtils.escapeHTML(product.sellerName)}</strong>
                  <div class="text-secondary" style="font-size:0.84rem;">
                    ${CMUtils.escapeHTML(product.sellerDept || 'Verified Campus Student')} &bull; ${CMUtils.escapeHTML(product.sellerYear || '')}
                  </div>
                </div>
                <span class="text-muted" style="font-size:0.8rem;">Listed on ${CMUtils.formatDate(product.createdAt)}</span>
              </div>
            ` : `
              <div style="margin-top:6px;">
                <strong>Verified Campus Student Seller</strong>
                <p class="text-secondary" style="font-size:0.84rem;margin-top:2px;">
                  Listed on ${CMUtils.formatDate(product.createdAt)}. <a href="login.html" class="text-primary-brand" style="font-weight:700;">Sign in</a> to view seller details, chat, or buy.
                </p>
              </div>
            `}
          </div>
        </div>

        <!-- Primary Action Buttons -->
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          ${isOwn ? `
            <a href="sell.html?edit=${encodeURIComponent(product.id)}" class="btn btn-primary btn-lg" style="flex:1;">Edit My Listing</a>
          ` : `
            <button type="button" class="btn btn-primary btn-lg" id="pdBuyBtn" style="flex:1;">Buy Now (${CMUtils.formatINR(product.price)})</button>
          `}
          <button type="button" class="btn btn-secondary btn-lg" id="pdWishlistBtn">
            ${isWishlisted ? '❤️ Wishlisted' : '🤍 Add to Wishlist'}
          </button>
        </div>

        ${!isOwn ? `
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline-primary" id="pdChatBtn" style="flex:1;">💬 Chat with Seller</button>
            <button type="button" class="btn btn-outline-primary" id="pdCallBtn">📞 Call Seller (Sim)</button>
            <button type="button" class="btn btn-ghost text-danger" id="pdReportBtn">🚩 Report Product</button>
          </div>
        ` : ''}

        <!-- Simulated AI Verification Report -->
        <div class="ai-report-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong style="font-size:0.9rem;">🤖 Simulated AI Verification Summary</strong>
            <span class="badge badge-primary">Confidence: ${ai.score || 94}%</span>
          </div>
          <p class="text-secondary" style="font-size:0.84rem;margin-top:6px;">
            ${CMUtils.escapeHTML(ai.summary || 'Complete product details and 3 images verified.')}
          </p>
          ${ai.priceRange ? `<div style="font-size:0.82rem;margin-top:6px;"><strong>Recommended Price Range:</strong> ${CMUtils.escapeHTML(ai.priceRange)}</div>` : ''}
          <div class="text-muted" style="font-size:0.74rem;margin-top:6px;">Frontend AI Simulation &bull; All transactions in ₹ INR</div>
        </div>
      </div>
    </div>
  `;

  // Gallery thumbnail click
  const mainImg = document.getElementById('pdMainImg');
  document.getElementById('pdThumbs').addEventListener('click', function (e) {
    const btn = e.target.closest('[data-thumb-idx]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-thumb-idx'));
    mainImg.src = images[idx];
    document.querySelectorAll('.gallery-thumb').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });

  // Action handlers with strict auth enforcement
  document.getElementById('pdBuyBtn')?.addEventListener('click', () => {
    if (!CMAuth.getCurrentStudent()) {
      CMUtils.showLoginRequiredModal('purchase this product');
      return;
    }
    window.location.href = `checkout.html?id=${encodeURIComponent(product.id)}`;
  });

  document.getElementById('pdWishlistBtn')?.addEventListener('click', function () {
    const activeStudent = CMAuth.getCurrentStudent();
    if (!activeStudent) {
      CMUtils.showLoginRequiredModal('add items to your wishlist');
      return;
    }
    const map = CMStorage.getWishlistsMap();
    const list = map[activeStudent.id] || [];
    const exists = list.includes(product.id);
    map[activeStudent.id] = exists ? list.filter(id => id !== product.id) : [...list, product.id];
    CMStorage.saveWishlistsMap(map);
    this.textContent = !exists ? '❤️ Wishlisted' : '🤍 Add to Wishlist';
    CMUtils.showToast(!exists ? 'Saved to your wishlist!' : 'Removed from wishlist.', !exists ? 'success' : 'info');
    CMUI.renderHeader('marketplace');
  });

  document.getElementById('pdChatBtn')?.addEventListener('click', () => {
    if (!CMAuth.getCurrentStudent()) {
      CMUtils.showLoginRequiredModal('chat with the seller');
      return;
    }
    window.location.href = `chat.html?with=${encodeURIComponent(product.sellerId)}&product=${encodeURIComponent(product.id)}`;
  });

  document.getElementById('pdCallBtn')?.addEventListener('click', () => {
    if (!CMAuth.getCurrentStudent()) {
      CMUtils.showLoginRequiredModal('call the seller');
      return;
    }
    window.location.href = `chat.html?with=${encodeURIComponent(product.sellerId)}&product=${encodeURIComponent(product.id)}&call=1`;
  });

  document.getElementById('pdReportBtn')?.addEventListener('click', () => {
    CMUI.openReportModal(product.id);
  });

  // Related products
  const related = products
    .filter(p => p.verificationStatus === 'Verified' && p.id !== product.id)
    .slice(0, 4);
  const relGrid = document.getElementById('relatedProductsGrid');
  relGrid.innerHTML = related.map(CMUI.renderProductCard).join('');
  CMUI.bindProductCardActions(relGrid);
})();
