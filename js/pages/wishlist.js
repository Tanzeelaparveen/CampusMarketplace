/* ==========================================================================
   Student Wishlist Controller (Per-Student Isolated Storage)
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('wishlist');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#wishlistMain');
  if (!student) return;

  const grid = document.getElementById('wishlistGrid');

  function renderWishlist() {
    const wlMap = CMStorage.getWishlistsMap();
    const ids = wlMap[student.id] || [];
    const items = CMStorage.getProducts().filter(p => ids.includes(p.id) && p.verificationStatus === 'Verified');

    if (items.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div style="font-size:2.2rem;">🤍</div>
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart icon on any campus listing to save it here for quick buying later.</p>
          <a href="marketplace.html" class="btn btn-primary">Explore Marketplace</a>
        </div>
      `;
      return;
    }

    grid.innerHTML = items.map(p => `
      <article class="product-card">
        <div class="product-card-media">
          <a href="product.html?id=${encodeURIComponent(p.id)}">
            <img src="${CMUtils.escapeHTML((p.images && p.images[0]) || 'assets/images/books-1.jpg')}" alt="${CMUtils.escapeHTML(p.title)}">
          </a>
          <div class="product-card-badges">
            <span class="badge badge-success">✓ Verified</span>
            <span class="badge badge-neutral">${CMUtils.escapeHTML(p.condition)}</span>
          </div>
        </div>
        <div class="product-card-body">
          <span class="product-card-cat">${CMUtils.escapeHTML(p.category)}</span>
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="product-card-title">${CMUtils.escapeHTML(p.title)}</a>
          <div class="product-card-price-row">
            <span class="product-price">${CMUtils.formatINR(p.price)}</span>
            <span class="text-muted" style="font-size:0.78rem;">Seller: ${CMUtils.escapeHTML(p.sellerName)}</span>
          </div>
          <div class="product-card-actions" style="flex-wrap:wrap;">
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="btn btn-secondary btn-sm" style="flex:1;">Details</a>
            <a href="checkout.html?id=${encodeURIComponent(p.id)}" class="btn btn-primary btn-sm" style="flex:1;">Proceed to Buy</a>
            <button type="button" class="btn btn-ghost btn-sm text-danger" data-wl-remove="${CMUtils.escapeHTML(p.id)}">Remove</button>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-wl-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-wl-remove');
        const map = CMStorage.getWishlistsMap();
        map[student.id] = (map[student.id] || []).filter(id => id !== pid);
        CMStorage.saveWishlistsMap(map);
        CMUtils.showToast('Removed from your wishlist.', 'info');
        CMUI.renderHeader('wishlist');
        renderWishlist();
      });
    });
  }

  renderWishlist();
})();
