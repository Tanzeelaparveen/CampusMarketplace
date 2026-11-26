/* ==========================================================================
   Marketplace Buy / Search / Filter + Instant Quick-Sell (NFR7) Controller
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('marketplace');
  CMUI.renderFooter();

  const keywordEl = document.getElementById('mpKeywordInput');
  const catEl = document.getElementById('mpCategorySelect');
  const minEl = document.getElementById('mpMinPrice');
  const maxEl = document.getElementById('mpMaxPrice');
  const condEl = document.getElementById('mpConditionSelect');
  const sortEl = document.getElementById('mpSortSelect');
  const gridEl = document.getElementById('mpProductsGrid');
  const countEl = document.getElementById('mpResultsCount');

  // Populate Categories dropdown
  CMStorage.CATEGORIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = `${c.icon} ${c.name}`;
    catEl.appendChild(opt);
  });

  // Read initial query params
  const initialQ = CMUtils.getQueryParam('q');
  const initialCat = CMUtils.getQueryParam('cat');
  const initialSort = CMUtils.getQueryParam('sort');
  if (initialQ) keywordEl.value = initialQ;
  if (initialCat && CMStorage.CATEGORIES.some(c => c.name === initialCat)) catEl.value = initialCat;
  if (initialSort) sortEl.value = initialSort;

  function renderMarketplace() {
    const q = keywordEl.value.trim().toLowerCase();
    const cat = catEl.value;
    const minP = minEl.value ? Number(minEl.value) : null;
    const maxP = maxEl.value ? Number(maxEl.value) : null;
    const cond = condEl.value;
    const sort = sortEl.value;

    let items = CMStorage.getProducts().filter(p => p.verificationStatus === 'Verified');

    if (q) {
      items = items.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    if (cat !== 'All') items = items.filter(p => p.category === cat);
    if (minP !== null && !Number.isNaN(minP)) items = items.filter(p => Number(p.price) >= minP);
    if (maxP !== null && !Number.isNaN(maxP)) items = items.filter(p => Number(p.price) <= maxP);
    if (cond !== 'All') items = items.filter(p => p.condition === cond);

    if (sort === 'price-asc') {
      items.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === 'price-desc') {
      items.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    countEl.textContent = `Showing ${items.length} verified ${items.length === 1 ? 'listing' : 'listings'}`;

    if (items.length === 0) {
      gridEl.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <div style="font-size:2rem;">🔎</div>
          <h3>No matching products found</h3>
          <p>Try clearing your filters or searching with different keywords.</p>
          <button type="button" class="btn btn-primary btn-sm" id="mpEmptyResetBtn">Show All Listings</button>
        </div>
      `;
      document.getElementById('mpEmptyResetBtn')?.addEventListener('click', resetFilters);
      return;
    }

    gridEl.innerHTML = items.map(CMUI.renderProductCard).join('');
  }

  function resetFilters() {
    keywordEl.value = '';
    catEl.value = 'All';
    minEl.value = '';
    maxEl.value = '';
    condEl.value = 'All';
    sortEl.value = 'newest';
    renderMarketplace();
  }

  [keywordEl, minEl, maxEl].forEach(el => el.addEventListener('input', renderMarketplace));
  [catEl, condEl, sortEl].forEach(el => el.addEventListener('change', renderMarketplace));
  document.getElementById('mpResetFiltersBtn').addEventListener('click', resetFilters);
  CMUtils.bindVoiceSearch(document.getElementById('mpVoiceBtn'), keywordEl, renderMarketplace);
  CMUI.bindProductCardActions(gridEl);

  // Quick Sell Modal for instant NFR7 publishing without page reload
  document.getElementById('mpQuickSellBtn').addEventListener('click', function () {
    const student = CMAuth.getCurrentStudent();
    if (!student) {
      CMUtils.showLoginRequiredModal('sell a product');
      return;
    }
    openQuickSellModal(student);
  });

  function openQuickSellModal(student) {
    let uploadedImages = [];
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box modal-lg" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>⚡ Quick Sell &amp; Instant AI Verification</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <form id="qsForm">
          <div class="modal-body">
            <div class="alert alert-info">
              <span>🤖</span>
              <div>Approved listings are published immediately to the marketplace below without reloading the page. For advanced editing, use the <a href="sell.html" style="text-decoration:underline;font-weight:700;">Full Sell Studio</a>.</div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Product Name *</label>
                <input type="text" class="form-control" id="qsTitle" required placeholder="e.g., Engineering Drawing Drafter">
              </div>
              <div class="form-group">
                <label class="form-label">Category *</label>
                <select class="form-control" id="qsCategory" required>
                  ${CMStorage.CATEGORIES.map(c => `<option value="${c.name}">${c.name}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Price (₹ INR) *</label>
                <input type="number" class="form-control" id="qsPrice" required min="1" placeholder="e.g., 450">
              </div>
              <div class="form-group">
                <label class="form-label">Condition *</label>
                <select class="form-control" id="qsCondition">
                  <option value="Brand New">Brand New</option>
                  <option value="Like New" selected>Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <label class="form-label" style="margin:0;">Description *</label>
                <button type="button" class="btn btn-outline-primary btn-sm" id="qsAiSuggestBtn">✨ Simulated AI Suggestions</button>
              </div>
              <textarea class="form-control" id="qsDesc" rows="3" required placeholder="Describe condition, usage, and included accessories..."></textarea>
              <div id="qsAiHint" class="form-hint"></div>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Product Images (Minimum 3 required) *</label>
              <input type="file" id="qsFileInput" accept="image/*" multiple class="form-control">
              <div class="image-preview-grid" id="qsPreviewGrid"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Verify &amp; Publish Now</button>
          </div>
        </form>
      </div>
    `;

    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));

    const previewGrid = backdrop.querySelector('#qsPreviewGrid');
    function renderPreviews() {
      previewGrid.innerHTML = uploadedImages.map((src, idx) => `
        <div class="preview-item">
          <img src="${src}" alt="Upload ${idx + 1}">
          <button type="button" class="preview-remove" data-rm-idx="${idx}">&times;</button>
        </div>
      `).join('');
      previewGrid.querySelectorAll('[data-rm-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          uploadedImages.splice(Number(btn.getAttribute('data-rm-idx')), 1);
          renderPreviews();
        });
      });
    }

    backdrop.querySelector('#qsFileInput').addEventListener('change', async function (e) {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        try {
          const dataUrl = await CMUtils.compressImageFile(file);
          uploadedImages.push(dataUrl);
        } catch (err) {
          CMUtils.showToast(err.message, 'error');
        }
      }
      renderPreviews();
    });

    backdrop.querySelector('#qsAiSuggestBtn').addEventListener('click', () => {
      const sug = CMAISim.generateSuggestions({
        title: backdrop.querySelector('#qsTitle').value,
        category: backdrop.querySelector('#qsCategory').value,
        condition: backdrop.querySelector('#qsCondition').value,
        description: backdrop.querySelector('#qsDesc').value
      });
      backdrop.querySelector('#qsCategory').value = sug.suggestedCategory;
      backdrop.querySelector('#qsDesc').value = sug.improvedDescription;
      backdrop.querySelector('#qsAiHint').innerHTML = `<span class="text-primary-brand"><strong>Simulated AI Price Range:</strong> ${sug.priceRangeText}</span>`;
    });

    backdrop.querySelector('#qsForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const title = backdrop.querySelector('#qsTitle').value.trim();
      const category = backdrop.querySelector('#qsCategory').value;
      const price = Number(backdrop.querySelector('#qsPrice').value);
      const condition = backdrop.querySelector('#qsCondition').value;
      const description = backdrop.querySelector('#qsDesc').value.trim();

      const aiResult = CMAISim.verifyProductListing({
        title, category, description, price, condition, images: uploadedImages
      });

      if (aiResult.status === 'Rejected') {
        CMUtils.showToast(aiResult.summary, 'error');
        return;
      }

      const newProduct = {
        id: CMUtils.generateId('prod'),
        title,
        category,
        description,
        price,
        condition,
        images: [...uploadedImages],
        sellerId: student.id,
        sellerName: student.fullName,
        sellerDept: student.department,
        sellerYear: student.yearOfStudy,
        verificationStatus: aiResult.status,
        aiReport: aiResult,
        featured: false,
        createdAt: new Date().toISOString()
      };

      const products = CMStorage.getProducts();
      products.unshift(newProduct);
      CMStorage.saveProducts(products);

      CMStorage.addNotification(student.id, {
        type: aiResult.status === 'Verified' ? 'success' : 'warning',
        title: `Listing ${aiResult.status}`,
        message: `${title}: ${aiResult.summary}`,
        link: 'sell.html'
      });

      backdrop.remove();
      CMUI.renderHeader('marketplace');
      renderMarketplace();
      CMUtils.showToast(
        aiResult.status === 'Verified'
          ? 'Product verified & published to the live marketplace!'
          : 'Product saved as Pending Verification for Admin review.',
        aiResult.status === 'Verified' ? 'success' : 'warning'
      );
    });

    document.body.appendChild(backdrop);
  }

  renderMarketplace();
})();
