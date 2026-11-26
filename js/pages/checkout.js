/* ==========================================================================
   Checkout Controller: Interactive Campus Map (FR11) + Simulated UPI (FR12)
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('marketplace');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#checkoutMain');
  if (!student) return;

  const container = document.getElementById('checkoutContainer');
  const productId = CMUtils.getQueryParam('id');
  const product = CMStorage.getProducts().find(p => p.id === productId && p.verificationStatus === 'Verified');

  if (!product) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No Product Selected for Checkout</h2>
        <p>Browse verified listings in the marketplace and click Buy Now to proceed to checkout.</p>
        <a href="marketplace.html" class="btn btn-primary">Browse Marketplace</a>
      </div>
    `;
    return;
  }

  if (product.sellerId === student.id) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Cannot Purchase Own Listing</h2>
        <p>You are the seller of this item. You can manage it from your Seller Studio.</p>
        <a href="sell.html" class="btn btn-primary">Go to My Listings</a>
      </div>
    `;
    return;
  }

  let selectedLoc = CMStorage.CAMPUS_LOCATIONS[0];
  let selectedDeliveryMode = 'pickup'; // 'pickup' (₹0) or 'hostel' (₹30)
  let selectedUpiApp = 'Google Pay';

  function getDeliveryFee() {
    return selectedDeliveryMode === 'hostel' ? 30 : 0;
  }

  function renderCheckout() {
    const itemPrice = Number(product.price);
    const fee = getDeliveryFee();
    const total = itemPrice + fee;

    container.innerHTML = `
      <div class="checkout-grid">
        <!-- Left Column: Campus Map + Delivery Mode + UPI Form -->
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div class="card">
            <div class="card-body">
              <h3 style="margin-bottom:12px;">1. Select Campus Pickup Location (FR11)</h3>
              <div id="checkoutMapMount"></div>
            </div>
          </div>

          <div class="card">
            <div class="card-body">
              <h3 style="margin-bottom:12px;">2. Handover Option</h3>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
                <button type="button" class="pickup-card ${selectedDeliveryMode === 'pickup' ? 'selected' : ''}" data-deliv="pickup">
                  <strong>Self Campus Pickup — ₹0</strong>
                  <div class="text-secondary" style="font-size:0.8rem;">Meet seller at selected campus hub</div>
                </button>
                <button type="button" class="pickup-card ${selectedDeliveryMode === 'hostel' ? 'selected' : ''}" data-deliv="hostel">
                  <strong>Campus Runner Drop — ₹30</strong>
                  <div class="text-secondary" style="font-size:0.8rem;">Delivered to Hostel / Dept desk</div>
                </button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-body">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
                <h3>3. Simulated UPI Payment (FR12)</h3>
                <span class="badge badge-warning">Simulation Only — No Real Money</span>
              </div>

              <div class="upi-methods" id="upiMethods">
                ${['Google Pay', 'PhonePe', 'Paytm', 'BHIM UPI'].map(app => `
                  <button type="button" class="upi-option ${selectedUpiApp === app ? 'selected' : ''}" data-upi-app="${app}">${app}</button>
                `).join('')}
              </div>

              <form id="upiCheckoutForm">
                <div class="form-group">
                  <label class="form-label" for="upiIdInput">Simulated UPI ID *</label>
                  <input type="text" class="form-control" id="upiIdInput" required placeholder="e.g., studentname@okicici" value="${CMUtils.escapeHTML(student.fullName.toLowerCase().replace(/\s+/g, '') + '@okcampus')}">
                  <div class="form-hint">Enter any test UPI ID format (e.g., name@upi). Do not enter real banking PINs or credentials.</div>
                </div>
                <div id="checkoutInlineMsg"></div>
                <button type="submit" class="btn btn-success btn-lg btn-block">
                  Confirm Simulated Payment (${CMUtils.formatINR(total)})
                </button>
              </form>
            </div>
          </div>
        </div>

        <!-- Right Column: Order Summary -->
        <aside class="card" style="position:sticky;top:88px;">
          <div class="card-body">
            <h3 style="margin-bottom:14px;">Order Summary</h3>
            <div style="display:flex;gap:12px;align-items:center;padding-bottom:14px;border-bottom:1px solid var(--border-color);">
              <img src="${CMUtils.escapeHTML((product.images && product.images[0]) || 'assets/images/books-1.jpg')}" alt="" style="width:74px;height:60px;border-radius:8px;object-fit:cover;border:1px solid var(--border-color);">
              <div>
                <strong style="font-size:0.95rem;">${CMUtils.escapeHTML(product.title)}</strong>
                <div class="text-muted" style="font-size:0.8rem;">${CMUtils.escapeHTML(product.category)} &bull; ${CMUtils.escapeHTML(product.condition)}</div>
                <div class="text-secondary" style="font-size:0.8rem;">Seller: ${CMUtils.escapeHTML(product.sellerName)}</div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;padding:16px 0;border-bottom:1px solid var(--border-color);font-size:0.92rem;">
              <div style="display:flex;justify-content:space-between;">
                <span class="text-secondary">Product Price</span>
                <strong>${CMUtils.formatINR(itemPrice)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;">
                <span class="text-secondary">Pickup / Handover Charge</span>
                <strong id="sumDeliveryFee">${CMUtils.formatINR(fee)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;">
                <span class="text-secondary">Pickup Hub</span>
                <strong id="sumPickupHub" style="text-align:right;max-width:60%;">${CMUtils.escapeHTML(selectedLoc.name)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;">
                <span class="text-secondary">Payment App</span>
                <strong id="sumUpiApp">${CMUtils.escapeHTML(selectedUpiApp)}</strong>
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:16px;font-size:1.18rem;">
              <strong>Total Payable</strong>
              <strong id="sumTotalPayable" style="color:var(--primary);font-size:1.4rem;">${CMUtils.formatINR(total)}</strong>
            </div>
          </div>
        </aside>
      </div>
    `;

    // Mount Interactive Campus Map
    CMUI.renderCampusMap(document.getElementById('checkoutMapMount'), selectedLoc.id, (picked) => {
      selectedLoc = picked;
      document.getElementById('sumPickupHub').textContent = picked.name;
    });

    // Delivery option toggle
    container.querySelectorAll('[data-deliv]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedDeliveryMode = btn.getAttribute('data-deliv');
        renderCheckout();
      });
    });

    // UPI app toggle
    container.querySelectorAll('[data-upi-app]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedUpiApp = btn.getAttribute('data-upi-app');
        container.querySelectorAll('[data-upi-app]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        document.getElementById('sumUpiApp').textContent = selectedUpiApp;
      });
    });

    // Submit Simulated UPI Payment
    document.getElementById('upiCheckoutForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const upiId = document.getElementById('upiIdInput').value.trim();
      if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId)) {
        document.getElementById('checkoutInlineMsg').innerHTML = `<div class="alert alert-danger"><span>⚠️</span><div>Please enter a valid simulated UPI ID format (e.g., name@okicici).</div></div>`;
        return;
      }

      const orderId = 'CM-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      const txnId = 'UPI' + Date.now().toString().slice(-8);
      const nowIso = new Date().toISOString();

      const newOrder = {
        orderId,
        transactionId: txnId,
        productId: product.id,
        productTitle: product.title,
        productImage: (product.images && product.images[0]) || 'assets/images/books-1.jpg',
        productPrice: itemPrice,
        deliveryCharge: fee,
        totalAmount: total,
        buyerId: student.id,
        buyerName: student.fullName,
        buyerEmail: student.email,
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        pickupLocation: selectedLoc.name,
        deliveryMode: selectedDeliveryMode === 'hostel' ? 'Campus Runner Drop' : 'Self Campus Pickup',
        upiMethod: selectedUpiApp,
        upiId,
        paymentStatus: 'Payment Confirmed (Simulated UPI)',
        orderStatus: 'Payment Confirmed',
        returnRequest: null,
        createdAt: nowIso,
        updatedAt: nowIso
      };

      const orders = CMStorage.getOrders();
      orders.unshift(newOrder);
      CMStorage.saveOrders(orders);

      // Remove from buyer's wishlist if present
      const wlMap = CMStorage.getWishlistsMap();
      if (wlMap[student.id]) {
        wlMap[student.id] = wlMap[student.id].filter(id => id !== product.id);
        CMStorage.saveWishlistsMap(wlMap);
      }

      // Send notifications to both Buyer and Seller (FR10)
      CMStorage.addNotification(student.id, {
        type: 'order',
        title: `Order Confirmed: ${orderId}`,
        message: `Simulated UPI payment of ${CMUtils.formatINR(total)} succeeded for ${product.title}.`,
        link: 'orders.html'
      });
      CMStorage.addNotification(product.sellerId, {
        type: 'order',
        title: `New Sale: ${orderId}`,
        message: `${student.fullName} ordered "${product.title}" (${CMUtils.formatINR(total)}) for pickup at ${selectedLoc.name}.`,
        link: 'orders.html'
      });

      CMUI.renderHeader('orders');
      CMUtils.showToast('Simulated UPI Payment Successful!', 'success');

      container.innerHTML = `
        <div class="card" style="max-width:640px;margin:20px auto;">
          <div class="card-body" style="text-align:center;padding:36px 28px;">
            <div style="width:68px;height:68px;border-radius:50%;background:var(--success-soft);color:var(--success);display:grid;place-items:center;font-size:2rem;margin:0 auto 14px;">✓</div>
            <span class="badge badge-success" style="margin-bottom:10px;">Simulated UPI Payment Successful</span>
            <h2 style="font-size:1.65rem;">Order Placed &amp; Confirmed!</h2>
            <p class="text-secondary" style="margin:8px 0 20px;">
              Your order <strong>${CMUtils.escapeHTML(orderId)}</strong> has been recorded.
            </p>
            <div style="text-align:left;background:var(--bg-subtle);padding:16px;border-radius:var(--radius-md);display:grid;grid-template-columns:repeat(2,1fr);gap:10px;font-size:0.88rem;margin-bottom:22px;">
              <div><span class="text-muted">Order ID:</span><br><strong>${CMUtils.escapeHTML(orderId)}</strong></div>
              <div><span class="text-muted">Transaction Ref:</span><br><strong>${CMUtils.escapeHTML(txnId)}</strong></div>
              <div><span class="text-muted">Amount Paid:</span><br><strong>${CMUtils.formatINR(total)}</strong></div>
              <div><span class="text-muted">UPI Method:</span><br><strong>${CMUtils.escapeHTML(selectedUpiApp)} (${CMUtils.escapeHTML(upiId)})</strong></div>
              <div><span class="text-muted">Pickup Location:</span><br><strong>${CMUtils.escapeHTML(selectedLoc.name)}</strong></div>
              <div><span class="text-muted">Order Status:</span><br><strong>Payment Confirmed</strong></div>
            </div>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
              <a href="orders.html" class="btn btn-primary btn-lg">Track Order Status →</a>
              <a href="marketplace.html" class="btn btn-secondary btn-lg">Continue Shopping</a>
            </div>
          </div>
        </div>
      `;
    });
  }

  renderCheckout();
})();
