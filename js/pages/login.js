/* ==========================================================================
   Student Login & Forgot Password Reset Controller
   ========================================================================== */

(function () {
  'use strict';

  // If already logged in as student, go directly to dashboard
  if (CMAuth.getCurrentStudent()) {
    window.location.href = 'dashboard.html';
    return;
  }

  CMUI.renderHeader('login');
  CMUI.renderFooter();
  CMUtils.bindPasswordToggles(document);

  const form = document.getElementById('loginForm');
  const msgBox = document.getElementById('loginMessage');

  function showInlineMessage(text, type) {
    msgBox.innerHTML = `
      <div class="alert alert-${type}">
        <span>${type === 'danger' ? '⚠️' : '✓'}</span>
        <div>${CMUtils.escapeHTML(text)}</div>
      </div>
    `;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msgBox.innerHTML = '';

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!CMUtils.isValidEmail(email)) {
      showInlineMessage('Please enter a valid college email address.', 'danger');
      return;
    }
    if (!password) {
      showInlineMessage('Please enter your password.', 'danger');
      return;
    }

    const res = CMAuth.loginStudent(email, password);
    if (!res.ok) {
      showInlineMessage(res.error, 'danger');
      return;
    }

    showInlineMessage(`Welcome back, ${res.student.fullName}! Redirecting to your dashboard...`, 'success');
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 500);
  });

  // Forgot Password Modal with OTP Simulation + Strong Password Reset
  document.getElementById('forgotPwTriggerBtn').addEventListener('click', openForgotPasswordModal);

  function openForgotPasswordModal() {
    let generatedOtp = '';
    let verifiedEmail = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>Reset Student Password</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <div class="modal-body">
          <div id="fpInlineMsg"></div>

          <!-- Step 1: Email & OTP -->
          <div id="fpStep1">
            <div class="form-group">
              <label class="form-label" for="fpEmail">Registered College Email *</label>
              <input type="email" class="form-control" id="fpEmail" placeholder="student@college.edu.in">
            </div>
            <button type="button" class="btn btn-primary btn-block" id="fpSendOtpBtn">Send Reset OTP (Simulated)</button>
          </div>

          <!-- Step 2: Verify OTP & New Strong Password -->
          <div id="fpStep2" class="hidden">
            <div class="otp-banner">
              <div style="font-size:0.84rem;font-weight:600;">Simulated College Email Reset OTP</div>
              <div class="otp-code-display" id="fpOtpPreview">------</div>
              <div class="form-hint">Enter this demonstration OTP below to reset your password.</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="fpOtpInput">Enter 6-Digit OTP *</label>
              <input type="text" class="form-control" id="fpOtpInput" maxlength="6" placeholder="6-digit OTP">
            </div>
            <div class="form-group">
              <label class="form-label" for="fpNewPw">New Strong Password *</label>
              <div class="input-with-toggle">
                <input type="password" class="form-control" id="fpNewPw" placeholder="Create strong password">
                <button type="button" class="toggle-pw-btn" data-toggle-pw="fpNewPw">Show</button>
              </div>
              <ul class="pw-checklist" id="fpPwChecklist"></ul>
            </div>
            <div class="form-group">
              <label class="form-label" for="fpConfirmPw">Confirm New Password *</label>
              <div class="input-with-toggle">
                <input type="password" class="form-control" id="fpConfirmPw" placeholder="Re-enter new password">
                <button type="button" class="toggle-pw-btn" data-toggle-pw="fpConfirmPw">Show</button>
              </div>
              <div id="fpMatchHint" class="form-hint"></div>
            </div>
            <button type="button" class="btn btn-success btn-block" id="fpResetSubmitBtn">Verify OTP &amp; Update Password</button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
    CMUtils.bindPasswordToggles(backdrop);
    CMUtils.bindPasswordStrength('fpNewPw', 'fpPwChecklist', 'fpConfirmPw', 'fpMatchHint');

    const fpMsg = backdrop.querySelector('#fpInlineMsg');
    function setFpMsg(txt, type) {
      fpMsg.innerHTML = `<div class="alert alert-${type}"><span>${type === 'danger' ? '⚠️' : '✓'}</span><div>${CMUtils.escapeHTML(txt)}</div></div>`;
    }

    backdrop.querySelector('#fpSendOtpBtn').addEventListener('click', () => {
      fpMsg.innerHTML = '';
      const email = backdrop.querySelector('#fpEmail').value.trim().toLowerCase();
      if (!CMUtils.isValidEmail(email)) {
        setFpMsg('Please enter a valid college email.', 'danger');
        return;
      }
      const exists = CMStorage.getStudents().some(s => s.email.toLowerCase() === email);
      if (!exists) {
        setFpMsg('No student account found with that college email.', 'danger');
        return;
      }
      verifiedEmail = email;
      generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
      backdrop.querySelector('#fpOtpPreview').textContent = generatedOtp;
      backdrop.querySelector('#fpStep1').classList.add('hidden');
      backdrop.querySelector('#fpStep2').classList.remove('hidden');
      setFpMsg('Simulated OTP generated for your college email.', 'info');
    });

    backdrop.querySelector('#fpResetSubmitBtn').addEventListener('click', () => {
      fpMsg.innerHTML = '';
      const otp = backdrop.querySelector('#fpOtpInput').value.trim();
      const newPw = backdrop.querySelector('#fpNewPw').value;
      const confirmPw = backdrop.querySelector('#fpConfirmPw').value;

      if (otp !== generatedOtp) {
        setFpMsg('Invalid OTP. Please check the simulated OTP shown above.', 'danger');
        return;
      }
      if (!CMUtils.validatePassword(newPw).isValid) {
        setFpMsg('Password does not satisfy all 5 security criteria.', 'danger');
        return;
      }
      if (newPw !== confirmPw) {
        setFpMsg('Passwords do not match.', 'danger');
        return;
      }

      const res = CMAuth.resetStudentPassword(verifiedEmail, newPw);
      if (!res.ok) {
        setFpMsg(res.error, 'danger');
        return;
      }

      backdrop.remove();
      CMUtils.showToast('Password updated successfully! You can now log in.', 'success');
      showInlineMessage('Password reset successful. Please sign in with your new password.', 'success');
    });

    document.body.appendChild(backdrop);
  }
})();
