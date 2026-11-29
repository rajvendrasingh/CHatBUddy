import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  setAuthCookies,
  clearAuthCookies,
} from '../utils/jwt.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendPasswordResetEmail } from '../utils/email.js';

// @POST /api/v1/auth/register
export const register = asyncHandler(async (req, res) => {
  const { username, displayName, email, password } = req.body;

  const existingEmail = await User.findOne({ email: email.toLowerCase() });
  if (existingEmail) return errorResponse(res, 409, 'Email already registered');

  const existingUsername = await User.findOne({ username: username.toLowerCase() });
  if (existingUsername) return errorResponse(res, 409, 'Username already taken');

  const user = await User.create({
    username: username.toLowerCase(),
    displayName,
    email: email.toLowerCase(),
    passwordHash: password,
  });

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = await generateRefreshToken(user._id, {
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });

  setAuthCookies(res, accessToken, refreshToken);

  return successResponse(res, 201, 'Account created successfully', {
    user: {
      _id: user._id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      avatar: user.avatar,
      about: user.about,
      role: user.role,
      theme: user.theme,
      privacySettings: user.privacySettings,
      notificationSettings: user.notificationSettings,
    },
    accessToken,
  });
});

// @POST /api/v1/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) return errorResponse(res, 401, 'Invalid email or password');

  if (!user.isActive) return errorResponse(res, 403, 'Your account has been deactivated');

  const isMatch = await user.comparePassword(password);
  if (!isMatch) return errorResponse(res, 401, 'Invalid email or password');

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = await generateRefreshToken(user._id, {
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });

  setAuthCookies(res, accessToken, refreshToken);

  return successResponse(res, 200, 'Login successful', {
    user: {
      _id: user._id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      avatar: user.avatar,
      about: user.about,
      role: user.role,
      theme: user.theme,
      isOnline: user.isOnline,
      privacySettings: user.privacySettings,
      notificationSettings: user.notificationSettings,
    },
    accessToken,
  });
});

// @POST /api/v1/auth/google
export const googleLogin = asyncHandler(async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return errorResponse(res, 503, 'Google sign-in is not configured');

  const { credential } = req.body;
  let payload;

  try {
    const ticket = await new OAuth2Client().verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch (error) {
    if (
      (error.response && ![400, 401].includes(error.response.status)) ||
      ['ENOTFOUND', 'ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN'].includes(error.code)
    ) {
      throw error;
    }
    return errorResponse(res, 401, 'Invalid Google credential');
  }

  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    return errorResponse(res, 401, 'Google account email must be verified');
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ googleId: payload.sub });

  if (!user) {
    const existingEmailUser = await User.findOne({ email });
    if (existingEmailUser) {
      return errorResponse(res, 409, 'This email already has an account. Sign in with your email and password.');
    }

    const usernameBase = (email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20) || 'google_user');
    let username;

    do {
      username = `${usernameBase}_${crypto.randomBytes(4).toString('hex')}`;
    } while (await User.exists({ username }));

    const displayName = (payload.name || email.split('@')[0]).trim().slice(0, 50);
    user = await User.create({
      username,
      displayName: displayName.length >= 2 ? displayName : 'Google User',
      email,
      googleId: payload.sub,
      passwordHash: crypto.randomBytes(32).toString('hex'),
      avatar: payload.picture || null,
    });
  }

  if (!user.isActive) return errorResponse(res, 403, 'Your account has been deactivated');

  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = await generateRefreshToken(user._id, {
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });

  setAuthCookies(res, accessToken, refreshToken);

  return successResponse(res, 200, 'Google sign-in successful', {
    user: {
      _id: user._id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      avatar: user.avatar,
      about: user.about,
      role: user.role,
      theme: user.theme,
      isOnline: user.isOnline,
      privacySettings: user.privacySettings,
      notificationSettings: user.notificationSettings,
    },
    accessToken,
  });
});

// @POST /api/v1/auth/logout
export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.refreshToken;
  if (rawRefreshToken) {
    await revokeRefreshToken(rawRefreshToken);
  }
  clearAuthCookies(res);
  return successResponse(res, 200, 'Logged out successfully');
});

// @POST /api/v1/auth/logout-all
export const logoutAll = asyncHandler(async (req, res) => {
  await revokeAllUserTokens(req.user._id);
  clearAuthCookies(res);
  return successResponse(res, 200, 'Logged out from all devices');
});

// @POST /api/v1/auth/refresh
export const refreshToken = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.refreshToken;
  if (!rawToken) return errorResponse(res, 401, 'No refresh token');

  const tokenHash = hashToken(rawToken);
  const storedToken = await RefreshToken.findOne({ tokenHash }).select('+tokenHash');

  if (!storedToken || storedToken.isRevoked || storedToken.expiresAt < new Date()) {
    clearAuthCookies(res);
    return errorResponse(res, 401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(storedToken.user);
  if (!user || !user.isActive) return errorResponse(res, 401, 'User not found');

  // Rotate refresh token
  await revokeRefreshToken(rawToken);
  const newRefreshToken = await generateRefreshToken(user._id, {
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });
  const newAccessToken = generateAccessToken(user._id, user.role);

  setAuthCookies(res, newAccessToken, newRefreshToken);

  return successResponse(res, 200, 'Token refreshed', { accessToken: newAccessToken });
});

// @GET /api/v1/auth/me
export const getMe = asyncHandler(async (req, res) => {
  return successResponse(res, 200, 'User fetched', { user: req.user });
});

// @POST /api/v1/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  // Always return success to prevent email enumeration
  if (!user) {
    return successResponse(res, 200, 'If that email is registered, a reset link has been sent');
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.passwordResetToken = resetTokenHash;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  await sendPasswordResetEmail(user.email, resetUrl, user.displayName);

  return successResponse(res, 200, 'If that email is registered, a reset link has been sent');
});

// @POST /api/v1/auth/reset-password/:token
export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: resetTokenHash,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordHash');

  if (!user) return errorResponse(res, 400, 'Invalid or expired reset token');

  user.passwordHash = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  await revokeAllUserTokens(user._id);
  clearAuthCookies(res);

  return successResponse(res, 200, 'Password reset successful. Please login.');
});
