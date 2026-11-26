/* ==========================================================================
   Campus Marketplace — Authentication, Sessions & Role-Based Access Control
   ========================================================================== */

(function (window) {
  'use strict';

  const CMAuth = {};

  const STUDENT_KEY = CMStorage.KEYS.STUDENT_SESSION;
  const ADMIN_KEY = CMStorage.KEYS.ADMIN_SESSION;

  /**
   * Student Session Helpers
   */
  CMAuth.getStudentSession = function () {
    try {
      const raw = sessionStorage.getItem(STUDENT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.studentId) return null;

      // Verify student still exists and is Active
      const student = CMStorage.getStudents().find(s => s.id === parsed.studentId);
      if (!student || student.status !== 'Active') {
        sessionStorage.removeItem(STUDENT_KEY);
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  };

  CMAuth.getCurrentStudent = function () {
    const sess = CMAuth.getStudentSession();
    if (!sess) return null;
    return CMStorage.getStudents().find(s => s.id === sess.studentId) || null;
  };

  CMAuth.createStudentSession = function (studentId) {
    sessionStorage.setItem(STUDENT_KEY, JSON.stringify({
      studentId,
      role: 'student',
      loginAt: new Date().toISOString()
    }));
  };

  CMAuth.logoutStudent = function (redirectUrl) {
    sessionStorage.removeItem(STUDENT_KEY);
    window.location.href = redirectUrl || 'index.html';
  };

  /**
   * Admin Session Helpers (Strictly separate from Student session)
   */
  CMAuth.getAdminSession = function () {
    try {
      const raw = sessionStorage.getItem(ADMIN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.role !== 'admin' || parsed.username !== 'admin') return null;
      return parsed;
    } catch (e) {
      return null;
    }
  };

  CMAuth.loginAdmin = function (username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (u === 'admin' && p === 'Admin@123') {
      sessionStorage.setItem(ADMIN_KEY, JSON.stringify({
        username: 'admin',
        role: 'admin',
        loginAt: new Date().toISOString()
      }));
      return { ok: true };
    }
    return { ok: false, error: 'Invalid administrator username or password.' };
  };

  CMAuth.logoutAdmin = function () {
    sessionStorage.removeItem(ADMIN_KEY);
    window.location.href = 'admin-login.html';
  };

  /**
   * Student Registration & Login
   */
  CMAuth.registerStudent = function (payload) {
    const students = CMStorage.getStudents();
    const emailLower = String(payload.email || '').trim().toLowerCase();

    if (students.some(s => s.email.toLowerCase() === emailLower)) {
      return { ok: false, error: 'An account with this college email address already exists.' };
    }

    const pwCheck = CMUtils.validatePassword(payload.password);
    if (!pwCheck.isValid) {
      return { ok: false, error: 'Password does not meet all security requirements.' };
    }

    const newStudent = {
      id: CMUtils.generateId('stu'),
      fullName: String(payload.fullName || '').trim(),
      email: emailLower,
      studentId: String(payload.studentId || '').trim().toUpperCase(),
      department: String(payload.department || '').trim(),
      yearOfStudy: String(payload.yearOfStudy || '').trim(),
      phone: String(payload.phone || '').trim(),
      password: payload.password,
      avatar: '',
      status: 'Active',
      verifiedEmail: true,
      createdAt: new Date().toISOString()
    };

    students.push(newStudent);
    CMStorage.saveStudents(students);

    CMStorage.addNotification(newStudent.id, {
      type: 'welcome',
      title: 'Welcome to Campus Marketplace!',
      message: 'Your college email has been verified. You can now buy, sell, and message verified campus students.',
      link: 'dashboard.html'
    });

    CMAuth.createStudentSession(newStudent.id);
    return { ok: true, student: newStudent };
  };

  CMAuth.loginStudent = function (email, password) {
    const emailLower = String(email || '').trim().toLowerCase();
    const student = CMStorage.getStudents().find(s => s.email.toLowerCase() === emailLower);
    if (!student) {
      return { ok: false, error: 'No registered student account found with this college email.' };
    }
    if (student.password !== password) {
      return { ok: false, error: 'Incorrect password. Please try again or use Forgot Password.' };
    }
    if (student.status === 'Suspended') {
      return { ok: false, error: 'Your account has been suspended by the Campus Administrator for policy violations.' };
    }

    CMAuth.createStudentSession(student.id);
    return { ok: true, student };
  };

  CMAuth.resetStudentPassword = function (email, newPassword) {
    const emailLower = String(email || '').trim().toLowerCase();
    const students = CMStorage.getStudents();
    const idx = students.findIndex(s => s.email.toLowerCase() === emailLower);
    if (idx === -1) {
      return { ok: false, error: 'No account found with this college email.' };
    }
    const check = CMUtils.validatePassword(newPassword);
    if (!check.isValid) {
      return { ok: false, error: 'New password does not meet all 5 strong password criteria.' };
    }
    students[idx].password = newPassword;
    CMStorage.saveStudents(students);
    return { ok: true };
  };

  /**
   * Role-Based Page Guards (Strict JS Validation — never rely only on hiding links)
   */
  CMAuth.requireStudentPage = function (mainSelector) {
    const student = CMAuth.getCurrentStudent();
    if (student) return student;

    const mainEl = document.querySelector(mainSelector || 'main');
    if (mainEl) {
      const isAdminOnly = !!CMAuth.getAdminSession();
      mainEl.innerHTML = `
        <div class="container">
          <div class="access-denied-box">
            <div class="access-denied-icon">🔒</div>
            <h2>${isAdminOnly ? 'Student Session Required' : 'Please Sign In to Access This Page'}</h2>
            <p class="text-secondary" style="margin:10px 0 22px;">
              ${isAdminOnly
                ? 'Administrator sessions are strictly separated from student accounts. Please sign in with a student account to use student marketplace features.'
                : 'This section is restricted to verified Campus Marketplace students. Guests can browse and search products on the public marketplace.'}
            </p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
              <a href="login.html" class="btn btn-primary">Student Login</a>
              <a href="register.html" class="btn btn-outline-primary">Register Account</a>
              <a href="index.html" class="btn btn-secondary">Back to Homepage</a>
            </div>
          </div>
        </div>
      `;
    }
    return null;
  };

  CMAuth.requireAdminPage = function (shellSelector) {
    const admin = CMAuth.getAdminSession();
    if (admin) return admin;

    const student = CMAuth.getCurrentStudent();
    const container = document.querySelector(shellSelector || 'body');
    if (container) {
      container.innerHTML = `
        <div class="admin-login-bg">
          <div class="access-denied-box" style="margin:0;max-width:520px;">
            <div class="access-denied-icon">⛔</div>
            <span class="badge badge-danger" style="margin-bottom:10px;">Unauthorized Access Blocked</span>
            <h2>Administrator Access Required</h2>
            <p class="text-secondary" style="margin:10px 0 22px;">
              ${student
                ? 'Warning: Student accounts do not have permission to access the Administration Portal. Role-based access control has blocked this page.'
                : 'You must authenticate through the separate Administrator Login to view moderation and platform safety tools.'}
            </p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
              <a href="admin-login.html" class="btn btn-danger">Go to Admin Login</a>
              <a href="${student ? 'dashboard.html' : 'index.html'}" class="btn btn-secondary">
                ${student ? 'Return to Student Dashboard' : 'Return to Homepage'}
              </a>
            </div>
          </div>
        </div>
      `;
    }
    return null;
  };

  window.CMAuth = CMAuth;
})(window);
