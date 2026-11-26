/* ==========================================================================
   Orders, 5-Stage Tracking (FR13) & Returns/Refunds (FR14) Controller
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('orders');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#ordersMain');
  if (!student) return;

  const ORDER_STAGES = [
    'Order Placed',
    'Payment Confirmed',
    'Processing',
    'Ready for Pickup',
    'Completed'
  ];

  let activeTab = 'purchases';
  const container = document.getElementById('ordersListContainer');

  document.getElementById('ordersTabs').addEventListener('click', function (e) {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    activeTab = btn.getAttribute('data-tab');
    document.querySelectorAll('#ordersTabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });

  function renderStepper(currentStatus) {
    const idx = ORDER_STAGES.indexOf(currentStatus);
    const activeIdx = idx === -1 ? 1 : idx;
    return `
      <div class="order-stepper">
        ${ORDER_STAGES.map((stage, i) => {
          const cls = i < activeIdx ? 'done' : i === activeIdx ? 'current' : '';
          return `
            <div class="order-step ${cls}">
              <div class="order-step-dot">${i < activeIdx ? '✓' : i + 1}</div>
              <span>${CMUtils.escapeHTML(stage)}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function render() {
    const allOrders = CMStorage.getOrders();
    let list = [];
    if (activeTab === 'purchases') {
      list = allOrders.filter(o => o.buyerId === student.id);
    } else if (activeTab === 'sales') {
      list = allOrders.filter(o => o.sellerId === student.id);
    } else {
      list = allOrders.filter(o => (o.buyerId === student.id || o.sellerId === student.id) && o.returnRequest);
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div style="font-size:2rem;">📦</div>
          <h3>No ${activeTab === 'purchases' ? 'purchases' : activeTab === 'sales' ? 'incoming sales' : 'return requests'} yet</h3>
          <p>${activeTab === 'purchases'
            ? 'When you purchase a product via simulated UPI checkout, it will appear here for live tracking.'
            : activeTab === 'sales'
              ? 'Orders placed by other students for your listings will appear here so you can update fulfilment status.'
              : 'Any return or refund requests you submit will be tracked here.'}</p>
          <a href="marketplace.html" class="btn btn-primary btn-sm">Browse Marketplace</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `<div style="display:flex;flex-direction:column;gap:18px;">
      ${list.map(o => {
        const isBuyer = o.buyerId === student.id;
        const isSeller = o.sellerId === student.id;
        const ret = o.returnRequest;
        const retBadge = ret
          ? (ret.status === 'Refund Completed' || ret.status === 'Approved' ? 'badge-success'
            : ret.status === 'Rejected' ? 'badge-danger' : 'badge-warning')
          : '';

        return `
          <article class="card">
            <div class="card-body">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid var(--border-color);">
                <div style="display:flex;gap:14px;align-items:center;">
                  <img src="${CMUtils.escapeHTML(o.productImage || 'assets/images/books-1.jpg')}" alt="" style="width:68px;height:56px;border-radius:8px;object-fit:cover;border:1px solid var(--border-color);">
                  <div>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                      <strong style="font-size:1.05rem;">${CMUtils.escapeHTML(o.orderId)}</strong>
                      <span class="badge badge-primary">${CMUtils.escapeHTML(o.orderStatus)}</span>
                      <span class="badge badge-success">${CMUtils.escapeHTML(o.paymentStatus)}</span>
                    </div>
                    <div style="font-weight:700;margin-top:4px;">${CMUtils.escapeHTML(o.productTitle)}</div>
                    <div class="text-muted" style="font-size:0.82rem;">
                      Placed ${CMUtils.formatDate(o.createdAt, true)} &bull; Pickup: ${CMUtils.escapeHTML(o.pickupLocation)} &bull; ${CMUtils.escapeHTML(o.upiMethod)}
                    </div>
                  </div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:1.3rem;font-weight:800;color:var(--primary);">${CMUtils.formatINR(o.totalAmount)}</div>
                  <div class="text-muted" style="font-size:0.78rem;">
                    Item: ${CMUtils.formatINR(o.productPrice)} + Fee: ${CMUtils.formatINR(o.deliveryCharge)}
                  </div>
                </div>
              </div>

              ${renderStepper(o.orderStatus)}

              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:var(--bg-subtle);padding:12px 14px;border-radius:var(--radius-md);font-size:0.86rem;">
                <div>
                  <strong>${isBuyer ? 'Seller' : 'Buyer'}:</strong> ${CMUtils.escapeHTML(isBuyer ? o.sellerName : o.buyerName)}
                  &bull; <strong>Txn Ref:</strong> <code>${CMUtils.escapeHTML(o.transactionId)}</code>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  ${isSeller && !ret ? `
                    <label style="font-size:0.8rem;font-weight:600;">Update Status:</label>
                    <select class="form-control" style="width:auto;padding:5px 10px;font-size:0.82rem;" data-seller-status="${CMUtils.escapeHTML(o.orderId)}">
                      ${ORDER_STAGES.slice(1).map(st => `<option value="${st}" ${o.orderStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  ` : ''}

                  ${isBuyer && !ret ? `
                    <button type="button" class="btn btn-outline-primary btn-sm" data-req-return="${CMUtils.escapeHTML(o.orderId)}">Request Return / Refund</button>
                  ` : ''}

                  <a href="chat.html?with=${encodeURIComponent(isBuyer ? o.sellerId : o.buyerId)}&product=${encodeURIComponent(o.productId)}" class="btn btn-secondary btn-sm">💬 Message ${isBuyer ? 'Seller' : 'Buyer'}</a>
                </div>
              </div>

              ${ret ? `
                <div style="margin-top:14px;padding:14px;border-radius:var(--radius-md);border:1px solid var(--border-color);background:#fff;">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <div>
                      <strong>↩️ Return &amp; Refund Request</strong>
                      <span class="badge ${retBadge}" style="margin-left:8px;">${CMUtils.escapeHTML(ret.status)}</span>
                    </div>
                    <strong style="color:var(--success-dark);">Refund Amount: ${CMUtils.formatINR(ret.refundAmount)}</strong>
                  </div>
                  <div class="text-secondary" style="font-size:0.86rem;margin-top:6px;">
                    <strong>Reason:</strong> ${CMUtils.escapeHTML(ret.reason)} &bull;
                    <strong>Submitted:</strong> ${CMUtils.formatDate(ret.requestedAt, true)}
                  </div>
                  ${ret.notes ? `<div class="text-muted" style="font-size:0.84rem;margin-top:4px;">"${CMUtils.escapeHTML(ret.notes)}"</div>` : ''}
                  ${isSeller && (ret.status === 'Return Requested' || ret.status === 'Under Review') ? `
                    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-success btn-sm" data-ret-action="Refund Completed" data-order-id="${CMUtils.escapeHTML(o.orderId)}">Approve &amp; Complete Refund (${CMUtils.formatINR(ret.refundAmount)})</button>
                      <button type="button" class="btn btn-danger btn-sm" data-ret-action="Rejected" data-order-id="${CMUtils.escapeHTML(o.orderId)}">Reject Return</button>
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>
          </article>
        `;
      }).join('')}
    </div>`;

    // Bind Seller Status Update
    container.querySelectorAll('[data-seller-status]').forEach(sel => {
      sel.addEventListener('change', () => {
        const oid = sel.getAttribute('data-seller-status');
        const nextStatus = sel.value;
        const orders = CMStorage.getOrders();
        const idx = orders.findIndex(o => o.orderId === oid && o.sellerId === student.id);
        if (idx === -1) return;
        orders[idx].orderStatus = nextStatus;
        orders[idx].updatedAt = new Date().toISOString();
        CMStorage.saveOrders(orders);

        CMStorage.addNotification(orders[idx].buyerId, {
          type: 'order',
          title: `Order ${oid} Updated`,
          message: `Status changed to "${nextStatus}" for ${orders[idx].productTitle}.`,
          link: 'orders.html'
        });

        CMUtils.showToast(`Order ${oid} updated to ${nextStatus}.`, 'success');
        CMUI.renderHeader('orders');
        render();
      });
    });

    // Bind Buyer Return Request Modal
    container.querySelectorAll('[data-req-return]').forEach(btn => {
      btn.addEventListener('click', () => {
        openReturnModal(btn.getAttribute('data-req-return'));
      });
    });

    // Bind Seller Return Moderation
    container.querySelectorAll('[data-ret-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const oid = btn.getAttribute('data-order-id');
        const nextRetStatus = btn.getAttribute('data-ret-action');
        const orders = CMStorage.getOrders();
        const idx = orders.findIndex(o => o.orderId === oid && o.sellerId === student.id);
        if (idx === -1 || !orders[idx].returnRequest) return;
        orders[idx].returnRequest.status = nextRetStatus;
        orders[idx].returnRequest.updatedAt = new Date().toISOString();
        CMStorage.saveOrders(orders);

        CMStorage.addNotification(orders[idx].buyerId, {
          type: 'refund',
          title: `Return Update: ${oid}`,
          message: `Your return/refund request (${CMUtils.formatINR(orders[idx].returnRequest.refundAmount)}) is now "${nextRetStatus}".`,
          link: 'orders.html'
        });
        CMUtils.showToast(`Return status updated to ${nextRetStatus}.`, 'success');
        render();
      });
    });
  }

  function openReturnModal(orderId) {
    const order = CMStorage.getOrders().find(o => o.orderId === orderId && o.buyerId === student.id);
    if (!order) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>Request Return &amp; Refund</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <form id="retForm">
          <div class="modal-body">
            <p class="text-secondary" style="font-size:0.9rem;margin-bottom:14px;">
              Order <strong>${CMUtils.escapeHTML(order.orderId)}</strong> &bull; Refund Eligible: <strong>${CMUtils.formatINR(order.totalAmount)}</strong>
            </p>
            <div class="form-group">
              <label class="form-label" for="retReason">Reason for Return *</label>
              <select class="form-control" id="retReason" required>
                <option value="">Select reason...</option>
                <option value="Product not as described">Product not as described</option>
                <option value="Damaged or defective item">Damaged or defective item</option>
                <option value="Wrong item delivered">Wrong item delivered</option>
                <option value="Missing accessories or pages">Missing accessories or pages</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="retNotes">Details *</label>
              <textarea class="form-control" id="retNotes" rows="3" required placeholder="Briefly explain the issue for refund review..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Submit Return Request</button>
          </div>
        </form>
      </div>
    `;

    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
    backdrop.querySelector('#retForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const reason = document.getElementById('retReason').value;
      const notes = document.getElementById('retNotes').value.trim();
      if (!reason || !notes) {
        CMUtils.showToast('Please select a reason and enter details.', 'warning');
        return;
      }

      const orders = CMStorage.getOrders();
      const idx = orders.findIndex(o => o.orderId === orderId && o.buyerId === student.id);
      if (idx === -1) return;

      orders[idx].returnRequest = {
        status: 'Return Requested',
        reason,
        notes,
        refundAmount: orders[idx].totalAmount,
        requestedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      CMStorage.saveOrders(orders);

      CMStorage.addNotification(student.id, {
        type: 'refund',
        title: `Return Requested: ${orderId}`,
        message: `Refund request for ${CMUtils.formatINR(orders[idx].totalAmount)} submitted.`,
        link: 'orders.html'
      });
      CMStorage.addNotification(orders[idx].sellerId, {
        type: 'refund',
        title: `Return Requested on ${orderId}`,
        message: `${student.fullName} requested a return (${reason}).`,
        link: 'orders.html'
      });

      backdrop.remove();
      CMUtils.showToast('Return & refund request submitted!', 'success');
      CMUI.renderHeader('orders');
      render();
    });

    document.body.appendChild(backdrop);
  }

  render();
})();
