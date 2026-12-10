/* CinePrime — sessão única, persistida e compartilhada entre todos os módulos. */
(function () {
  'use strict';
  const STORAGE_KEY = 'sb-ajfqoixqewykognhzgls-auth-token';
  const MIRROR_KEY = 'cineprime-shared-session-v1';
  const attachedClients = new WeakSet();
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  function readStoredSession(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const session = parsed?.currentSession || parsed?.session || parsed;
      return session?.access_token && session?.refresh_token ? session : null;
    } catch (_) {
      return null;
    }
  }

  function mirrorSession(session) {
    if (!session?.access_token || !session?.refresh_token) return;
    try {
      window.localStorage.setItem(MIRROR_KEY, JSON.stringify({
        currentSession: {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          token_type: session.token_type || 'bearer',
          expires_at: session.expires_at || null,
          user: session.user || null
        },
        saved_at: Date.now()
      }));
    } catch (error) {
      console.warn('CinePrime: não foi possível espelhar a sessão no armazenamento local.', error);
    }
  }

  function clearMirror() {
    try { window.localStorage.removeItem(MIRROR_KEY); } catch (_) {}
  }

  function attach(client) {
    if (!client?.auth || attachedClients.has(client)) return;
    attachedClients.add(client);
    client.auth.onAuthStateChange((event, session) => {
      if (session?.access_token && session?.refresh_token) {
        mirrorSession(session);
      } else if (event === 'SIGNED_OUT') {
        clearMirror();
      }
    });
  }

  async function getSession(client, options) {
    if (!client?.auth) return null;
    attach(client);

    const opts = options || {};
    const retries = Math.max(1, Number(opts.retries) || 8);
    const delay = Math.max(100, Number(opts.delayMs) || 250);
    let lastError = null;

    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const result = await client.auth.getSession();
        const current = result?.data?.session;
        if (current?.user) {
          mirrorSession(current);
          return current;
        }
        if (result?.error) lastError = result.error;

        const primary = readStoredSession(STORAGE_KEY);
        const mirror = readStoredSession(MIRROR_KEY);
        const candidates = [primary, mirror].filter((session, index, all) =>
          session && all.findIndex(other =>
            other?.refresh_token === session.refresh_token
          ) === index
        );

        for (const saved of candidates) {
          try {
            const restored = await client.auth.setSession({
              access_token: saved.access_token,
              refresh_token: saved.refresh_token
            });
            if (!restored.error && restored.data?.session?.user) {
              mirrorSession(restored.data.session);
              return restored.data.session;
            }
            if (restored.error) lastError = restored.error;
          } catch (error) {
            lastError = error;
          }
        }
      } catch (error) {
        lastError = error;
      }

      if (attempt + 1 < retries) await wait(delay);
    }

    if (lastError) console.warn('CinePrime: sessão compartilhada não recuperada.', lastError);
    return null;
  }

  window.CinePrimeAuth = Object.freeze({
    storageKey: STORAGE_KEY,
    mirrorKey: MIRROR_KEY,
    attach,
    getSession
  });
})();