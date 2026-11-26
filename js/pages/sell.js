/* ==========================================================================
   Sell Product, AI Suggestions, AI Verification & Instant Publishing Controller
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('sell');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#sellMain');
  if (!student) return;

  const form = document.getElementById('sellForm');
  const editIdEl = document.getElementById('sellEditId');
  const titleEl = document.getElementById('sellTitle');
  const catEl = document.getElementById('sellCategory');
  const condEl = document.getElementById('sellCondition');
  const priceEl = document.getElementById('sellPrice');
  const descEl = document.getElementById('sellDescription');
  const fileInputEl = document.getElementById('sellImagesInput');
  const previewGridEl = document.getElementById('sellImagePreviews');
  const imgBadgeEl = document.getElementById('sellImgCountBadge');
  const msgEl = document.getElementById('sellFormMsg');
  const aiSugBox = document.getElementById('aiSuggestionBox');
  const aiVerBox = document.getElementById('aiVerificationBox');
  const cancelEditBtn = document.getElementById('sellCancelEditBtn');

  let currentImages = [];

  // Populate Categories
  CMStorage.CATEGORIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = `${c.icon} ${c.name}`;
    catEl.appendChild(opt);
  });

  function showFormMsg(txt, type) {
    msgEl.innerHTML = `<div class="alert alert-${type}"><span>${type === 'danger' ? '⚠️' : type === 'success' ? '✓' : 'ℹ️'}</span><div>${CMUtils.escapeHTML(txt)}</div></div>`;
  }

  function renderImagePreviews() {
    imgBadgeEl.textContent = `${currentImages.length} / 3+ uploaded`;
    imgBadgeEl.className = `badge ${currentImages.length >= 3 ? 'badge-success' : 'badge-warning'}`;

    previewGridEl.innerHTML = currentImages.map((src, idx) => `
      <div class="preview-item">
        <img src="${src}" alt="Product Image ${idx + 1}">
        <button type="button" class="preview-remove" data-rm-img="${idx}" title="Remove Image">&times;</button>
      </div>
    `).join('');

    previewGridEl.querySelectorAll('[data-rm-img]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentImages.splice(Number(btn.getAttribute('data-rm-img')), 1);
        renderImagePreviews();
      });
    });
  }

  fileInputEl.addEventListener('change', async function (e) {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      try {
        const compressed = await CMUtils.compressImageFile(f, 640, 0.72);
        currentImages.push(compressed);
      } catch (err) {
        CMUtils.showToast(err.message, 'error');
      }
    }
    fileInputEl.value = '';
    renderImagePreviews();
  });

  // Simulated AI Suggestions (FR6)
  document.getElementById('sellAiSuggestBtn').addEventListener('click', function () {
    const sug = CMAISim.generateSuggestions({
      title: titleEl.value,
      category: catEl.value,
      condition: condEl.value,
      description: descEl.value
    });

    aiSugBox.innerHTML = `
      <div class="ai-report-card" style="margin-top:0;">
        <div style="font-size:0.86rem;margin-bottom:8px;">
          <strong>Suggested Category:</strong> <span class="badge badge-primary">${CMUtils.escapeHTML(sug.suggestedCategory)}</span>
        </div>
        <div style="font-size:0.86rem;margin-bottom:8px;">
          <strong>Recommended Price Range:</strong> <span class="text-success" style="font-weight:800;">${CMUtils.escapeHTML(sug.priceRangeText)}</span>
        </div>
        <div style="font-size:0.84rem;background:#fff;padding:10px;border-radius:8px;border:1px solid var(--border-color);margin-bottom:10px;">
          <strong>Suggested Description:</strong>
          <p class="text-secondary" style="margin-top:4px;">${CMUtils.escapeHTML(sug.improvedDescription)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="applyAiSugBtn">Apply Suggestions</button>
          <button type="button" class="btn btn-outline-primary btn-sm" id="applyAiPriceBtn">Use Mid Price (${CMUtils.formatINR(Math.round((sug.recommendedMin + sug.recommendedMax) / 2))})</button>
        </div>
        <div class="text-muted" style="font-size:0.74rem;margin-top:8px;">${CMUtils.escapeHTML(sug.note)}</div>
      </div>
    `;

    document.getElementById('applyAiSugBtn').addEventListener('click', () => {
      catEl.value = sug.suggestedCategory;
      descEl.value = sug.improvedDescription;
      CMUtils.showToast('AI category & description applied!', 'success');
    });
    document.getElementById('applyAiPriceBtn').addEventListener('click', () => {
      priceEl.value = Math.round((sug.recommendedMin + sug.recommendedMax) / 2);
      CMUtils.showToast('Recommended ₹ price applied!', 'success');
    });
  });

  function renderVerificationReport(report) {
    const badgeCls = report.status === 'Verified' ? 'badge-success' : report.status === 'Rejected' ? 'badge-danger' : 'badge-warning';
    aiVerBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
        <span class="badge ${badgeCls}" style="font-size:0.84rem;">Status: ${CMUtils.escapeHTML(report.status)}</span>
        <strong style="font-size:0.88rem;">AI Score: ${report.score}/100</strong>
      </div>
      <p style="font-size:0.86rem;font-weight:600;margin-bottom:10px;">${CMUtils.escapeHTML(report.summary)}</p>
      <ul style="list-style:none;display:flex;flex-direction:column;gap:8px;">
        ${report.checks.map(c => `
          <li style="font-size:0.82rem;padding:8px 10px;border-radius:8px;background:${c.passed ? 'var(--success-soft)' : 'var(--danger-soft)'};border:1px solid ${c.passed ? 'var(--success-border)' : 'var(--danger-border)'};">
            <strong>${c.passed ? '✓' : '✕'} ${CMUtils.escapeHTML(c.label)}</strong>
            <div class="text-secondary" style="margin-top:2px;">${CMUtils.escapeHTML(c.detail)}</div>
          </li>
        `).join('')}
      </ul>
      <div class="text-muted" style="font-size:0.74rem;margin-top:10px;">${CMUtils.escapeHTML(report.disclaimer)}</div>
    `;
  }

  function clearForm() {
    editIdEl.value = '';
    form.reset();
    currentImages = [];
    renderImagePreviews();
    document.getElementById('sellPageHeading').textContent = 'List a Product for Sale';
    document.getElementById('sellSubmitBtn').textContent = 'Run AI Verification & Publish';
    cancelEditBtn.classList.add('hidden');
  }

  cancelEditBtn.addEventListener('click', () => {
    clearForm();
    msgEl.innerHTML = '';
  });

  function startEdit(productId) {
    const product = CMStorage.getProducts().find(p => p.id === productId);
    if (!product) return;
    if (product.sellerId !== student.id) {
      CMUtils.showToast('You can only edit your own listings.', 'error');
      return;
    }
    editIdEl.value = product.id;
    titleEl.value = product.title;
    catEl.value = product.category;
    condEl.value = product.condition;
    priceEl.value = product.price;
    descEl.value = product.description;
    currentImages = [...(product.images || [])];
    renderImagePreviews();
    document.getElementById('sellPageHeading').textContent = 'Edit Product Listing';
    document.getElementById('sellSubmitBtn').textContent = 'Re-Verify & Update Listing';
    cancelEditBtn.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Handle ?edit=... from URL
  const editQuery = CMUtils.getQueryParam('edit');
  if (editQuery) startEdit(editQuery);

  // Submit & Verify
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msgEl.innerHTML = '';

    const title = titleEl.value.trim();
    const category = catEl.value;
    const condition = condEl.value;
    const price = Number(priceEl.value);
    const description = descEl.value.trim();
    const editingId = editIdEl.value;

    const aiReport = CMAISim.verifyProductListing({
      title, category, description, price, condition, images: currentImages
    });
    renderVerificationReport(aiReport);

    if (aiReport.status === 'Rejected') {
      showFormMsg(aiReport.summary, 'danger');
      CMStorage.addNotification(student.id, {
        type: 'rejected',
        title: 'Product Verification Rejected',
        message: `${title || 'Listing'}: ${aiReport.summary}`,
        link: 'sell.html'
      });
      CMUI.renderHeader('sell');
      return;
    }

    const products = CMStorage.getProducts();
    if (editingId) {
      const idx = products.findIndex(p => p.id === editingId && p.sellerId === student.id);
      if (idx === -1) {
        showFormMsg('Listing not found or unauthorized.', 'danger');
        return;
      }
      products[idx] = {
        ...products[idx],
        title,
        category,
        condition,
        price,
        description,
        images: [...currentImages],
        verificationStatus: aiReport.status,
        aiReport
      };
      CMStorage.saveProducts(products);
      showFormMsg(`Listing updated! Verification status: ${aiReport.status}.`, aiReport.status === 'Verified' ? 'success' : 'warning');
    } else {
      const newProd = {
        id: CMUtils.generateId('prod'),
        title,
        category,
        description,
        price,
        condition,
        images: [...currentImages],
        sellerId: student.id,
        sellerName: student.fullName,
        sellerDept: student.department,
        sellerYear: student.yearOfStudy,
        verificationStatus: aiReport.status,
        aiReport,
        featured: false,
        createdAt: new Date().toISOString()
      };
      products.unshift(newProd);
      CMStorage.saveProducts(products);

      CMStorage.addNotification(student.id, {
        type: aiReport.status === 'Verified' ? 'verified' : 'pending',
        title: aiReport.status === 'Verified' ? 'Product Verified & Published' : 'Product Pending Verification',
        message: `${title} (${CMUtils.formatINR(price)}) — ${aiReport.summary}`,
        link: 'sell.html'
      });

      showFormMsg(
        aiReport.status === 'Verified'
          ? 'Verified & Published! Your product is now live in the marketplace below without reloading.'
          : 'Listing saved as Pending Verification for Administrator review.',
        aiReport.status === 'Verified' ? 'success' : 'warning'
      );
    }

    clearForm();
    CMUI.renderHeader('sell');
    renderMyListings();
    renderLiveMarketplace();
  });

  function renderMyListings() {
    const container = document.getElementById('myListingsContainer');
    const mine = CMStorage.getProducts().filter(p => p.sellerId === student.id);

    if (mine.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>You have not posted any listings yet. Use the form above to sell your first item.</p></div>`;
      return;
    }

    container.innerHTML = `
      <div class="products-grid">
        ${mine.map(p => {
          const badgeCls = p.verificationStatus === 'Verified' ? 'badge-success' : p.verificationStatus === 'Rejected' ? 'badge-danger' : 'badge-warning';
          return `
            <article class="product-card">
              <div class="product-card-media">
                <img src="${CMUtils.escapeHTML((p.images && p.images[0]) || 'assets/images/books-1.jpg')}" alt="${CMUtils.escapeHTML(p.title)}">
                <div class="product-card-badges">
                  <span class="badge ${badgeCls}">${CMUtils.escapeHTML(p.verificationStatus)}</span>
                  <span class="badge badge-neutral">${(p.images || []).length} photos</span>
                </div>
              </div>
              <div class="product-card-body">
                <span class="product-card-cat">${CMUtils.escapeHTML(p.category)}</span>
                <div class="product-card-title">${CMUtils.escapeHTML(p.title)}</div>
                <div class="product-card-price-row">
                  <span class="product-price">${CMUtils.formatINR(p.price)}</span>
                  <span class="text-muted" style="font-size:0.78rem;">${CMUtils.formatDate(p.createdAt)}</span>
                </div>
                <div class="product-card-actions">
                  <button type="button" class="btn btn-outline-primary btn-sm" style="flex:1;" data-edit-prod="${CMUtils.escapeHTML(p.id)}">Edit</button>
                  <button type="button" class="btn btn-danger btn-sm" style="flex:1;" data-del-prod="${CMUtils.escapeHTML(p.id)}">Delete</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('[data-edit-prod]').forEach(btn => {
      btn.addEventListener('click', () => startEdit(btn.getAttribute('data-edit-prod')));
    });

    container.querySelectorAll('[data-del-prod]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-del-prod');
        CMUtils.showConfirmModal({
          title: 'Delete Listing',
          message: 'Are you sure you want to permanently delete this product listing?',
          confirmText: 'Delete Listing',
          danger: true,
          onConfirm: () => {
            const updated = CMStorage.getProducts().filter(p => !(p.id === pid && p.sellerId === student.id));
            CMStorage.saveProducts(updated);
            CMUtils.showToast('Listing deleted.', 'info');
            renderMyListings();
            renderLiveMarketplace();
          }
        });
      });
    });
  }

  function renderLiveMarketplace() {
    const liveGrid = document.getElementById('sellLiveMarketplaceGrid');
    const verified = CMStorage.getProducts()
      .filter(p => p.verificationStatus === 'Verified')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);
    liveGrid.innerHTML = verified.map(CMUI.renderProductCard).join('');
    CMUI.bindProductCardActions(liveGrid);
  }

  renderImagePreviews();
  renderMyListings();
  renderLiveMarketplace();
})();
