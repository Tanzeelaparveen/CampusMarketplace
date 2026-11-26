/* ==========================================================================
   Homepage Controller (Strict Guest Privacy + Live Verified Listings)
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('home');
  CMUI.renderFooter();

  const student = CMAuth.getCurrentStudent();

  // Strictly generic welcome for guests; personalized only after authentication
  const badgeEl = document.getElementById('heroWelcomeBadge');
  const titleEl = document.getElementById('heroTitle');
  const descEl = document.getElementById('heroDesc');
  const ctasEl = document.getElementById('heroCtas');

  if (student) {
    badgeEl.textContent = `👋 Welcome back, ${student.fullName}`;
    titleEl.textContent = `Ready to Buy or Sell on Campus, ${student.fullName.split(' ')[0]}?`;
    descEl.textContent = `Signed in as ${student.department} (${student.yearOfStudy}). Browse verified listings, manage your dashboard, or publish a new item in seconds.`;
    ctasEl.innerHTML = `
      <a href="dashboard.html" class="btn btn-lg" style="background:#fff;color:var(--primary);font-weight:700;">Open My Dashboard</a>
      <a href="sell.html" class="btn btn-lg" style="background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.35);">+ Sell a Product</a>
    `;
  } else {
    badgeEl.textContent = '🎓 Welcome to Campus Marketplace';
    document.getElementById('heroSellBtn')?.addEventListener('click', () => {
      CMUtils.showLoginRequiredModal('sell products on Campus Marketplace');
    });
  }

  // Hero Search & Voice Search
  const heroForm = document.getElementById('heroSearchForm');
  const heroInput = document.getElementById('heroSearchInput');
  heroForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const q = heroInput.value.trim();
    window.location.href = `marketplace.html${q ? '?q=' + encodeURIComponent(q) : ''}`;
  });
  CMUtils.bindVoiceSearch(document.getElementById('heroVoiceBtn'), heroInput, function (transcript) {
    window.location.href = `marketplace.html?q=${encodeURIComponent(transcript)}`;
  });

  // Marketplace Stats (no personal info exposed)
  const verifiedProducts = CMStorage.getProducts().filter(p => p.verificationStatus === 'Verified');
  document.getElementById('heroStatsGrid').innerHTML = `
    <div class="hero-stat-box">
      <strong>${verifiedProducts.length}</strong>
      <span>Verified Listings</span>
    </div>
    <div class="hero-stat-box">
      <strong>${CMStorage.CATEGORIES.length}</strong>
      <span>Campus Categories</span>
    </div>
    <div class="hero-stat-box">
      <strong>${CMStorage.CAMPUS_LOCATIONS.length}</strong>
      <span>Campus Pickup Hubs</span>
    </div>
    <div class="hero-stat-box">
      <strong>100% ₹</strong>
      <span>Simulated UPI Ready</span>
    </div>
  `;

  // Render Categories
  const catGrid = document.getElementById('homeCategoriesGrid');
  catGrid.innerHTML = CMStorage.CATEGORIES.map(cat => {
    const count = verifiedProducts.filter(p => p.category === cat.name).length;
    return `
      <a href="marketplace.html?cat=${encodeURIComponent(cat.name)}" class="category-tile">
        <div class="category-thumb">
          <img src="${CMUtils.escapeHTML(cat.image)}" alt="${CMUtils.escapeHTML(cat.name)}" loading="lazy">
        </div>
        <strong>${CMUtils.escapeHTML(cat.name)}</strong>
        <span>${count} ${count === 1 ? 'item' : 'items'}</span>
      </a>
    `;
  }).join('');

  // Render Featured Products
  const featured = verifiedProducts.filter(p => p.featured).slice(0, 4);
  const featuredGrid = document.getElementById('featuredProductsGrid');
  featuredGrid.innerHTML = (featured.length ? featured : verifiedProducts.slice(0, 4))
    .map(CMUI.renderProductCard).join('');
  CMUI.bindProductCardActions(featuredGrid);

  // Render Recently Added Products
  const recent = [...verifiedProducts]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);
  const recentGrid = document.getElementById('recentProductsGrid');
  recentGrid.innerHTML = recent.map(CMUI.renderProductCard).join('');
  CMUI.bindProductCardActions(recentGrid);
})();
