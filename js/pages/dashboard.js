/* ==========================================================================
   Personalized Student Dashboard Controller
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('dashboard');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#dashboardMain');
  if (!student) return;

  const products = CMStorage.getProducts();
  const myListings = products.filter(p => p.sellerId === student.id);
  const orders = CMStorage.getOrders();
  const myOrders = orders.filter(o => o.buyerId === student.id || o.sellerId === student.id);
  const wlIds = (CMStorage.getWishlistsMap()[student.id] || []);
  const wlProducts = products.filter(p => wlIds.includes(p.id) && p.verificationStatus === 'Verified');
  const notifications = CMStorage.getNotifications().filter(n => n.userId === student.id);
  const unreadNotifs = notifications.filter(n => !n.read).length;
  const messages = CMStorage.getMessages().filter(m => m.senderId === student.id || m.receiverId === student.id);

  // Welcome Hero
  document.getElementById('dashHero').innerHTML = `
    <div>
      <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;margin-bottom:8px;">
        ✓ Verified Student Account
      </span>
      <h1 style="font-size:1.85rem;font-weight:800;">Welcome, ${CMUtils.escapeHTML(student.fullName)}!</h1>
      <p style="opacity:0.9;margin-top:4px;font-size:0.95rem;">
        ${CMUtils.escapeHTML(student.department)} &bull; ${CMUtils.escapeHTML(student.yearOfStudy)} &bull; ID: ${CMUtils.escapeHTML(student.studentId)}
      </p>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <a href="marketplace.html" class="btn" style="background:#fff;color:var(--primary);">Browse / Buy</a>
      <a href="sell.html" class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.35);">+ Sell Product</a>
      <a href="profile.html" class="btn" style="background:rgba(15,23,42,0.25);color:#fff;">Account Settings</a>
      <button type="button" class="btn btn-danger" id="dashLogoutBtn">Logout</button>
    </div>
  `;

  document.getElementById('dashLogoutBtn').addEventListener('click', () => CMAuth.logoutStudent('index.html'));

  // KPIs
  document.getElementById('dashKpis').innerHTML = `
    <a href="sell.html" class="kpi-card">
      <span>My Listings</span>
      <strong>${myListings.length}</strong>
      <small class="text-muted">${myListings.filter(l => l.verificationStatus === 'Verified').length} verified</small>
    </a>
    <a href="orders.html" class="kpi-card">
      <span>My Orders</span>
      <strong>${myOrders.length}</strong>
      <small class="text-muted">Purchases &amp; sales</small>
    </a>
    <a href="wishlist.html" class="kpi-card">
      <span>My Wishlist</span>
      <strong>${wlProducts.length}</strong>
      <small class="text-muted">Saved items</small>
    </a>
    <a href="chat.html" class="kpi-card">
      <span>Messages</span>
      <strong>${messages.length}</strong>
      <small class="text-muted">Campus chats</small>
    </a>
    <div class="kpi-card">
      <span>Unread Notifications</span>
      <strong>${unreadNotifs}</strong>
      <small class="text-muted">${notifications.length} total alerts</small>
    </div>
  `;

  // Profile Card
  const initials = student.fullName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  document.getElementById('dashProfileCard').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
      <h3>My Profile</h3>
      <a href="profile.html" class="btn btn-outline-primary btn-sm">Edit Profile</a>
    </div>
    <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
      <div class="avatar-circle" style="width:62px;height:62px;font-size:1.3rem;">
        ${student.avatar ? `<img src="${student.avatar}" alt="Avatar">` : CMUtils.escapeHTML(initials)}
      </div>
      <div>
        <h4 style="font-size:1.1rem;">${CMUtils.escapeHTML(student.fullName)}</h4>
        <div class="text-secondary" style="font-size:0.88rem;">${CMUtils.escapeHTML(student.email)}</div>
        <span class="badge badge-success" style="margin-top:4px;">Status: ${CMUtils.escapeHTML(student.status)}</span>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;font-size:0.88rem;background:var(--bg-subtle);padding:14px;border-radius:var(--radius-md);">
      <div><span class="text-muted">Student ID:</span><br><strong>${CMUtils.escapeHTML(student.studentId)}</strong></div>
      <div><span class="text-muted">Phone:</span><br><strong>${CMUtils.escapeHTML(student.phone)}</strong></div>
      <div><span class="text-muted">Department:</span><br><strong>${CMUtils.escapeHTML(student.department)}</strong></div>
      <div><span class="text-muted">Year:</span><br><strong>${CMUtils.escapeHTML(student.yearOfStudy)}</strong></div>
    </div>
  `;

  // Notifications & Messages Card
  document.getElementById('dashActivityCard').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3>Notifications &amp; Messages</h3>
      <a href="chat.html" class="btn btn-outline-primary btn-sm">Open Chat</a>
    </div>
    ${notifications.length === 0
      ? `<p class="text-muted" style="font-size:0.9rem;">No notifications yet. Activity updates will appear here.</p>`
      : `<div style="display:flex;flex-direction:column;gap:10px;">
          ${notifications.slice(0, 4).map(n => `
            <a href="${CMUtils.escapeHTML(n.link || 'dashboard.html')}" style="display:block;padding:10px 12px;border-radius:var(--radius-md);background:${n.read ? 'var(--bg-subtle)' : 'var(--primary-soft)'};border:1px solid var(--border-color);">
              <div style="font-size:0.85rem;font-weight:700;">${CMUtils.escapeHTML(n.title)}</div>
              <div style="font-size:0.8rem;color:var(--text-secondary);">${CMUtils.escapeHTML(n.message)}</div>
            </a>
          `).join('')}
        </div>`
    }
  `;

  // My Listings Preview
  document.getElementById('dashListingsPreview').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3>My Listings</h3>
      <a href="sell.html" class="btn btn-primary btn-sm">+ Add New</a>
    </div>
    ${myListings.length === 0
      ? `<p class="text-secondary" style="font-size:0.9rem;">You haven't listed any products yet. <a href="sell.html" class="text-primary-brand" style="font-weight:700;">Sell an item now</a>.</p>`
      : `<div style="display:flex;flex-direction:column;gap:10px;">
          ${myListings.slice(0, 4).map(item => {
            const stCls = item.verificationStatus === 'Verified' ? 'badge-success' : item.verificationStatus === 'Rejected' ? 'badge-danger' : 'badge-warning';
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px;border:1px solid var(--border-color);border-radius:var(--radius-md);">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <img src="${CMUtils.escapeHTML((item.images && item.images[0]) || 'assets/images/books-1.jpg')}" alt="" style="width:44px;height:44px;border-radius:6px;object-fit:cover;">
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CMUtils.escapeHTML(item.title)}</div>
                    <div style="font-size:0.82rem;color:var(--text-secondary);">${CMUtils.formatINR(item.price)} &bull; ${CMUtils.escapeHTML(item.category)}</div>
                  </div>
                </div>
                <span class="badge ${stCls}">${CMUtils.escapeHTML(item.verificationStatus)}</span>
              </div>
            `;
          }).join('')}
        </div>`
    }
  `;

  // My Orders Preview
  document.getElementById('dashOrdersPreview').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3>My Recent Orders</h3>
      <a href="orders.html" class="btn btn-outline-primary btn-sm">Track All →</a>
    </div>
    ${myOrders.length === 0
      ? `<p class="text-secondary" style="font-size:0.9rem;">No orders placed yet. <a href="marketplace.html" class="text-primary-brand" style="font-weight:700;">Explore the marketplace</a>.</p>`
      : `<div style="display:flex;flex-direction:column;gap:10px;">
          ${myOrders.slice(0, 4).map(o => `
            <a href="orders.html" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px;border:1px solid var(--border-color);border-radius:var(--radius-md);">
              <div>
                <div style="font-weight:700;font-size:0.86rem;">${CMUtils.escapeHTML(o.orderId)} &bull; ${CMUtils.escapeHTML(o.productTitle)}</div>
                <div style="font-size:0.8rem;color:var(--text-secondary);">${CMUtils.formatINR(o.totalAmount)} &bull; ${o.buyerId === student.id ? 'Bought' : 'Sold'}</div>
              </div>
              <span class="badge badge-primary">${CMUtils.escapeHTML(o.orderStatus)}</span>
            </a>
          `).join('')}
        </div>`
    }
  `;

  // Wishlist Preview
  const wlGrid = document.getElementById('dashWishlistGrid');
  if (wlProducts.length === 0) {
    wlGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>Your wishlist is empty. Save products while browsing to compare them later.</p><a href="marketplace.html" class="btn btn-primary btn-sm">Browse Marketplace</a></div>`;
  } else {
    wlGrid.innerHTML = wlProducts.slice(0, 4).map(CMUI.renderProductCard).join('');
    CMUI.bindProductCardActions(wlGrid);
  }

  // Recently Viewed
  const recentIds = (CMStorage.getRecentlyViewedMap()[student.id] || []);
  const recentItems = recentIds
    .map(id => products.find(p => p.id === id && p.verificationStatus === 'Verified'))
    .filter(Boolean)
    .slice(0, 4);

  const recentGrid = document.getElementById('dashRecentGrid');
  if (recentItems.length === 0) {
    recentGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>Products you open and inspect will appear here for quick access.</p></div>`;
  } else {
    recentGrid.innerHTML = recentItems.map(CMUI.renderProductCard).join('');
    CMUI.bindProductCardActions(recentGrid);
  }

  // Recommended Products (verified items from other sellers)
  const recItems = products
    .filter(p => p.verificationStatus === 'Verified' && p.sellerId !== student.id)
    .slice(0, 4);
  const recGrid = document.getElementById('dashRecommendedGrid');
  recGrid.innerHTML = recItems.map(CMUI.renderProductCard).join('');
  CMUI.bindProductCardActions(recGrid);
})();
