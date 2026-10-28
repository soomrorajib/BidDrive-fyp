/* ============================================================
   BidDrive — auth.js
   Authentication: login, signup, logout, session management
   (now backed by the real API instead of the USERS_DB mock array)
============================================================ */

let currentUser = null;

/* ── Login ── */
async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-pass').value;
  let valid = true;

  const emailErr = document.getElementById('le-err');
  const passErr  = document.getElementById('lp-err');
  const emailIn  = document.getElementById('login-email');
  const passIn   = document.getElementById('login-pass');

  if (!email || !email.includes('@')) {
    emailErr.style.display = 'block'; emailIn.classList.add('error'); valid = false;
  } else {
    emailErr.style.display = 'none';  emailIn.classList.remove('error');
  }

  if (!pass) {
    passErr.style.display = 'block'; passIn.classList.add('error'); valid = false;
  } else {
    passErr.style.display = 'none';  passIn.classList.remove('error');
  }

  if (!valid) return;

  try {
    const { token, user } = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass }),
    });
    setToken(token);
    loginSuccess(user);
  } catch (err) {
    toast(err.message || 'Invalid email or password', 'error');
  }
}

/* ── Signup ── */
async function doSignup() {
  const fname  = document.getElementById('su-fname').value.trim();
  const lname  = document.getElementById('su-lname').value.trim();
  const email  = document.getElementById('su-email').value.trim();
  const phone  = document.getElementById('su-phone').value.trim();
  const cnic   = document.getElementById('su-cnic').value.trim();
  const pass   = document.getElementById('su-pass').value;
  const pass2  = document.getElementById('su-pass2').value;
  const role   = document.getElementById('signup-role').value;

  if (!fname || !lname || !email || !phone || !cnic || !pass) {
    toast('Please fill all required fields', 'error'); return;
  }
  if (!email.includes('@')) {
    toast('Please enter a valid email address', 'error'); return;
  }
  if (pass !== pass2) {
    toast('Passwords do not match', 'error'); return;
  }
  if (pass.length < 8) {
    toast('Password must be at least 8 characters', 'error'); return;
  }

  try {
    const { token, user } = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: fname + ' ' + lname, email, password: pass, phone, cnic, role }),
    });
    setToken(token);
    loginSuccess(user);
  } catch (err) {
    toast(err.message || 'Registration failed', 'error');
  }
}

/* ── Apply session (unchanged UI logic — works with either mock or real user objects) ── */
function loginSuccess(user) {
  currentUser = user;
  document.getElementById('nav-guest').style.display = 'none';
  document.getElementById('nav-user').style.display  = 'flex';
  document.querySelector('#nav-user .nbtn-admin').style.display = user.role === 'admin' ? '' : 'none';

  const av   = document.getElementById('dash-av');
  const name = document.getElementById('dash-name');
  const role = document.getElementById('dash-role');
  if (av) av.textContent   = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  if (name) name.textContent = user.name;
  if (role) role.textContent = user.role === 'admin' ? 'Administrator' : user.role === 'seller' ? 'Verified Seller' : 'Registered Buyer';

  const pname = document.getElementById('p-name');
  const pemail = document.getElementById('p-email');
  if (pname)  pname.value  = user.name;
  if (pemail) pemail.value = user.email;

  toast('Welcome back, ' + user.name.split(' ')[0] + '!', 'success');
  loadNotifications();

  if (user.role === 'admin') showPage('admin');
  else showPage('dashboard');
}

/* ── Restore session on page load if a token is already saved ── */
async function restoreSession() {
  if (!getToken()) return;
  try {
    const { user } = await api('/auth/me');
    currentUser = user;
    document.getElementById('nav-guest').style.display = 'none';
    document.getElementById('nav-user').style.display  = 'flex';
    document.querySelector('#nav-user .nbtn-admin').style.display = user.role === 'admin' ? '' : 'none';
    loadNotifications();
  } catch (err) {
    clearToken(); // token expired or invalid
  }
}

/* ── Logout ── */
function logout() {
  currentUser = null;
  clearToken();
  document.getElementById('nav-guest').style.display = 'flex';
  document.getElementById('nav-user').style.display  = 'none';
  toast('Signed out successfully', 'info');
  showPage('home');
}

/* ── Role selection on signup ── */
function selectRole(el, role) {
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('on'));
  el.classList.add('on');
  document.getElementById('signup-role').value = role;
  const dealerFields = document.getElementById('dealer-fields');
  if (dealerFields) dealerFields.style.display = (role === 'seller' || role === 'both') ? 'block' : 'none';
}

