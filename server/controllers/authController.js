const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { sendPasswordResetEmail } = require('../utils/email');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/* POST /api/auth/register */
async function register(req, res) {
  try {
    const { name, email, password, phone, cnic, role, dealerName } = req.body;

    if (!name || !email || !password || !phone || !cnic) {
      return res.status(400).json({ message: 'Please fill all required fields.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'An account with this email already exists.' });

    const user = await User.create({
      name,
      email,
      password,
      phone,
      cnic,
      role: ['buyer', 'seller', 'both'].includes(role) ? role : 'buyer', // never 'admin' via public signup
      dealerName,
      status: 'pending',
    });

    const token = signToken(user);
    res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed.', error: err.message });
  }
}

/* POST /api/auth/login */
async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) return res.status(401).json({ message: 'Invalid email or password.' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ message: 'Invalid email or password.' });

    const token = signToken(user);
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
}

/* GET /api/auth/me */
async function getMe(req, res) {
  res.json({ user: req.user.toSafeJSON() });
}

/* PUT /api/auth/me */
async function updateMe(req, res) {
  try {
    const allowed = ['name', 'phone', 'city'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) req.user[field] = req.body[field];
    });
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    res.status(500).json({ message: 'Update failed.', error: err.message });
  }
}

/* POST /api/auth/forgot-password
   Always responds with the same generic success message whether or not the
   email exists — this prevents someone from using this endpoint to check
   which emails are registered on the platform. */
async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const genericResponse = { message: 'If an account exists with that email, a reset link has been sent.' };
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.json(genericResponse); // don't reveal whether the account exists

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    await user.save();

    const clientUrl = process.env.CLIENT_URL_FOR_LINKS || process.env.CLIENT_URL || 'http://localhost:5500';
    const resetUrl = `${clientUrl}/index.html?resetToken=${rawToken}&resetEmail=${encodeURIComponent(user.email)}`;

    const result = await sendPasswordResetEmail(user.email, resetUrl);
    if (result.devMode) {
      // Local dev without email configured — surface the link directly in
      // the API response too, so the flow is testable via Postman/curl
      // without needing to check the server console.
      return res.json({ ...genericResponse, devResetUrl: resetUrl });
    }

    res.json(genericResponse);
  } catch (err) {
    res.status(500).json({ message: 'Could not process password reset request.', error: err.message });
  }
}

/* POST /api/auth/reset-password */
async function resetPassword(req, res) {
  try {
    const { email, token, newPassword } = req.body;
    if (!email || !token || !newPassword) {
      return res.status(400).json({ message: 'Email, token, and new password are all required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      email: email.toLowerCase(),
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
    }

    user.password = newPassword; // pre-save hook hashes this
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully. You can now sign in with your new password.' });
  } catch (err) {
    res.status(500).json({ message: 'Could not reset password.', error: err.message });
  }
}

/* POST /api/auth/google — "Continue with Google" for both login and signup.
   The frontend uses Google Identity Services, which hands us a signed
   "credential" (an ID token) after the user picks their Google account.
   We verify that token with Google, then find-or-create a local user —
   so a brand-new user never has to fill out the registration form at all. */
async function googleAuth(req, res) {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: 'Missing Google credential.' });
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ message: 'Google sign-in is not configured on this server (missing GOOGLE_CLIENT_ID).' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    let user = await User.findOne({ googleId });

    if (!user) {
      // No account linked to this Google ID yet — check if an email/password
      // account already exists with the same email, and link it instead of
      // creating a duplicate.
      user = await User.findOne({ email: email.toLowerCase() });
      if (user) {
        user.googleId = googleId;
        if (!user.avatar) user.avatar = picture;
        await user.save();
      } else {
        user = await User.create({
          name, email, googleId, avatar: picture,
          role: 'buyer', status: 'verified', // Google already verified the email
        });
      }
    }

    const token = signToken(user);
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    res.status(401).json({ message: 'Google sign-in failed. Please try again.', error: err.message });
  }
}

module.exports = { register, login, getMe, updateMe, forgotPassword, resetPassword, googleAuth };
