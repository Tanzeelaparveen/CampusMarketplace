/* ==========================================================================
   Separate Admin Portal & Moderation Dashboard Controller (FR15, NFR5, NFR6)
   ========================================================================== */

(function () {
  'use strict';

  const adminSession = CMAuth.requireAdminPage('#adminShell');
  if (!adminSession) return;

  let activeTab = 'overview';
  const contentArea = document.getElementById('adminContentArea');
  const titleEl = document.getElementById('adminSectionTitle');

  document.getElementById('adminLogoutBtn').addEventListener('click', CMAuth.logoutAdmin);
  document.getElementById('adminRefreshBtn').addEventListener('click', () => {
    renderTab();
    CMUtils.showToast('Moderation data refreshed.', 'info');
  });

  document.getElementById('adminNav').addEventListener('click', function (e) {
    const btn = e.target.closest('[data-admin-tab]');
    if (!btn) return;
    activeTab = btn.getAttribute('data-admin-tab');
    document.querySelectorAll('#adminNav .admin-nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderTab();
  });

  function updateSidebarBadges() {
    const students = CMStorage.getStudents();
    const products = CMStorage.getProducts();
    const reports = CMStorage.getReports();
    const pendingReports = reports.filter(r => r.status === 'Pending' || r.status === 'Under Review').length;
    const pendingProds = products.filter(p => p.verificationStatus === 'Pending Verification').length;

    document.getElementById('navReportsCount').textContent = pendingReports;
    document.getElementById('navUsersCount').textContent = students.length;
    document.getElementById('navPendingCount').textContent = pendingProds;
  }

  function renderTab() {
    updateSidebarBadges();
    if (activeTab === 'overview') {
      titleEl.textContent = 'Admin Overview';
      renderOverview();
    } else if (activeTab === 'reports') {
      titleEl.textContent = 'Reported Product Management';
      renderReports();
    } else if (activeTab === 'users') {
      titleEl.textContent = 'Registered Student Management';
      renderUsers();
    } else if (activeTab === 'products') {
      titleEl.textContent = 'Product & AI Verification Moderation';
      renderProducts();
    } else if (activeTab === 'returns') {
      titleEl.textContent = 'Returns & Refunds Moderation';
      renderReturns();
    }
  }

  /* ---------- 1. Admin Overview ---------- */
  function renderOverview() {
    const students = CMStorage.getStudents();
    const products = CMStorage.getProducts();
    const reports = CMStorage.getReports();
    const orders = CMStorage.getOrders();
    const suspendedCount = students.filter(s => s.status === 'Suspended').length;
    const pendingMod = reports.filter(r => r.status === 'Pending' || r.status === 'Under Review').length +
      products.filter(p => p.verificationStatus === 'Pending Verification').length;
    const logs = CMStorage.getModLogs();

    contentArea.innerHTML = `
      <div class="admin-kpi-grid">
        <div class="admin-kpi-card info">
          <span>Total Registered Students</span>
          <strong>${students.length}</strong>
        </div>
        <div class="admin-kpi-card success">
          <span>Total Products</span>
          <strong>${products.length}</strong>
        </div>
        <div class="admin-kpi-card danger">
          <span>Total Reported Products</span>
          <strong>${reports.length}</strong>
        </div>
        <div class="admin-kpi-card warning">
          <span>Total Suspended Users</span>
          <strong>${suspendedCount}</strong>
        </div>
        <div class="admin-kpi-card danger">
          <span>Pending Moderation Requests</span>
          <strong>${pendingMod}</strong>
        </div>
      </div>

      <div class="table-card">
        <div style="padding:16px 20px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;">
          <h3>Recent Moderation Audit Log</h3>
          <span class="text-muted" style="font-size:0.82rem;">Total Orders: ${orders.length}</span>
        </div>
        <div class="table-responsive">
          ${logs.length === 0
            ? `<div style="padding:28px;text-align:center;color:var(--text-muted);">No administrative moderation actions recorded yet.</div>`
            : `<table class="data-table">
                <thead>
                  <tr><th>Action</th><th>Target</th><th>Details</th><th>Timestamp</th></tr>
                </thead>
                <tbody>
                  ${logs.slice(0, 12).map(l => `
                    <tr>
                      <td><span class="badge badge-primary">${CMUtils.escapeHTML(l.action)}</span></td>
                      <td><strong>${CMUtils.escapeHTML(l.target)}</strong></td>
                      <td class="text-secondary">${CMUtils.escapeHTML(l.details)}</td>
                      <td class="text-muted">${CMUtils.formatDate(l.createdAt, true)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`
          }
        </div>
      </div>
    `;
  }

  /* ---------- 2. Reported Product Management ---------- */
  function renderReports() {
    const reports = CMStorage.getReports();
    contentArea.innerHTML = `
      <div class="table-card">
        <div style="padding:16px 20px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;">
          <h3>Reported Products (${reports.length})</h3>
          <span class="text-muted" style="font-size:0.84rem;">Review flagged listings, approve, or remove non-compliant products.</span>
        </div>
        <div class="table-responsive">
          ${reports.length === 0
            ? `<div style="padding:32px;text-align:center;color:var(--text-muted);">No product reports submitted yet.</div>`
            : `<table class="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Seller</th>
                    <th>Reason</th>
                    <th>Report Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${reports.map(r => {
                    const stCls = r.status === 'Resolved' ? 'badge-success' : r.status === 'Dismissed' ? 'badge-neutral' : 'badge-danger';
                    return `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:10px;">
                            <img class="table-thumb" src="${CMUtils.escapeHTML(r.productImage || 'assets/images/books-1.jpg')}" alt="">
                            <div>
                              <strong>${CMUtils.escapeHTML(r.productTitle)}</strong>
                              <div class="text-muted" style="font-size:0.78rem;">By ${CMUtils.escapeHTML(r.reporterName)}</div>
                            </div>
                          </div>
                        </td>
                        <td>${CMUtils.escapeHTML(r.sellerName)}</td>
                        <td><span class="badge badge-warning">${CMUtils.escapeHTML(r.reason)}</span></td>
                        <td>${CMUtils.formatDate(r.createdAt, true)}</td>
                        <td>
                          <select class="form-control" style="width:auto;padding:4px 8px;font-size:0.8rem;" data-rep-status="${CMUtils.escapeHTML(r.id)}">
                            ${['Pending', 'Under Review', 'Resolved', 'Dismissed'].map(st => `<option value="${st}" ${r.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-secondary btn-sm" data-rep-review="${CMUtils.escapeHTML(r.id)}">Review</button>
                            <button type="button" class="btn btn-success btn-sm" data-rep-approve="${CMUtils.escapeHTML(r.id)}">Approve</button>
                            <button type="button" class="btn btn-danger btn-sm" data-rep-remove="${CMUtils.escapeHTML(r.id)}">Remove Product</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>`
          }
        </div>
      </div>
    `;

    contentArea.querySelectorAll('[data-rep-status]').forEach(sel => {
      sel.addEventListener('change', () => {
        const rid = sel.getAttribute('data-rep-status');
        const reportsList = CMStorage.getReports().map(r => r.id === rid ? { ...r, status: sel.value } : r);
        CMStorage.saveReports(reportsList);
        CMStorage.addModLog('Report Status Updated', rid, `Status set to ${sel.value}`);
        CMUtils.showToast(`Report status updated to ${sel.value}.`, 'success');
        updateSidebarBadges();
      });
    });

    contentArea.querySelectorAll('[data-rep-review]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rep = CMStorage.getReports().find(r => r.id === btn.getAttribute('data-rep-review'));
        if (!rep) return;
        const prod = CMStorage.getProducts().find(p => p.id === rep.productId);
        openReviewReportModal(rep, prod);
      });
    });

    contentArea.querySelectorAll('[data-rep-approve]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-rep-approve');
        const reportsList = CMStorage.getReports();
        const rep = reportsList.find(r => r.id === rid);
        if (!rep) return;
        rep.status = 'Dismissed';
        CMStorage.saveReports(reportsList);

        const prods = CMStorage.getProducts().map(p => p.id === rep.productId ? { ...p, verificationStatus: 'Verified' } : p);
        CMStorage.saveProducts(prods);
        CMStorage.addModLog('Report Approved/Dismissed', rep.productTitle, 'Product kept Verified on marketplace.');
        CMUtils.showToast('Product approved & report dismissed.', 'success');
        renderTab();
      });
    });

    contentArea.querySelectorAll('[data-rep-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-rep-remove');
        const reportsList = CMStorage.getReports();
        const rep = reportsList.find(r => r.id === rid);
        if (!rep) return;

        CMUtils.showConfirmModal({
          title: 'Remove Reported Product',
          message: `Permanently remove "${rep.productTitle}" from the marketplace and mark report Resolved?`,
          confirmText: 'Remove Product',
          danger: true,
          onConfirm: () => {
            CMStorage.saveProducts(CMStorage.getProducts().filter(p => p.id !== rep.productId));
            rep.status = 'Resolved';
            CMStorage.saveReports(reportsList);
            CMStorage.addNotification(rep.sellerId, {
              type: 'moderation',
              title: 'Listing Removed by Admin',
              message: `Your listing "${rep.productTitle}" was removed due to report (${rep.reason}).`,
              link: 'sell.html'
            });
            CMStorage.addModLog('Removed Reported Product', rep.productTitle, `Reason: ${rep.reason}`);
            CMUtils.showToast('Reported product removed.', 'info');
            renderTab();
          }
        });
      });
    });
  }

  function openReviewReportModal(rep, prod) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>Review Report</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <div class="modal-body">
          <p><strong>Product:</strong> ${CMUtils.escapeHTML(rep.productTitle)}</p>
          <p><strong>Seller:</strong> ${CMUtils.escapeHTML(rep.sellerName)}</p>
          <p><strong>Reporter:</strong> ${CMUtils.escapeHTML(rep.reporterName)}</p>
          <p><strong>Reason:</strong> <span class="badge badge-warning">${CMUtils.escapeHTML(rep.reason)}</span></p>
          <p style="margin-top:8px;"><strong>Reporter Notes:</strong> ${CMUtils.escapeHTML(rep.details || 'None provided')}</p>
          ${prod ? `
            <div class="ai-report-card">
              <strong>Listing Price:</strong> ${CMUtils.formatINR(prod.price)} &bull; <strong>Status:</strong> ${CMUtils.escapeHTML(prod.verificationStatus)}
              <div class="text-secondary" style="font-size:0.84rem;margin-top:4px;">${CMUtils.escapeHTML(prod.aiReport?.summary || '')}</div>
            </div>
          ` : `<div class="alert alert-warning" style="margin-top:12px;"><span>ℹ️</span><div>This product has already been removed from listings.</div></div>`}
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal>Close</button>
        </div>
      </div>
    `;
    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
    document.body.appendChild(backdrop);
  }

  /* ---------- 3. User Management (FR15 & NFR6) ---------- */
  function renderUsers() {
    const students = CMStorage.getStudents();
    contentArea.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
        <p class="text-secondary">Manage registered students: view details, add students, suspend, reactivate, or remove non-compliant users.</p>
        <button type="button" class="btn btn-primary btn-sm" id="adminAddUserBtn">+ Add Student</button>
      </div>

      <div class="table-card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Email</th>
                <th>Student ID</th>
                <th>Department</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${students.map(s => `
                <tr>
                  <td><strong>${CMUtils.escapeHTML(s.fullName)}</strong><div class="text-muted" style="font-size:0.78rem;">${CMUtils.escapeHTML(s.yearOfStudy)}</div></td>
                  <td>${CMUtils.escapeHTML(s.email)}</td>
                  <td><code>${CMUtils.escapeHTML(s.studentId)}</code></td>
                  <td>${CMUtils.escapeHTML(s.department)}</td>
                  <td>
                    <span class="badge ${s.status === 'Active' ? 'badge-success' : 'badge-danger'}">${CMUtils.escapeHTML(s.status)}</span>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-secondary btn-sm" data-u-view="${CMUtils.escapeHTML(s.id)}">View Details</button>
                      ${s.status === 'Active'
                        ? `<button type="button" class="btn btn-warning btn-sm" data-u-suspend="${CMUtils.escapeHTML(s.id)}">Suspend</button>`
                        : `<button type="button" class="btn btn-success btn-sm" data-u-activate="${CMUtils.escapeHTML(s.id)}">Reactivate</button>`
                      }
                      <button type="button" class="btn btn-danger btn-sm" data-u-remove="${CMUtils.escapeHTML(s.id)}">Remove</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('adminAddUserBtn').addEventListener('click', openAddStudentModal);

    contentArea.querySelectorAll('[data-u-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        const stu = CMStorage.getStudents().find(s => s.id === btn.getAttribute('data-u-view'));
        if (!stu) return;
        const listingsCount = CMStorage.getProducts().filter(p => p.sellerId === stu.id).length;
        const ordersCount = CMStorage.getOrders().filter(o => o.buyerId === stu.id || o.sellerId === stu.id).length;
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
          <div class="modal-box" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h3>Student Account Details</h3>
              <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
            </div>
            <div class="modal-body" style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;font-size:0.9rem;">
              <div><span class="text-muted">Full Name:</span><br><strong>${CMUtils.escapeHTML(stu.fullName)}</strong></div>
              <div><span class="text-muted">Status:</span><br><strong>${CMUtils.escapeHTML(stu.status)}</strong></div>
              <div><span class="text-muted">College Email:</span><br><strong>${CMUtils.escapeHTML(stu.email)}</strong></div>
              <div><span class="text-muted">Phone:</span><br><strong>${CMUtils.escapeHTML(stu.phone)}</strong></div>
              <div><span class="text-muted">Student ID:</span><br><strong>${CMUtils.escapeHTML(stu.studentId)}</strong></div>
              <div><span class="text-muted">Department / Year:</span><br><strong>${CMUtils.escapeHTML(stu.department)} (${CMUtils.escapeHTML(stu.yearOfStudy)})</strong></div>
              <div><span class="text-muted">Listings Posted:</span><br><strong>${listingsCount}</strong></div>
              <div><span class="text-muted">Total Orders:</span><br><strong>${ordersCount}</strong></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-close-modal>Close</button>
            </div>
          </div>
        `;
        backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
        document.body.appendChild(backdrop);
      });
    });

    contentArea.querySelectorAll('[data-u-suspend]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-u-suspend');
        const list = CMStorage.getStudents();
        const stu = list.find(s => s.id === uid);
        if (!stu) return;
        stu.status = 'Suspended';
        CMStorage.saveStudents(list);
        CMStorage.addModLog('Suspended User', stu.fullName, `Email: ${stu.email}`);
        CMUtils.showToast(`${stu.fullName} has been suspended.`, 'warning');
        renderTab();
      });
    });

    contentArea.querySelectorAll('[data-u-activate]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-u-activate');
        const list = CMStorage.getStudents();
        const stu = list.find(s => s.id === uid);
        if (!stu) return;
        stu.status = 'Active';
        CMStorage.saveStudents(list);
        CMStorage.addModLog('Reactivated User', stu.fullName, `Email: ${stu.email}`);
        CMUtils.showToast(`${stu.fullName} has been reactivated.`, 'success');
        renderTab();
      });
    });

    contentArea.querySelectorAll('[data-u-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-u-remove');
        const stu = CMStorage.getStudents().find(s => s.id === uid);
        if (!stu) return;
        CMUtils.showConfirmModal({
          title: 'Remove Non-Compliant User',
          message: `Permanently delete "${stu.fullName}" (${stu.email}) and their marketplace listings?`,
          confirmText: 'Remove User Permanently',
          danger: true,
          onConfirm: () => {
            CMStorage.saveStudents(CMStorage.getStudents().filter(s => s.id !== uid));
            CMStorage.saveProducts(CMStorage.getProducts().filter(p => p.sellerId !== uid));
            CMStorage.addModLog('Removed User', stu.fullName, `Permanently removed (${stu.email}) and listings.`);
            CMUtils.showToast(`User ${stu.fullName} permanently removed.`, 'info');
            renderTab();
          }
        });
      });
    });
  }

  function openAddStudentModal() {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>Add Student Account (Admin)</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <form id="adminAddStuForm">
          <div class="modal-body">
            <div id="adminAddMsg"></div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Full Name *</label>
                <input type="text" class="form-control" id="auName" required>
              </div>
              <div class="form-group">
                <label class="form-label">College Email *</label>
                <input type="email" class="form-control" id="auEmail" required placeholder="name@college.edu.in">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Student ID *</label>
                <input type="text" class="form-control" id="auId" required>
              </div>
              <div class="form-group">
                <label class="form-label">Phone *</label>
                <input type="tel" class="form-control" id="auPhone" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Department *</label>
                <input type="text" class="form-control" id="auDept" required value="Computer Science & Engineering">
              </div>
              <div class="form-group">
                <label class="form-label">Year *</label>
                <select class="form-control" id="auYear">
                  <option>1st Year</option><option>2nd Year</option><option selected>3rd Year</option><option>4th Year</option>
                </select>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Temporary Strong Password *</label>
              <div class="input-with-toggle">
                <input type="password" class="form-control" id="auPass" required>
                <button type="button" class="toggle-pw-btn" data-toggle-pw="auPass">Show</button>
              </div>
              <ul class="pw-checklist" id="auChecklist"></ul>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Create Student</button>
          </div>
        </form>
      </div>
    `;
    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
    CMUtils.bindPasswordToggles(backdrop);
    CMUtils.bindPasswordStrength('auPass', 'auChecklist');

    backdrop.querySelector('#adminAddStuForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const email = backdrop.querySelector('#auEmail').value.trim().toLowerCase();
      const pw = backdrop.querySelector('#auPass').value;
      const msg = backdrop.querySelector('#adminAddMsg');

      if (!CMUtils.isValidEmail(email)) {
        msg.innerHTML = `<div class="alert alert-danger">Invalid email address.</div>`;
        return;
      }
      if (CMStorage.getStudents().some(s => s.email.toLowerCase() === email)) {
        msg.innerHTML = `<div class="alert alert-danger">Duplicate college email already exists.</div>`;
        return;
      }
      if (!CMUtils.validatePassword(pw).isValid) {
        msg.innerHTML = `<div class="alert alert-danger">Password does not meet all 5 criteria.</div>`;
        return;
      }

      const students = CMStorage.getStudents();
      const name = backdrop.querySelector('#auName').value.trim();
      students.push({
        id: CMUtils.generateId('stu'),
        fullName: name,
        email,
        studentId: backdrop.querySelector('#auId').value.trim().toUpperCase(),
        phone: backdrop.querySelector('#auPhone').value.trim(),
        department: backdrop.querySelector('#auDept').value.trim(),
        yearOfStudy: backdrop.querySelector('#auYear').value,
        password: pw,
        avatar: '',
        status: 'Active',
        verifiedEmail: true,
        createdAt: new Date().toISOString()
      });
      CMStorage.saveStudents(students);
      CMStorage.addModLog('Added Student', name, `Created by admin (${email})`);
      backdrop.remove();
      CMUtils.showToast(`Student ${name} added.`, 'success');
      renderTab();
    });
    document.body.appendChild(backdrop);
  }

  /* ---------- 4. Product & AI Verification Moderation ---------- */
  let prodSearch = '';
  let prodCat = 'All';

  function renderProducts() {
    const allProds = CMStorage.getProducts();
    const filtered = allProds.filter(p => {
      const matchQ = !prodSearch || p.title.toLowerCase().includes(prodSearch) || p.sellerName.toLowerCase().includes(prodSearch);
      const matchCat = prodCat === 'All' || p.category === prodCat;
      return matchQ && matchCat;
    });

    contentArea.innerHTML = `
      <div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap;">
        <input type="text" class="form-control" id="admProdSearch" placeholder="Search product or seller..." value="${CMUtils.escapeHTML(prodSearch)}" style="max-width:300px;">
        <select class="form-control" id="admProdCat" style="max-width:220px;">
          <option value="All">All Categories</option>
          ${CMStorage.CATEGORIES.map(c => `<option value="${c.name}" ${prodCat === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>

      <div class="table-card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price (₹)</th>
                <th>Seller</th>
                <th>AI Verification</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(p => {
                const stCls = p.verificationStatus === 'Verified' ? 'badge-success' : p.verificationStatus === 'Rejected' ? 'badge-danger' : 'badge-warning';
                return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px;">
                        <img class="table-thumb" src="${CMUtils.escapeHTML((p.images && p.images[0]) || 'assets/images/books-1.jpg')}" alt="">
                        <div>
                          <strong>${CMUtils.escapeHTML(p.title)}</strong>
                          <div class="text-muted" style="font-size:0.78rem;">${(p.images || []).length} images &bull; ${CMUtils.escapeHTML(p.condition)}</div>
                        </div>
                      </div>
                    </td>
                    <td>${CMUtils.escapeHTML(p.category)}</td>
                    <td><strong>${CMUtils.formatINR(p.price)}</strong></td>
                    <td>${CMUtils.escapeHTML(p.sellerName)}<div class="text-muted" style="font-size:0.76rem;">${CMUtils.escapeHTML(p.sellerDept || '')}</div></td>
                    <td>
                      <span class="badge ${stCls}">${CMUtils.escapeHTML(p.verificationStatus)}</span>
                      <div class="text-muted" style="font-size:0.74rem;">Score: ${p.aiReport?.score || 90}%</div>
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" data-p-ai="${CMUtils.escapeHTML(p.id)}">AI Report</button>
                        ${p.verificationStatus !== 'Verified'
                          ? `<button type="button" class="btn btn-success btn-sm" data-p-verify="${CMUtils.escapeHTML(p.id)}">Verify</button>`
                          : ''}
                        <button type="button" class="btn btn-danger btn-sm" data-p-del="${CMUtils.escapeHTML(p.id)}">Remove</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('admProdSearch').addEventListener('input', e => {
      prodSearch = e.target.value.trim().toLowerCase();
      renderProducts();
      const el = document.getElementById('admProdSearch');
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
    document.getElementById('admProdCat').addEventListener('change', e => {
      prodCat = e.target.value;
      renderProducts();
    });

    contentArea.querySelectorAll('[data-p-ai]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = CMStorage.getProducts().find(x => x.id === btn.getAttribute('data-p-ai'));
        if (!p) return;
        const r = p.aiReport || {};
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
          <div class="modal-box" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h3>AI Verification Report</h3>
              <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
            </div>
            <div class="modal-body">
              <p><strong>${CMUtils.escapeHTML(p.title)}</strong> (${CMUtils.formatINR(p.price)})</p>
              <p class="text-secondary" style="font-size:0.86rem;margin:6px 0 12px;">${CMUtils.escapeHTML(r.summary || 'Verified campus listing.')}</p>
              ${r.checks ? r.checks.map(c => `
                <div style="font-size:0.84rem;padding:8px;margin-bottom:6px;border-radius:8px;background:${c.passed ? 'var(--success-soft)' : 'var(--danger-soft)'};">
                  <strong>${c.passed ? '✓' : '✕'} ${CMUtils.escapeHTML(c.label)}</strong>: ${CMUtils.escapeHTML(c.detail)}
                </div>
              `).join('') : ''}
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-close-modal>Close</button>
            </div>
          </div>
        `;
        backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
        document.body.appendChild(backdrop);
      });
    });

    contentArea.querySelectorAll('[data-p-verify]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-p-verify');
        const list = CMStorage.getProducts();
        const p = list.find(x => x.id === pid);
        if (!p) return;
        p.verificationStatus = 'Verified';
        CMStorage.saveProducts(list);
        CMStorage.addNotification(p.sellerId, {
          type: 'verified',
          title: 'Product Approved by Admin',
          message: `Your listing "${p.title}" is now Verified and live on the marketplace.`,
          link: 'sell.html'
        });
        CMStorage.addModLog('Verified Product', p.title, 'Approved by Administrator');
        CMUtils.showToast('Product verified & published!', 'success');
        renderTab();
      });
    });

    contentArea.querySelectorAll('[data-p-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-p-del');
        const p = CMStorage.getProducts().find(x => x.id === pid);
        if (!p) return;
        CMUtils.showConfirmModal({
          title: 'Remove Product Listing',
          message: `Remove "${p.title}" by ${p.sellerName}?`,
          confirmText: 'Remove Product',
          danger: true,
          onConfirm: () => {
            CMStorage.saveProducts(CMStorage.getProducts().filter(x => x.id !== pid));
            CMStorage.addNotification(p.sellerId, {
              type: 'moderation',
              title: 'Listing Removed by Admin',
              message: `"${p.title}" was removed by Campus Administration.`,
              link: 'sell.html'
            });
            CMStorage.addModLog('Removed Product', p.title, `Seller: ${p.sellerName}`);
            CMUtils.showToast('Product removed.', 'info');
            renderTab();
          }
        });
      });
    });
  }

  /* ---------- 5. Returns & Refunds Moderation ---------- */
  function renderReturns() {
    const ordersWithReturns = CMStorage.getOrders().filter(o => o.returnRequest);
    contentArea.innerHTML = `
      <div class="table-card">
        <div style="padding:16px 20px;border-bottom:1px solid var(--border-color);">
          <h3>Return &amp; Refund Requests (${ordersWithReturns.length})</h3>
        </div>
        <div class="table-responsive">
          ${ordersWithReturns.length === 0
            ? `<div style="padding:32px;text-align:center;color:var(--text-muted);">No return or refund requests filed yet.</div>`
            : `<table class="data-table">
                <thead>
                  <tr><th>Order ID</th><th>Product</th><th>Buyer</th><th>Refund (₹)</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  ${ordersWithReturns.map(o => `
                    <tr>
                      <td><strong>${CMUtils.escapeHTML(o.orderId)}</strong></td>
                      <td>${CMUtils.escapeHTML(o.productTitle)}</td>
                      <td>${CMUtils.escapeHTML(o.buyerName)}</td>
                      <td><strong>${CMUtils.formatINR(o.returnRequest.refundAmount)}</strong></td>
                      <td>${CMUtils.escapeHTML(o.returnRequest.reason)}</td>
                      <td>
                        <select class="form-control" style="width:auto;padding:4px 8px;font-size:0.8rem;" data-adm-ret="${CMUtils.escapeHTML(o.orderId)}">
                          ${['Return Requested', 'Under Review', 'Approved', 'Rejected', 'Refund Completed'].map(st => `<option value="${st}" ${o.returnRequest.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                      </td>
                      <td>
                        <button type="button" class="btn btn-success btn-sm" data-adm-refund-done="${CMUtils.escapeHTML(o.orderId)}">Complete Refund</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>`
          }
        </div>
      </div>
    `;

    contentArea.querySelectorAll('[data-adm-ret]').forEach(sel => {
      sel.addEventListener('change', () => {
        const oid = sel.getAttribute('data-adm-ret');
        const orders = CMStorage.getOrders();
        const o = orders.find(x => x.orderId === oid);
        if (!o || !o.returnRequest) return;
        o.returnRequest.status = sel.value;
        o.returnRequest.updatedAt = new Date().toISOString();
        CMStorage.saveOrders(orders);
        CMStorage.addNotification(o.buyerId, {
          type: 'refund',
          title: `Refund Status: ${oid}`,
          message: `Administrator updated your return status to "${sel.value}".`,
          link: 'orders.html'
        });
        CMStorage.addModLog('Return Status Updated', oid, `Set to ${sel.value}`);
        CMUtils.showToast(`Return ${oid} updated to ${sel.value}.`, 'success');
      });
    });

    contentArea.querySelectorAll('[data-adm-refund-done]').forEach(btn => {
      btn.addEventListener('click', () => {
        const oid = btn.getAttribute('data-adm-refund-done');
        const orders = CMStorage.getOrders();
        const o = orders.find(x => x.orderId === oid);
        if (!o || !o.returnRequest) return;
        o.returnRequest.status = 'Refund Completed';
        o.returnRequest.updatedAt = new Date().toISOString();
        CMStorage.saveOrders(orders);
        CMStorage.addNotification(o.buyerId, {
          type: 'refund',
          title: `Refund Completed: ${oid}`,
          message: `Refund of ${CMUtils.formatINR(o.returnRequest.refundAmount)} has been completed.`,
          link: 'orders.html'
        });
        CMStorage.addModLog('Refund Completed', oid, `Amount: ${CMUtils.formatINR(o.returnRequest.refundAmount)}`);
        CMUtils.showToast(`Refund marked completed for ${oid}.`, 'success');
        renderTab();
      });
    });
  }

  renderTab();
})();
