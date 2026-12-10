/* CinePrime — armazenamento de sessão compartilhado entre todos os módulos. */
(function () {
  'use strict';
  const STORAGE_KEY = 'sb-ajfqoixqewykognhzgls-auth-token';
  const MIRROR_KEY = 'cineprime-shared-session-v2';
  const attachedClients = new WeakSet();
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  function safeRead(storage, key) {
    try { return storage.getItem(key); } catch (_) { return null; }
  }
  function safeWrite(storage, key, value) {
    try { storage.setItem(key, value); return true; } catch (_) { return false; }
  }
  function safeRemove(storage, key) {
    try { storage.removeItem(key); } catch (_) {}
  }

  /* Supabase reads/writes the same key in both stores. localStorage survives
     browser restarts; sessionStorage is the same-tab fallback during navigation. */
  const storage = Object.freeze({
    getItem(key) {
      const local = safeRead(window.localStorage, key);
      const tab = safeRead(window.sessionStorage, key);
      const value = local || tab || null;
      if (value && !local) safeWrite(window.localStorage, key, value);
      if (value && !tab) safeWrite(window.sessionStorage, key, value);
      return value;
    },
    setItem(key, value) {
      const localOk = safeWrite(window.localStorage, key, value);
      const tabOk = safeWrite(window.sessionStorage, key, value);
      if (!localOk && !tabOk) throw new Error('O navegador bloqueou o armazenamento da sessão do CinePrime.');
    },
    removeItem(key) {
      safeRemove(window.localStorage, key);
      safeRemove(window.sessionStorage, key);
    }
  });

  function decodeStored(raw) {
    if (!raw) return null;
    try {
      if (raw.startsWith('base64-')) {
        const binary = atob(raw.slice(7));
        const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
        raw = new TextDecoder().decode(bytes);
      }
      const parsed = JSON.parse(raw);
      const session = parsed?.currentSession || parsed?.session || parsed;
      return session?.access_token && session?.refresh_token ? session : null;
    } catch (_) {
      return null;
    }
  }

  function readStoredSession(key) {
    return decodeStored(safeRead(window.localStorage, key))
      || decodeStored(safeRead(window.sessionStorage, key));
  }

  function persistSession(session) {
    if (!session?.access_token || !session?.refresh_token) return;
    const serialized = JSON.stringify({
      currentSession: {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        token_type: session.token_type || 'bearer',
        expires_at: session.expires_at || null,
        user: session.user || null
      },
      saved_at: Date.now()
    });
    safeWrite(window.localStorage, MIRROR_KEY, serialized);
    safeWrite(window.sessionStorage, MIRROR_KEY, serialized);
  }

  function clearMirror() {
    safeRemove(window.localStorage, MIRROR_KEY);
    safeRemove(window.sessionStorage, MIRROR_KEY);
  }

  function attach(client) {
    if (!client?.auth || attachedClients.has(client)) return;
    attachedClients.add(client);
    client.auth.onAuthStateChange((event, session) => {
      if (session?.access_token && session?.refresh_token) {
        persistSession(session);
      } else if (event === 'SIGNED_OUT') {
        clearMirror();
      }
    });
  }

  async function getSession(client, options) {
    if (!client?.auth) return null;
    attach(client);
    const opts = options || {};
    const retries = Math.max(1, Number(opts.retries) || 10);
    const delay = Math.max(100, Number(opts.delayMs) || 250);
    let lastError = null;

    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const result = await client.auth.getSession();
        const current = result?.data?.session;
        if (current?.user) {
          persistSession(current);
          return current;
        }
        if (result?.error) lastError = result.error;

        const candidates = [
          readStoredSession(STORAGE_KEY),
          readStoredSession(MIRROR_KEY)
        ].filter((session, index, all) =>
          session && all.findIndex(other => other?.refresh_token === session.refresh_token) === index
        );

        for (const saved of candidates) {
          try {
            const restored = await client.auth.setSession({
              access_token: saved.access_token,
              refresh_token: saved.refresh_token
            });
            if (!restored.error && restored.data?.session?.user) {
              persistSession(restored.data.session);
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
    storage,
    attach,
    persistSession,
    getSession
  });
})();