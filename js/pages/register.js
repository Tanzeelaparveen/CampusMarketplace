/* ==========================================================================
   Student Registration & Simulated College Email OTP Verification Controller
   ========================================================================== */

(function () {
  'use strict';

  if (CMAuth.getCurrentStudent()) {
    window.location.href = 'dashboard.html';
    return;
  }

  CMUI.renderHeader('register');
  CMUI.renderFooter();
  CMUtils.bindPasswordToggles(document);
  CMUtils.bindPasswordStrength('regPassword', 'regPwChecklist', 'regConfirmPassword', 'regMatchHint');

  const regForm = document.getElementById('registerForm');
  const otpSection = document.getElementById('otpVerificationSection');
  const otpForm = document.getElementById('otpForm');
  const msgBox = document.getElementById('registerMessage');

  let pendingPayload = null;
  let currentOtp = '';

  function showMsg(text, type) {
    msgBox.innerHTML = `
      <div class="alert alert-${type}">
        <span>${type === 'danger' ? '⚠️' : type === 'success' ? '✓' : 'ℹ️'}</span>
        <div>${CMUtils.escapeHTML(text)}</div>
      </div>
    `;
  }

  function generateAndDisplayOtp() {
    currentOtp = String(Math.floor(100000 + Math.random() * 900000));
    document.getElementById('otpDemoDisplay').textContent = currentOtp;
    document.getElementById('regOtpInput').value = '';
  }

  regForm.addEventListener('submit', function (e) {
    e.preventDefault();
    msgBox.innerHTML = '';

    const fullName = document.getElementById('regFullName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const studentId = document.getElementById('regStudentId').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const department = document.getElementById('regDepartment').value;
    const yearOfStudy = document.getElementById('regYear').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    if (fullName.length < 2) {
      showMsg('Please enter your full name.', 'danger');
      return;
    }
    if (!CMUtils.isValidEmail(email)) {
      showMsg('Please enter a valid email address.', 'danger');
      return;
    }
    if (!CMUtils.isCollegeEmail(email)) {
      showMsg('Please use a valid college email domain (e.g., name@college.edu, .edu.in, .ac.in, or campus domain).', 'danger');
      return;
    }
    if (CMStorage.getStudents().some(s => s.email.toLowerCase() === email)) {
      showMsg('An account with this college email address is already registered. Please log in instead.', 'danger');
      return;
    }
    if (studentId.length < 3) {
      showMsg('Please enter a valid Student ID.', 'danger');
      return;
    }
    if (!CMUtils.isValidPhone(phone)) {
      showMsg('Please enter a valid 10-digit phone number.', 'danger');
      return;
    }
    if (!department || !yearOfStudy) {
      showMsg('Please select both your Department and Year of Study.', 'danger');
      return;
    }

    const pwCheck = CMUtils.validatePassword(password);
    if (!pwCheck.isValid) {
      showMsg('Password must satisfy all 5 security conditions listed below the password field.', 'danger');
      return;
    }
    if (password !== confirmPassword) {
      showMsg('Password and Confirm Password do not match.', 'danger');
      return;
    }

    pendingPayload = {
      fullName,
      email,
      studentId,
      phone,
      department,
      yearOfStudy,
      password
    };

    document.getElementById('otpTargetEmail').textContent = email;
    generateAndDisplayOtp();
    regForm.classList.add('hidden');
    otpSection.classList.remove('hidden');
    showMsg('Simulated OTP sent to your college email. Enter the 6-digit code to activate your account.', 'info');
  });

  document.getElementById('otpBackBtn').addEventListener('click', () => {
    otpSection.classList.add('hidden');
    regForm.classList.remove('hidden');
    msgBox.innerHTML = '';
  });

  document.getElementById('otpResendBtn').addEventListener('click', () => {
    generateAndDisplayOtp();
    CMUtils.showToast('New demonstration OTP generated.', 'info');
  });

  otpForm.addEventListener('submit', function (e) {
    e.preventDefault();
    msgBox.innerHTML = '';
    const entered = document.getElementById('regOtpInput').value.trim();

    if (entered !== currentOtp) {
      showMsg('Incorrect OTP entered. Please check the 6-digit demonstration OTP above.', 'danger');
      return;
    }
    if (!pendingPayload) {
      showMsg('Registration session expired. Please fill out the form again.', 'danger');
      return;
    }

    const res = CMAuth.registerStudent(pendingPayload);
    if (!res.ok) {
      showMsg(res.error, 'danger');
      return;
    }

    showMsg(`Welcome, ${res.student.fullName}! Your account is verified. Redirecting to your Student Dashboard...`, 'success');
    CMUtils.showToast('Registration complete! Welcome to Campus Marketplace.', 'success');
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 650);
  });
})();