/* ── Save profile ── */
async function saveProfile() {
  const name = document.getElementById('p-name') ? document.getElementById('p-name').value.trim() : '';
  if (!name) { toast('Name cannot be empty', 'error'); return; }
  try {
    const { user } = await api('/auth/me', { method: 'PUT', body: JSON.stringify({ name }) });
    currentUser = user;
    const av = document.getElementById('dash-av');
    if (av) av.textContent = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    toast('Profile updated successfully!', 'success');
  } catch (err) {
    toast(err.message || 'Could not update profile', 'error');
  }
}

/* ============================================================
   Forgot / reset password
============================================================ */
let pendingResetEmail = null;
let pendingResetToken = null;

async function submitForgotPassword() {
  const email = document.getElementById('fp-email').value.trim();
  const statusEl = document.getElementById('fp-status');
  if (!email || !email.includes('@')) {
    statusEl.textContent = 'Please enter a valid email address.';
    statusEl.style.color = 'var(--red)';
    return;
  }

  statusEl.textContent = 'Sending…';
  statusEl.style.color = 'var(--txt3)';
  try {
    const result = await api('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    statusEl.textContent = result.message;
    statusEl.style.color = 'var(--green)';

    // Local dev convenience: if email isn't configured on the backend yet,
    // the API hands back the reset link directly so you can still test the
    // whole flow without setting up a real email account.
    if (result.devResetUrl) {
      statusEl.innerHTML += `<br><br><b>Dev mode</b> — email isn't configured on the server yet, so here's the link directly:<br>
        <a href="${result.devResetUrl}" style="word-break:break-all">${result.devResetUrl}</a>`;
    }
  } catch (err) {
    statusEl.textContent = err.message || 'Something went wrong.';
    statusEl.style.color = 'var(--red)';
  }
}

/* Called on page load if the URL contains ?resetToken=...&resetEmail=...
   (i.e. the user clicked the link from their reset email) */
function checkForPasswordResetLink() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('resetToken');
  const email = params.get('resetEmail');
  if (token && email) {
    pendingResetToken = token;
    pendingResetEmail = email;
    openModal('reset-password-modal');
    // Clean the sensitive token out of the visible URL/browser history
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

async function submitResetPassword() {
  const pass = document.getElementById('rp-password').value;
  const pass2 = document.getElementById('rp-password2').value;
  const statusEl = document.getElementById('rp-status');

  if (pass.length < 6) {
    statusEl.textContent = 'Password must be at least 6 characters.';
    statusEl.style.color = 'var(--red)';
    return;
  }
  if (pass !== pass2) {
    statusEl.textContent = 'Passwords do not match.';
    statusEl.style.color = 'var(--red)';
    return;
  }
  if (!pendingResetToken || !pendingResetEmail) {
    statusEl.textContent = 'Reset link is invalid. Please request a new one.';
    statusEl.style.color = 'var(--red)';
    return;
  }

  statusEl.textContent = 'Updating…';
  statusEl.style.color = 'var(--txt3)';
  try {
    await api('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email: pendingResetEmail, token: pendingResetToken, newPassword: pass }),
    });
    closeModal('reset-password-modal');
    toast('Password reset! You can now sign in with your new password.', 'success');
    pendingResetToken = null;
    pendingResetEmail = null;
    showPage('login');
  } catch (err) {
    statusEl.textContent = err.message || 'Could not reset password.';
    statusEl.style.color = 'var(--red)';
  }
}

/* ============================================================
   Google Sign-In ("Continue with Google")
   Uses Google Identity Services (loaded via CDN in index.html).
   Renders Google's own button into the given container id, and
   sends the resulting credential to our backend for verification.
   Works for both new users (auto-registers them) and returning
   users (logs them in) — no separate "sign up with Google" flow needed.
============================================================ */
function renderGoogleButton(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (typeof google === 'undefined' || !google.accounts) {
    el.innerHTML = '<div style="font-size:0.75rem;color:var(--txt3)">Google Sign-In unavailable (check your internet connection)</div>';
    return;
  }
  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.includes('YOUR_')) {
    el.innerHTML = '<div style="font-size:0.75rem;color:var(--txt3)">Google Sign-In not configured — set GOOGLE_CLIENT_ID in js/api.js</div>';
    return;
  }

  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: handleGoogleCredential,
  });
  google.accounts.id.renderButton(el, {
    theme: 'outline', size: 'large', width: 320, text: 'continue_with',
  });
}

async function handleGoogleCredential(response) {
  try {
    const { token, user } = await api('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential: response.credential }),
    });
    setToken(token);
    loginSuccess(user);
  } catch (err) {
    toast(err.message || 'Google sign-in failed.', 'error');
  }
}
