// Phase 4 hardening: rate-limit authentication endpoints to blunt
// credential-stuffing and brute-force attempts. Tests disable the limiter
// entirely (NODE_ENV === 'test') because supertest fires requests from a
// single synthetic address and would otherwise trip the limit.

const rateLimit = require('express-rate-limit');

const isTest = process.env.NODE_ENV === 'test';

const noop = (_req, _res, next) => next();

const authLimiter = isTest
  ? noop
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Too many authentication attempts, try again later.' },
    });

const writeLimiter = isTest
  ? noop
  : rateLimit({
      windowMs: 60 * 1000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Too many requests, slow down.' },
    });

module.exports = { authLimiter, writeLimiter };
