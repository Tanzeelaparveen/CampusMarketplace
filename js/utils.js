/* ==========================================================================
   Campus Marketplace — Utilities, Currency (INR), Validation, Toasts & Modals
   ========================================================================== */

(function (window) {
  'use strict';

  const CMUtils = {};

  /**
   * Format numeric amount strictly in Indian Rupees (₹) using en-IN grouping.
   * Examples: ₹100, ₹1,500, ₹25,000
   */
  CMUtils.formatINR = function (amount) {
    const num = Number(amount);
    if (Number.isNaN(num)) return '₹0';
    return '₹' + Math.round(num).toLocaleString('en-IN');
  };

  /**
   * Escape HTML special characters to prevent XSS when rendering user content.
   */
  CMUtils.escapeHTML = function (str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  /**
   * Format ISO timestamp into readable Indian date/time.
   */
  CMUtils.formatDate = function (isoStr, withTime) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '—';
    const opts = withTime
      ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: 'short', year: 'numeric' };
    return d.toLocaleString('en-IN', opts);
  };

  CMUtils.formatTime = function (isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  CMUtils.generateId = function (prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  };

  /**
   * Validate college email format.
   */
  CMUtils.isValidEmail = function (email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  };

  CMUtils.isCollegeEmail = function (email) {
    const e = String(email || '').trim().toLowerCase();
    if (!CMUtils.isValidEmail(e)) return false;
    // Allow .edu, .edu.in, .ac.in, or college domain containing edu/ac/college/campus/univ/nit/iit
    const domain = e.split('@')[1] || '';
    return /(\.edu(\.[a-z]{2})?$|\.ac\.[a-z]{2}$|college|campus|univ|institute|nit|iit|bits|vit|mit)/.test(domain);
  };

  CMUtils.isValidPhone = function (phone) {
    const digits = String(phone || '').replace(/[\s\-+]/g, '');
    return /^(\+?91)?[6-9]\d{9}$/.test(digits) || /^\d{10}$/.test(digits);
  };

  /**
   * Strong Password Criteria:
   * 1. Minimum 8 characters
   * 2. At least one uppercase letter (A-Z)
   * 3. At least one lowercase letter (a-z)
   * 4. At least one number (0-9)
   * 5. At least one special character (@, #, $, %, &, etc.)
   */
  CMUtils.validatePassword = function (password) {
    const pw = String(password || '');
    const rules = {
      minLength: pw.length >= 8,
      uppercase: /[A-Z]/.test(pw),
      lowercase: /[a-z]/.test(pw),
      number: /[0-9]/.test(pw),
      special: /[^A-Za-z0-9\s]/.test(pw)
    };
    const isValid = Object.values(rules).every(Boolean);
    return { isValid, rules };
  };

  /**
   * Bind live password checklist & show/hide toggle to a password field.
   */
  CMUtils.bindPasswordStrength = function (inputId, checklistId, confirmId, matchHintId) {
    const input = document.getElementById(inputId);
    const checklist = document.getElementById(checklistId);
    const confirmInput = confirmId ? document.getElementById(confirmId) : null;
    const matchHint = matchHintId ? document.getElementById(matchHintId) : null;
    if (!input || !checklist) return;

    const labels = [
      { key: 'minLength', text: 'Minimum 8 characters' },
      { key: 'uppercase', text: 'One uppercase letter (A-Z)' },
      { key: 'lowercase', text: 'One lowercase letter (a-z)' },
      { key: 'number', text: 'One number (0-9)' },
      { key: 'special', text: 'One special character (@, #, %, &, etc.)' }
    ];

    function renderRules() {
      const val = input.value;
      const { rules } = CMUtils.validatePassword(val);
      checklist.innerHTML = labels.map(item => {
        const ok = rules[item.key];
        const cls = val.length === 0 ? '' : (ok ? 'valid' : 'invalid');
        const icon = val.length === 0 ? '○' : (ok ? '✓' : '✕');
        return `<li class="pw-rule ${cls}"><span>${icon}</span><span>${item.text}</span></li>`;
      }).join('');

      if (confirmInput && matchHint) {
        if (!confirmInput.value) {
          matchHint.textContent = '';
          matchHint.className = 'form-hint';
        } else if (confirmInput.value === input.value) {
          matchHint.textContent = '✓ Passwords match';
          matchHint.className = 'form-hint text-success';
        } else {
          matchHint.textContent = '✕ Passwords do not match';
          matchHint.className = 'form-error';
        }
      }
    }

    input.addEventListener('input', renderRules);
    if (confirmInput) confirmInput.addEventListener('input', renderRules);
    renderRules();
  };

  /**
   * Toggle Show / Hide Password buttons cleanly.
   */
  CMUtils.bindPasswordToggles = function (root) {
    const scope = root || document;
    scope.querySelectorAll('[data-toggle-pw]').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-toggle-pw');
        const input = document.getElementById(targetId);
        if (!input) return;
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.textContent = isHidden ? 'Hide' : 'Show';
      });
    });
  };

  /**
   * Read URL query parameter cleanly.
   */
  CMUtils.getQueryParam = function (name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name) || '';
  };

  /**
   * On-screen Toast Notification (replaces browser alert).
   */
  CMUtils.showToast = function (message, type) {
    let container = document.getElementById('cmToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'cmToastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const variant = type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : '';
    toast.className = `toast ${variant}`;
    toast.innerHTML = `
      <span>${CMUtils.escapeHTML(message)}</span>
      <button type="button" class="toast-close" aria-label="Close">&times;</button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 4200);
  };

  /**
   * In-app Confirm Modal (replaces browser confirm).
   */
  CMUtils.showConfirmModal = function ({ title, message, confirmText, danger, onConfirm }) {
    const existing = document.getElementById('cmConfirmModal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'cmConfirmModal';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${CMUtils.escapeHTML(title || 'Confirm Action')}</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <div class="modal-body">
          <p class="text-secondary">${CMUtils.escapeHTML(message)}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cmConfirmProceedBtn">
            ${CMUtils.escapeHTML(confirmText || 'Confirm')}
          </button>
        </div>
      </div>
    `;

    function close() {
      backdrop.remove();
    }

    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', close));
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector('#cmConfirmProceedBtn').addEventListener('click', () => {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    });

    document.body.appendChild(backdrop);
  };

  /**
   * In-app Sign-In Prompt Modal for Guests clicking restricted actions.
   */
  CMUtils.showLoginRequiredModal = function (actionLabel) {
    const existing = document.getElementById('cmAuthPromptModal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'cmAuthPromptModal';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>Student Sign-In Required</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-close-modal>&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-info">
            <span>🔒</span>
            <div>
              <strong>Please sign in to ${CMUtils.escapeHTML(actionLabel || 'continue')}.</strong>
              <p style="margin-top:4px;font-size:0.86rem;">
                Guests can browse and search products freely. Buying, selling, saving to wishlist, chatting, and reporting require a verified student account.
              </p>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal>Continue Browsing</button>
          <a href="register.html" class="btn btn-outline-primary">Register</a>
          <a href="login.html" class="btn btn-primary">Student Login</a>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => backdrop.remove()));
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);
  };

  /**
   * Compress uploaded image file to Base64 JPEG DataURL so LocalStorage persists cleanly.
   */
  CMUtils.compressImageFile = function (file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format.'));
        img.onload = function () {
          const wLimit = maxWidth || 640;
          const scale = img.width > wLimit ? wLimit / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality || 0.72));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  /**
   * Browser Speech Recognition Voice Search helper.
   */
  CMUtils.bindVoiceSearch = function (buttonEl, inputEl, onResultCallback) {
    if (!buttonEl || !inputEl) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    buttonEl.addEventListener('click', function () {
      if (!SpeechRecognition) {
        CMUtils.showToast('Voice search is not supported in this browser. Please type your search query.', 'warning');
        inputEl.focus();
        return;
      }

      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        buttonEl.classList.add('listening');
        CMUtils.showToast('Listening... speak a product name or category.', 'info');

        recognition.onresult = function (event) {
          const transcript = event.results[0][0].transcript.trim();
          inputEl.value = transcript;
          CMUtils.showToast(`Voice search: "${transcript}"`, 'success');
          if (typeof onResultCallback === 'function') {
            onResultCallback(transcript);
          }
        };

        recognition.onerror = function () {
          CMUtils.showToast('Could not capture voice input. Please try again or type.', 'warning');
        };

        recognition.onend = function () {
          buttonEl.classList.remove('listening');
        };

        recognition.start();
      } catch (err) {
        buttonEl.classList.remove('listening');
        CMUtils.showToast('Microphone access unavailable.', 'warning');
      }
    });
  };

  window.CMUtils = CMUtils;
})(window);
