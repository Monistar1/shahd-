/* ==========================================================
   LUXURY AUTH SYSTEM
   SHA-256 PIN Hash · Encrypted Session · Route Guard
   ========================================================== */

(function() {
  'use strict';

  const AUTH_KEY = '_shahd_session_v3';
  const PEPPER = 'shahd_love_2026';
  const SESSION_DURATION = 1000 * 60 * 60 * 4; // 4 hours
  let cachedExpectedHash = null;

  /* ---- Crypto ---- */
  async function sha256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text + PEPPER);
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback for non-secure contexts (file://)
    return fallbackHash(text + PEPPER);
  }

  function fallbackHash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hash = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
    return hash.padStart(64, '0');
  }

  function generateToken() {
    const arr = new Uint8Array(32);
    crypto.getRandomValues(arr);
    return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
  }

  function encryptSession(token, expires) {
    const payload = JSON.stringify({ t: token, e: expires, n: Date.now() });
    let encrypted = '';
    for (let i = 0; i < payload.length; i++) {
      encrypted += String.fromCharCode(payload.charCodeAt(i) ^ PEPPER.charCodeAt(i % PEPPER.length));
    }
    return btoa(encrypted);
  }

  function decryptSession(str) {
    try {
      const decoded = atob(str);
      let decrypted = '';
      for (let i = 0; i < decoded.length; i++) {
        decrypted += String.fromCharCode(decoded.charCodeAt(i) ^ PEPPER.charCodeAt(i % PEPPER.length));
      }
      return JSON.parse(decrypted);
    } catch (e) { return null; }
  }

  /* ---- Public API ---- */
  window.AuthSystem = {
    async validatePin(pin) {
      const hash = await sha256(pin);
      if (!cachedExpectedHash) {
        cachedExpectedHash = await sha256('1093109');
      }
      if (hash !== cachedExpectedHash) return false;

      const expires = Date.now() + SESSION_DURATION;
      const token = generateToken();
      const session = encryptSession(token, expires);
      localStorage.setItem(AUTH_KEY, session);
      sessionStorage.setItem('_active_session', '1');
      return true;
    },

    isAuthenticated() {
      const sessionStr = localStorage.getItem(AUTH_KEY);
      if (!sessionStr) return false;

      const session = decryptSession(sessionStr);
      if (!session || !session.e) return false;

      if (Date.now() > session.e) {
        this.logout();
        return false;
      }
      return true;
    },

    logout() {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem('_active_session');
    },

    guard() {
      if (!this.isAuthenticated()) {
        const returnPage = window.location.pathname.split('/').pop() || 'index.html';
        window.location.replace('pin.html?return=' + encodeURIComponent(returnPage));
        return false;
      }
      return true;
    },

    getReturnUrl() {
      const params = new URLSearchParams(window.location.search);
      return params.get('return') || 'index.html';
    }
  };

  /* ---- Auto-guard on protected pages ---- */
  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body?.dataset?.page;
    const publicPages = ['pin', 'index'];
    if (page && !publicPages.includes(page)) {
      window.AuthSystem.guard();
    }
  });
})();
