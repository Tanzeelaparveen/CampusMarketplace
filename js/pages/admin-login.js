/* ==========================================================================
   Separate Administrator Login Controller (Section 6)
   ========================================================================== */

(function () {
  'use strict';

  if (CMAuth.getAdminSession()) {
    window.location.href = 'admin.html';
    return;
  }

  CMUtils.bindPasswordToggles(document);

  // Warn if a student session is active (strict separation)
  const activeStudent = CMAuth.getCurrentStudent();
  if (activeStudent) {
    document.getElementById('adminStudentWarn').innerHTML = `
      <div class="alert alert-warning" style="font-size:0.84rem;">
        <span>⚠️</span>
        <div>A student session is currently active. Student accounts cannot access Admin features — separate administrator credentials are required.</div>
      </div>
    `;
  }

  const form = document.getElementById('adminLoginForm');
  const msgBox = document.getElementById('adminLoginMsg');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msgBox.innerHTML = '';

    const username = document.getElementById('adminUser').value.trim();
    const password = document.getElementById('adminPass').value;

    const res = CMAuth.loginAdmin(username, password);
    if (!res.ok) {
      msgBox.innerHTML = `
        <div class="alert alert-danger">
          <span>⛔</span>
          <div>${CMUtils.escapeHTML(res.error)}</div>
        </div>
      `;
      return;
    }

    msgBox.innerHTML = `
      <div class="alert alert-success">
        <span>✓</span>
        <div>Administrator verified. Redirecting to Admin Dashboard...</div>
      </div>
    `;
    setTimeout(() => {
      window.location.href = 'admin.html';
    }, 450);
  });
})();
