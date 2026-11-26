/* ==========================================================================
   Student Profile & Strong Password Update Controller (FR2)
   ========================================================================== */

(function () {
  'use strict';

  CMUI.renderHeader('profile');
  CMUI.renderFooter();

  const student = CMAuth.requireStudentPage('#profileMain');
  if (!student) return;

  CMUtils.bindPasswordToggles(document);
  CMUtils.bindPasswordStrength('profNewPw', 'profPwChecklist', 'profConfirmPw', 'profMatchHint');

  let pendingAvatar = student.avatar || '';

  const nameEl = document.getElementById('profName');
  const emailEl = document.getElementById('profEmail');
  const idEl = document.getElementById('profStudentId');
  const phoneEl = document.getElementById('profPhone');
  const deptEl = document.getElementById('profDept');
  const yearEl = document.getElementById('profYear');
  const avatarPreviewEl = document.getElementById('profAvatarPreview');

  function refreshAvatarPreview(fullName) {
    const initials = (fullName || 'S').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
    avatarPreviewEl.innerHTML = pendingAvatar
      ? `<img src="${pendingAvatar}" alt="Profile Photo">`
      : CMUtils.escapeHTML(initials);
  }

  nameEl.value = student.fullName;
  emailEl.value = student.email;
  idEl.value = student.studentId;
  phoneEl.value = student.phone;
  deptEl.value = student.department;
  yearEl.value = student.yearOfStudy;
  refreshAvatarPreview(student.fullName);

  document.getElementById('profAvatarInput').addEventListener('change', async function (e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      pendingAvatar = await CMUtils.compressImageFile(file, 260, 0.78);
      refreshAvatarPreview(nameEl.value);
      CMUtils.showToast('Profile photo ready. Click Save Profile Changes to apply.', 'info');
    } catch (err) {
      CMUtils.showToast(err.message, 'error');
    }
  });

  document.getElementById('profRemoveAvatarBtn').addEventListener('click', () => {
    pendingAvatar = '';
    refreshAvatarPreview(nameEl.value);
  });

  function showBoxMsg(boxId, text, type) {
    document.getElementById(boxId).innerHTML = `
      <div class="alert alert-${type}"><span>${type === 'danger' ? '⚠️' : '✓'}</span><div>${CMUtils.escapeHTML(text)}</div></div>
    `;
  }

  document.getElementById('profileDetailsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const fullName = nameEl.value.trim();
    const phone = phoneEl.value.trim();
    const department = deptEl.value;
    const yearOfStudy = yearEl.value;

    if (fullName.length < 2) {
      showBoxMsg('profileDetailsMsg', 'Please enter a valid full name.', 'danger');
      return;
    }
    if (!CMUtils.isValidPhone(phone)) {
      showBoxMsg('profileDetailsMsg', 'Please enter a valid 10-digit phone number.', 'danger');
      return;
    }

    const students = CMStorage.getStudents();
    const idx = students.findIndex(s => s.id === student.id);
    if (idx === -1) return;

    students[idx] = {
      ...students[idx],
      fullName,
      phone,
      department,
      yearOfStudy,
      avatar: pendingAvatar
    };
    CMStorage.saveStudents(students);

    // Sync updated seller name/dept on student's own listings
    const products = CMStorage.getProducts().map(p =>
      p.sellerId === student.id ? { ...p, sellerName: fullName, sellerDept: department, sellerYear: yearOfStudy } : p
    );
    CMStorage.saveProducts(products);

    CMUI.renderHeader('profile');
    showBoxMsg('profileDetailsMsg', 'Profile changes saved successfully!', 'success');
    CMUtils.showToast('Profile updated!', 'success');
  });

  document.getElementById('profilePwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const currPw = document.getElementById('profCurrPw').value;
    const newPw = document.getElementById('profNewPw').value;
    const confirmPw = document.getElementById('profConfirmPw').value;

    const liveStudent = CMAuth.getCurrentStudent();
    if (!liveStudent || currPw !== liveStudent.password) {
      showBoxMsg('profilePwMsg', 'Current password is incorrect.', 'danger');
      return;
    }
    if (!CMUtils.validatePassword(newPw).isValid) {
      showBoxMsg('profilePwMsg', 'New password must meet all 5 strong password conditions.', 'danger');
      return;
    }
    if (newPw !== confirmPw) {
      showBoxMsg('profilePwMsg', 'New password and Confirm Password do not match.', 'danger');
      return;
    }

    const students = CMStorage.getStudents();
    const idx = students.findIndex(s => s.id === liveStudent.id);
    students[idx].password = newPw;
    CMStorage.saveStudents(students);

    document.getElementById('profilePwForm').reset();
    CMUtils.bindPasswordStrength('profNewPw', 'profPwChecklist', 'profConfirmPw', 'profMatchHint');
    showBoxMsg('profilePwMsg', 'Password updated successfully!', 'success');
    CMUtils.showToast('Password changed!', 'success');
  });
})();
