const express = require('express');
const router = express.Router();
const passport = require('passport');
const { register, login, googleCallback, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Local auth routes
router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);

// Google OAuth routes
router.get(
    '/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get(
    '/google/callback',
    passport.authenticate('google', {
        session: false,
        failureRedirect: process.env.FRONTEND_URL + '/login?error=google_auth_failed'
    }),
    googleCallback
);

module.exports = router;