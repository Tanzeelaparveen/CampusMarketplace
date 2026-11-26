/* ==========================================================================
   Campus Marketplace — Reusable UI Components (Header, Footer, Cards, Map)
   ========================================================================== */

(function (window) {
  'use strict';

  const CMUI = {};

  /**
   * Render consistent Header & Navigation across all public/student pages.
   * Strictly enforces Guest vs Logged-in Student rules (zero student names in Guest mode).
   */
  CMUI.renderHeader = function (activePage) {
    const mount = document.getElementById('siteHeader');
    if (!mount) return;

    const student = CMAuth.getCurrentStudent();
    const searchVal = CMUtils.getQueryParam('q');

    let unreadNotifs = 0;
    let wishlistCount = 0;
    let unreadMsgs = 0;

    if (student) {
      unreadNotifs = CMStorage.getNotifications().filter(n => n.userId === student.id && !n.read).length;
      const wlMap = CMStorage.getWishlistsMap();
      wishlistCount = (wlMap[student.id] || []).length;
      unreadMsgs = CMStorage.getMessages().filter(m => m.receiverId === student.id).length;
    }

    const guestActions = `
      <a href="admin-login.html" class="btn btn-ghost btn-sm" title="Separate Administrator Portal">Admin Portal</a>
      <a href="login.html" class="btn btn-outline-primary btn-sm">Login</a>
      <a href="register.html" class="btn btn-primary btn-sm">Register</a>
    `;

    const initials = student
      ? student.fullName.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()
      : '';

    const studentActions = student ? `
      <a href="wishlist.html" class="icon-btn" title="My Wishlist" aria-label="My Wishlist">
        <span>❤️</span>
        ${wishlistCount > 0 ? `<span class="badge-count">${wishlistCount}</span>` : ''}
      </a>
      <a href="chat.html" class="icon-btn" title="Messages" aria-label="Messages">
        <span>💬</span>
        ${unreadMsgs > 0 ? `<span class="badge-count" style="background:var(--primary);">${unreadMsgs > 9 ? '9+' : unreadMsgs}</span>` : ''}
      </a>
      <div class="notif-wrapper">
        <button type="button" class="icon-btn" id="cmNotifToggleBtn" title="Notifications" aria-label="Notifications">
          <span>🔔</span>
          ${unreadNotifs > 0 ? `<span class="badge-count" id="cmNotifBadge">${unreadNotifs}</span>` : ''}
        </button>
        <div class="notif-panel hidden" id="cmNotifPanel"></div>
      </div>
      <a href="dashboard.html" class="student-pill" title="Student Dashboard">
        <span class="avatar-circle">
          ${student.avatar ? `<img src="${student.avatar}" alt="Profile">` : CMUtils.escapeHTML(initials)}
        </span>
        <span class="student-pill-name">${CMUtils.escapeHTML(student.fullName)}</span>
      </a>
      <button type="button" class="btn btn-ghost btn-sm" id="cmHeaderLogoutBtn">Logout</button>
    ` : '';

    mount.innerHTML = `
      <header class="site-header">
        <div class="container header-inner">
          <a href="index.html" class="brand-logo">
            <div class="brand-mark">CM</div>
            <div>
              <span>Campus Marketplace</span>
              <span class="brand-sub">${student ? 'Verified Student Hub' : 'College Exchange'}</span>
            </div>
          </a>

          <form class="header-search" id="cmHeaderSearchForm">
            <span class="search-icon">🔍</span>
            <input type="text" id="cmHeaderSearchInput" placeholder="Search textbooks, calculators, headphones..." value="${CMUtils.escapeHTML(searchVal)}" aria-label="Search products">
            <button type="button" class="voice-btn" id="cmHeaderVoiceBtn" title="Voice Search">🎙️</button>
            <button type="submit" class="search-submit-btn" title="Search">→</button>
          </form>

          <nav class="nav-links" aria-label="Primary Navigation">
            <a href="index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Home</a>
            <a href="marketplace.html" class="nav-link ${activePage === 'marketplace' ? 'active' : ''}">Buy</a>
            <a href="sell.html" class="nav-link ${activePage === 'sell' ? 'active' : ''}" data-auth-link="sell a product">Sell</a>
            ${student ? `
              <a href="dashboard.html" class="nav-link ${activePage === 'dashboard' ? 'active' : ''}">Dashboard</a>
              <a href="orders.html" class="nav-link ${activePage === 'orders' ? 'active' : ''}">Orders</a>
            ` : ''}
          </nav>

          <div class="nav-actions">
            ${student ? studentActions : guestActions}
            <button type="button" class="mobile-menu-toggle" id="cmMobileMenuBtn" aria-label="Toggle Menu">☰</button>
          </div>
        </div>
      </header>

      <div class="mobile-drawer" id="cmMobileDrawer">
        <form style="display:flex;gap:8px;margin-bottom:12px;" id="cmMobileSearchForm">
          <input type="text" class="form-control" id="cmMobileSearchInput" placeholder="Search products..." value="${CMUtils.escapeHTML(searchVal)}">
          <button type="submit" class="btn btn-primary btn-sm">Go</button>
        </form>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <a href="index.html" class="nav-link">Home</a>
          <a href="marketplace.html" class="nav-link">Buy / Browse Marketplace</a>
          <a href="sell.html" class="nav-link" data-auth-link="sell a product">Sell Product</a>
          ${student ? `
            <a href="dashboard.html" class="nav-link">Student Dashboard</a>
            <a href="wishlist.html" class="nav-link">My Wishlist (${wishlistCount})</a>
            <a href="orders.html" class="nav-link">My Orders &amp; Returns</a>
            <a href="chat.html" class="nav-link">Messages</a>
            <a href="profile.html" class="nav-link">My Profile (${CMUtils.escapeHTML(student.fullName)})</a>
            <button type="button" class="btn btn-danger btn-sm" id="cmMobileLogoutBtn" style="margin-top:6px;">Logout</button>
          ` : `
            <a href="login.html" class="nav-link">Student Login</a>
            <a href="register.html" class="nav-link">Student Register</a>
            <a href="admin-login.html" class="nav-link">Admin Portal</a>
          `}
        </div>
      </div>
    `;

    // Bind Header Search
    const searchForm = document.getElementById('cmHeaderSearchForm');
    const searchInput = document.getElementById('cmHeaderSearchInput');
    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const q = searchInput.value.trim();
        window.location.href = `marketplace.html${q ? '?q=' + encodeURIComponent(q) : ''}`;
      });
      CMUtils.bindVoiceSearch(document.getElementById('cmHeaderVoiceBtn'), searchInput, function (transcript) {
        window.location.href = `marketplace.html?q=${encodeURIComponent(transcript)}`;
      });
    }

    const mobileSearchForm = document.getElementById('cmMobileSearchForm');
    if (mobileSearchForm) {
      mobileSearchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const q = document.getElementById('cmMobileSearchInput').value.trim();
        window.location.href = `marketplace.html${q ? '?q=' + encodeURIComponent(q) : ''}`;
      });
    }

    // Mobile drawer toggle
    const mobileBtn = document.getElementById('cmMobileMenuBtn');
    const mobileDrawer = document.getElementById('cmMobileDrawer');
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener('click', () => mobileDrawer.classList.toggle('open'));
    }

    // Guest guard on Sell link
    mount.querySelectorAll('[data-auth-link]').forEach(link => {
      link.addEventListener('click', function (e) {
        if (!CMAuth.getCurrentStudent()) {
          e.preventDefault();
          CMUtils.showLoginRequiredModal(link.getAttribute('data-auth-link'));
        }
      });
    });

    // Logout buttons
    const logoutBtn = document.getElementById('cmHeaderLogoutBtn');
    const mobileLogoutBtn = document.getElementById('cmMobileLogoutBtn');
    [logoutBtn, mobileLogoutBtn].forEach(btn => {
      if (btn) btn.addEventListener('click', () => CMAuth.logoutStudent('index.html'));
    });

    // Notification Panel toggle & actions
    if (student) {
      const notifBtn = document.getElementById('cmNotifToggleBtn');
      const notifPanel = document.getElementById('cmNotifPanel');
      if (notifBtn && notifPanel) {
        notifBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          notifPanel.classList.toggle('hidden');
          if (!notifPanel.classList.contains('hidden')) {
            CMUI.renderNotificationPanel(student.id);
          }
        });
        document.addEventListener('click', function (e) {
          if (!notifPanel.contains(e.target) && e.target !== notifBtn) {
            notifPanel.classList.add('hidden');
          }
        });
      }
    }
  };

  /**
   * Render Notification Dropdown Panel (FR10)
   */
  CMUI.renderNotificationPanel = function (studentId) {
    const panel = document.getElementById('cmNotifPanel');
    if (!panel) return;
    const all = CMStorage.getNotifications();
    const mine = all.filter(n => n.userId === studentId);
    const unread = mine.filter(n => !n.read).length;

    panel.innerHTML = `
      <div class="notif-panel-header">
        <h4>Notifications ${unread > 0 ? `(${unread})` : ''}</h4>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-ghost btn-sm" id="cmMarkAllReadBtn">Mark read</button>
          <button type="button" class="btn btn-ghost btn-sm text-danger" id="cmClearNotifsBtn">Clear</button>
        </div>
      </div>
      <div class="notif-list">
        ${mine.length === 0
          ? `<div style="padding:28px 16px;text-align:center;color:var(--text-muted);font-size:0.88rem;">No notifications yet.</div>`
          : mine.slice(0, 20).map(n => `
            <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${n.id}" data-notif-link="${CMUtils.escapeHTML(n.link || 'dashboard.html')}">
              <span class="notif-dot"></span>
              <div style="flex:1;">
                <div style="font-size:0.85rem;font-weight:700;">${CMUtils.escapeHTML(n.title)}</div>
                <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px;">${CMUtils.escapeHTML(n.message)}</div>
                <div style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;">${CMUtils.formatDate(n.createdAt, true)}</div>
              </div>
            </div>
          `).join('')}
      </div>
    `;

    panel.querySelector('#cmMarkAllReadBtn')?.addEventListener('click', () => {
      const updated = CMStorage.getNotifications().map(n => n.userId === studentId ? { ...n, read: true } : n);
      CMStorage.saveNotifications(updated);
      CMUI.renderHeader(document.body.dataset.page || '');
      CMUI.renderNotificationPanel(studentId);
    });

    panel.querySelector('#cmClearNotifsBtn')?.addEventListener('click', () => {
      const updated = CMStorage.getNotifications().filter(n => n.userId !== studentId);
      CMStorage.saveNotifications(updated);
      CMUI.renderHeader(document.body.dataset.page || '');
      CMUI.renderNotificationPanel(studentId);
    });

    panel.querySelectorAll('.notif-item').forEach(item => {
      item.addEventListener('click', () => {
        const nid = item.getAttribute('data-notif-id');
        const link = item.getAttribute('data-notif-link');
        const updated = CMStorage.getNotifications().map(n => n.id === nid ? { ...n, read: true } : n);
        CMStorage.saveNotifications(updated);
        window.location.href = link;
      });
    });
  };

  /**
   * Render Consistent Footer
   */
  CMUI.renderFooter = function () {
    const mount = document.getElementById('siteFooter');
    if (!mount) return;
    mount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <div class="brand-logo" style="color:#fff;">
                <div class="brand-mark">CM</div>
                <span>Campus Marketplace</span>
              </div>
              <p>A safe, student-verified college exchange platform for buying and selling textbooks, electronics, stationery, and campus essentials in Indian Rupees (₹).</p>
            </div>
            <div class="footer-col">
              <h4>Marketplace</h4>
              <ul>
                <li><a href="index.html">Homepage</a></li>
                <li><a href="marketplace.html">Browse Products</a></li>
                <li><a href="sell.html" data-footer-auth="sell a product">Sell an Item</a></li>
                <li><a href="marketplace.html?cat=Books">Engineering Books</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Student Account</h4>
              <ul>
                <li><a href="login.html">Student Login</a></li>
                <li><a href="register.html">Student Registration</a></li>
                <li><a href="dashboard.html" data-footer-auth="view your dashboard">Student Dashboard</a></li>
                <li><a href="orders.html" data-footer-auth="track your orders">Order Tracking &amp; Returns</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Safety &amp; Administration</h4>
              <ul>
                <li><a href="admin-login.html">Admin Portal Login</a></li>
                <li><span>Simulated College OTP</span></li>
                <li><span>Campus Pickup Hubs</span></li>
                <li><span>Currency: Indian Rupees (₹)</span></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>&copy; 2026 Campus Marketplace. Frontend Academic Project Demonstration.</span>
            <span>All prices in Indian Rupees (₹) &bull; Simulated UPI &amp; AI Verification</span>
          </div>
        </div>
      </footer>
    `;

    mount.querySelectorAll('[data-footer-auth]').forEach(a => {
      a.addEventListener('click', function (e) {
        if (!CMAuth.getCurrentStudent()) {
          e.preventDefault();
          CMUtils.showLoginRequiredModal(a.getAttribute('data-footer-auth'));
        }
      });
    });
  };

  /**
   * Render Reusable Product Card
   * Strictly hides seller personal details when guest is browsing.
   */
  CMUI.renderProductCard = function (product) {
    const student = CMAuth.getCurrentStudent();
    const wlMap = CMStorage.getWishlistsMap();
    const isWishlisted = student ? (wlMap[student.id] || []).includes(product.id) : false;
    const isOwn = student && product.sellerId === student.id;
    const thumb = (product.images && product.images[0]) || 'assets/images/books-1.jpg';

    return `
      <article class="product-card" data-product-id="${CMUtils.escapeHTML(product.id)}">
        <div class="product-card-media">
          <a href="product.html?id=${encodeURIComponent(product.id)}">
            <img src="${CMUtils.escapeHTML(thumb)}" alt="${CMUtils.escapeHTML(product.title)}">
          </a>
          <div class="product-card-badges">
            <span class="badge badge-success">✓ Verified</span>
            <span class="badge badge-neutral">${CMUtils.escapeHTML(product.condition)}</span>
          </div>
          <button type="button" class="wishlist-fab ${isWishlisted ? 'active' : ''}" data-action="wishlist" data-id="${CMUtils.escapeHTML(product.id)}" title="${isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}">
            ${isWishlisted ? '❤️' : '🤍'}
          </button>
        </div>
        <div class="product-card-body">
          <span class="product-card-cat">${CMUtils.escapeHTML(product.category)}</span>
          <a href="product.html?id=${encodeURIComponent(product.id)}" class="product-card-title">${CMUtils.escapeHTML(product.title)}</a>
          <p class="product-card-desc">${CMUtils.escapeHTML(product.description)}</p>
          <div class="product-card-price-row">
            <span class="product-price">${CMUtils.formatINR(product.price)}</span>
            <span class="text-muted" style="font-size:0.78rem;">
              ${student ? (isOwn ? 'Your Listing' : `Seller: ${CMUtils.escapeHTML(product.sellerName)}`) : 'Campus Verified'}
            </span>
          </div>
          <div class="product-card-actions">
            <a href="product.html?id=${encodeURIComponent(product.id)}" class="btn btn-secondary btn-sm" style="flex:1;">View Details</a>
            ${isOwn
              ? `<a href="sell.html?edit=${encodeURIComponent(product.id)}" class="btn btn-outline-primary btn-sm" style="flex:1;">Edit Listing</a>`
              : `<button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-action="buy" data-id="${CMUtils.escapeHTML(product.id)}">Buy Now</button>`
            }
          </div>
        </div>
      </article>
    `;
  };

  /**
   * Bind delegated Product Card actions (Wishlist, Buy) with strict JS auth checks.
   */
  CMUI.bindProductCardActions = function (containerEl, onWishlistUpdated) {
    if (!containerEl || containerEl.dataset.actionsBound) return;
    containerEl.dataset.actionsBound = '1';

    containerEl.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const productId = btn.getAttribute('data-id');
      const student = CMAuth.getCurrentStudent();

      if (!student) {
        CMUtils.showLoginRequiredModal(action === 'wishlist' ? 'save items to your wishlist' : 'buy products');
        return;
      }

      if (action === 'wishlist') {
        const wlMap = CMStorage.getWishlistsMap();
        const list = wlMap[student.id] || [];
        const exists = list.includes(productId);
        wlMap[student.id] = exists ? list.filter(id => id !== productId) : [...list, productId];
        CMStorage.saveWishlistsMap(wlMap);
        btn.classList.toggle('active', !exists);
        btn.innerHTML = !exists ? '❤️' : '🤍';
        CMUtils.showToast(!exists ? 'Added to your wishlist.' : 'Removed from your wishlist.', !exists ? 'success' : 'info');
        CMUI.renderHeader(document.body.dataset.page || '');
        if (typeof onWishlistUpdated === 'function') onWishlistUpdated();
      } else if (action === 'buy') {
        const product = CMStorage.getProducts().find(p => p.id === productId);
        if (!product) return;
        if (product.sellerId === student.id) {
          CMUtils.showToast('You cannot buy your own listing.', 'warning');
          return;
        }
        window.location.href = `checkout.html?id=${encodeURIComponent(productId)}`;
      }
    });
  };

  /**
   * FR8: Open Report Product Modal (Requires Student Auth)
   */
  CMUI.openReportModal = function (productId) {
    const student = CMAuth.getCurrentStudent();
    if (!student) {
      CMUtils.showLoginRequiredModal('report inappropriate products');
      return;
    }
    const product = CMStorage.getProducts().find(p => p.id === productId);
    if (!product) return;

    const existing = document.getElementById('cmReportModal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'cmReportModal';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>🚩 Report Product Listing</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <form id="cmReportForm">
          <div class="modal-body">
            <p class="text-secondary" style="font-size:0.9rem;margin-bottom:14px;">
              Reporting: <strong>${CMUtils.escapeHTML(product.title)}</strong>
            </p>
            <div class="form-group">
              <label class="form-label" for="cmReportReason">Reason for Report *</label>
              <select id="cmReportReason" class="form-control" required>
                <option value="">Select a reason...</option>
                <option value="Fake product">Fake product</option>
                <option value="Incorrect description">Incorrect description</option>
                <option value="Inappropriate content">Inappropriate content</option>
                <option value="Suspicious seller">Suspicious seller</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="cmReportDetails">Additional Details</label>
              <textarea id="cmReportDetails" class="form-control" rows="3" placeholder="Provide details to help the Campus Administrator review this listing..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-danger">Submit Report</button>
          </div>
        </form>
      </div>
    `;

    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
    backdrop.querySelector('#cmReportForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const reason = document.getElementById('cmReportReason').value;
      const details = document.getElementById('cmReportDetails').value.trim();
      if (!reason) {
        CMUtils.showToast('Please select a report reason.', 'warning');
        return;
      }

      const reports = CMStorage.getReports();
      reports.unshift({
        id: CMUtils.generateId('rep'),
        productId: product.id,
        productTitle: product.title,
        productImage: (product.images && product.images[0]) || '',
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        reporterId: student.id,
        reporterName: student.fullName,
        reason,
        details,
        status: 'Pending',
        createdAt: new Date().toISOString()
      });
      CMStorage.saveReports(reports);
      backdrop.remove();
      CMUtils.showToast('Report submitted successfully. The Campus Administrator will review it shortly.', 'success');
    });

    document.body.appendChild(backdrop);
  };

  /**
   * FR11: Render Interactive Campus Map SVG + Location Picker
   */
  CMUI.renderCampusMap = function (mountEl, selectedId, onSelect) {
    if (!mountEl) return;
    const locations = CMStorage.CAMPUS_LOCATIONS;
    const activeLoc = locations.find(l => l.id === selectedId) || locations[0];

    mountEl.innerHTML = `
      <div class="campus-map-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <strong style="font-size:0.95rem;">🗺️ Interactive Campus Pickup Map</strong>
          <span class="badge badge-success">Selected: ${CMUtils.escapeHTML(activeLoc.name)}</span>
        </div>
        <svg viewBox="0 0 560 320" class="campus-map-svg" role="img" aria-label="Illustrative Campus Map">
          <rect width="560" height="320" fill="#ecfdf5"/>
          <!-- Campus Pathways -->
          <path d="M40 160 L520 160 M255 30 L255 305 M140 90 L420 245" stroke="#cbd5e1" stroke-width="14" stroke-linecap="round" fill="none"/>
          <path d="M40 160 L520 160 M255 30 L255 305 M140 90 L420 245" stroke="#ffffff" stroke-width="8" stroke-dasharray="10 8" stroke-linecap="round" fill="none"/>
          <!-- Buildings -->
          <rect x="95" y="75" width="120" height="58" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
          <text x="155" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="#1e3a8a">Central Library</text>
          <rect x="295" y="118" width="115" height="54" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="352" y="143" text-anchor="middle" font-size="11" font-weight="700" fill="#78350f">Campus Canteen</text>
          <rect x="60" y="185" width="120" height="58" rx="8" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2"/>
          <text x="120" y="212" text-anchor="middle" font-size="11" font-weight="700" fill="#312e81">Academic Block A</text>
          <rect x="375" y="55" width="125" height="54" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="437" y="80" text-anchor="middle" font-size="11" font-weight="700" fill="#14532d">Sports Complex</text>
          <rect x="355" y="212" width="130" height="58" rx="8" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>
          <text x="420" y="238" text-anchor="middle" font-size="11" font-weight="700" fill="#831843">Hostels Courtyard</text>
          <rect x="195" y="255" width="125" height="44" rx="8" fill="#f1f5f9" stroke="#475569" stroke-width="2"/>
          <text x="257" y="281" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">Main Gate Security</text>

          <!-- Interactive Pins -->
          ${locations.map(loc => {
            const isSel = loc.id === activeLoc.id;
            return `
              <g class="map-pin" data-map-loc="${loc.id}">
                <circle cx="${loc.x}" cy="${loc.y}" r="${isSel ? 15 : 11}" fill="${isSel ? '#4f46e5' : '#0f172a'}" stroke="#ffffff" stroke-width="3"/>
                <text x="${loc.x}" y="${loc.y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">${isSel ? '✓' : '📍'}</text>
              </g>
            `;
          }).join('')}
        </svg>

        <div class="pickup-locations-grid">
          ${locations.map(loc => `
            <button type="button" class="pickup-card ${loc.id === activeLoc.id ? 'selected' : ''}" data-map-loc="${loc.id}">
              <div style="font-size:0.84rem;font-weight:700;">${CMUtils.escapeHTML(loc.name)}</div>
              <div style="font-size:0.75rem;color:var(--text-secondary);margin-top:2px;">${CMUtils.escapeHTML(loc.desc)}</div>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    mountEl.querySelectorAll('[data-map-loc]').forEach(el => {
      el.addEventListener('click', () => {
        const nextId = el.getAttribute('data-map-loc');
        CMUI.renderCampusMap(mountEl, nextId, onSelect);
        const picked = locations.find(l => l.id === nextId);
        if (typeof onSelect === 'function' && picked) onSelect(picked);
      });
    });
  };

  window.CMUI = CMUI;
})(window);
