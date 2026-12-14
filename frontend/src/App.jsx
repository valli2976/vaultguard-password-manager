import React, { useEffect, useMemo, useState } from 'react';

import {
  ShieldCheck,
  LayoutDashboard,
  KeyRound,
  LockKeyhole,
  Search,
  Plus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Globe,
  Github,
  BriefcaseBusiness,
  Shield,
  LogOut,
  RefreshCw,
  Sparkles,
  X,
  ArrowUpRight,
  Check,
  Lock
} from 'lucide-react';

import { seal, open } from './crypto.js';

const API = import.meta.env.VITE_API_URL || '';

function getOrCreateVaultToken() {
  let token = localStorage.getItem('vaultguard_demo_token');

  if (!token) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    token = Array.from(
      bytes,
      b => b.toString(16).padStart(2, '0')
    ).join('');

    localStorage.setItem('vaultguard_demo_token', token);
  }

  return token;
}

export default function App() {
  const [vaultToken] = useState(() => getOrCreateVaultToken());
  const [loading, setLoading] = useState(true);
  const [lockedEnvelope, setLockedEnvelope] = useState(null);

  const [master, setMaster] = useState('');
  const [confirm, setConfirm] = useState('');
  const [vault, setVault] = useState(null);
  const [salt, setSalt] = useState(null);

  const [query, Q] = useState('');
  const [filter, setFilter] = useState('All');
  const [modal, M] = useState(false);

  const [form, F] = useState({
    title: '',
    username: '',
    password: '',
    url: '',
    category: 'Login'
  });

  const [visible, V] = useState({});
  const [toast, T] = useState('');
  const [generated, G] = useState('');

  const note = (s) => {
    T(s);
    setTimeout(() => T(''), 2400);
  };

  async function req(path, opts = {}) {
    const r = await fetch(API + path, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        'X-Vault-Token': vaultToken,
        ...opts.headers
      }
    });

    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw Error(j.detail || 'Request failed');
    }

    return r.json();
  }

  useEffect(() => {
    let cancelled = false;

    async function loadVault() {
      try {
        const r = await req('/api/vault');

        if (cancelled) return;

        if (r.exists) {
          const envelope = JSON.parse(r.envelope);

          setLockedEnvelope(envelope);
          setVault({ locked: envelope });
        } else {
          setVault({ fresh: true, entries: [] });
        }
      } catch (e) {
        if (!cancelled) note(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadVault();

    return () => {
      cancelled = true;
    };
  }, []);

  async function unlock(e) {
    e.preventDefault();

    if (master.length < 12) {
      return note('Master password must have at least 12 characters.');
    }

    if (vault.fresh && master !== confirm) {
      return note('Passwords do not match.');
    }

    try {
      if (vault.locked) {
        const v = await open(vault.locked, master);

        setSalt(vault.locked.salt);
        setLockedEnvelope(vault.locked);
        setVault(v);
      } else {
        const v = { entries: [] };
        const env = await seal(v, master);

        await req('/api/vault', {
          method: 'PUT',
          body: JSON.stringify(env)
        });

        setSalt(env.salt);
        setLockedEnvelope(env);
        setVault(v);
      }
    } catch {
      note('Unable to unlock. Check your master password.');
    }
  }

  async function save(v) {
    const env = await seal(v, master, salt);

    await req('/api/vault', {
      method: 'PUT',
      body: JSON.stringify(env)
    });

    setSalt(env.salt);
    setLockedEnvelope(env);
    setVault(v);
  }

  async function add(e) {
    e.preventDefault();

    if (!form.title || !form.username || !form.password) {
      return note('Fill in website, username and password.');
    }

    try {
      await save({
        entries: [
          ...vault.entries,
          { ...form, id: crypto.randomUUID() }
        ]
      });

      F({
        title: '',
        username: '',
        password: '',
        url: '',
        category: 'Login'
      });

      M(false);
      note('Encrypted and saved.');
    } catch (e) {
      note(e.message);
    }
  }

  async function del(id) {
    if (!window.confirm('Delete this credential?')) {
      return;
    }

    try {
      await save({
        entries: vault.entries.filter(x => x.id !== id)
      });

      note('Deleted successfully.');
    } catch (e) {
      note(e.message);
    }
  }

  function lock() {
    setVault(
      lockedEnvelope
        ? { locked: lockedEnvelope }
        : { fresh: true, entries: [] }
    );

    setMaster('');
    setConfirm('');
    setSalt(null);
    setFilter('All');
  }

  function gen() {
    const chars =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+';

    G(
      Array.from(
        crypto.getRandomValues(new Uint32Array(22)),
        n => chars[n % chars.length]
      ).join('')
    );
  }

  async function copy(s) {
    try {
      await navigator.clipboard.writeText(s);
      note('Copied to clipboard.');
    } catch {
      note('Clipboard unavailable.');
    }
  }

  const entries = vault?.entries || [];

  const shown = useMemo(() => {
    return entries.filter(x => {
      const matchesCategory =
        filter === 'All' || x.category === filter;

      const matchesSearch =
        (x.title + x.username + x.url)
          .toLowerCase()
          .includes(query.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [entries, query, filter]);

  if (loading) {
    return (
      <div className="auth">
        <p>Loading your private vault...</p>
      </div>
    );
  }

  if (!vault) {
    return (
      <div className="auth">
        <p>
          Unable to connect to VaultGuard.
          Please refresh and try again.
        </p>
      </div>
    );
  }

  if (vault.locked || vault.fresh) {
    return (
      <Auth
        title={
          vault.fresh
            ? 'Create your master key.'
            : 'Unlock your vault.'
        }
        subtitle={
          vault.fresh
            ? 'Choose a strong master password. It is used only in this browser.'
            : 'Your encrypted vault is ready. Enter your master password.'
        }
        value={master}
        set={setMaster}
        confirm={vault.fresh ? confirm : null}
        setConfirm={setConfirm}
        submit={unlock}
        button={
          vault.fresh
            ? 'Create encrypted vault'
            : 'Unlock vault'
        }
      />
    );
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          <div className="brandicon">
            <ShieldCheck />
          </div>

          <div>
            <b>VaultGuard</b>
            <small>SECURE PASSWORD MANAGER</small>
          </div>
        </div>

        <label>WORKSPACE</label>

        <div
          className={`nav ${filter === 'All' ? 'active' : ''}`}
          onClick={() => setFilter('All')}
        >
          <LayoutDashboard />
          All items
          <span>{entries.length}</span>
        </div>

        <label>CATEGORIES</label>

        <div
          className={`nav ${filter === 'Login' ? 'active' : ''}`}
          onClick={() => setFilter('Login')}
        >
          <KeyRound />
          Logins
        </div>

        <div
          className={`nav ${filter === 'Secure note' ? 'active' : ''}`}
          onClick={() => setFilter('Secure note')}
        >
          <LockKeyhole />
          Secure notes
        </div>

        <div
          className="nav"
          onClick={() => note('Security overview is coming soon.')}
        >
          <Shield />
          Security
        </div>

        <div className="sidebottom">
          <div className="protect">
            <ShieldCheck />
            <b>Your vault is protected</b>
            <p>
              Credentials are encrypted in your browser before saving.
            </p>
            <small>● ENCRYPTION ACTIVE</small>
          </div>

          <div className="nav" onClick={lock}>
            <LogOut />
            Lock vault
          </div>

          <div className="profile">
            <div className="avatar">V</div>
            <div>
              <b>Personal vault</b>
              <small>Single-user demo</small>
            </div>
          </div>
        </div>
      </aside>

      <main>
        <header>
          <span>
            Workspace /{' '}
            <b>
              {filter === 'All'
                ? 'All items'
                : filter === 'Login'
                  ? 'Logins'
                  : 'Secure notes'}
            </b>
          </span>

          <div className="pill">● Vault unlocked</div>

          <button className="ghost" onClick={lock}>
            <Lock />
          </button>
        </header>

        <section>
          <div className="welcome">
            <div>
              <small>YOUR PRIVATE SPACE</small>
              <h1>Welcome back<span>.</span></h1>
              <p>
                Everything you need to stay secure,
                all in one place.
              </p>
            </div>

            <button className="primary" onClick={() => M(true)}>
              <Plus /> Add new item
            </button>
          </div>

          <div className="stats">
            <Stat
              icon={<KeyRound />}
              label="Total passwords"
              value={entries.length}
              detail="Saved in your vault"
            />

            <Stat
              icon={<ShieldCheck />}
              label="Vault security"
              value="Strong"
              detail="AES-256-GCM encryption"
            />

            <Stat
              icon={<Lock />}
              label="Storage"
              value="Encrypted"
              detail="Browser-side encryption"
            />
          </div>

          <div className="sectionhead">
            <div>
              <h2>Your password vault</h2>
              <p>
                Manage and organize your saved credentials.
              </p>
            </div>
            <span>VIEW ALL ↗</span>
          </div>

          <div className="toolbar">
            <div className="search">
              <Search />
              <input
                placeholder="Search websites, usernames..."
                value={query}
                onChange={e => Q(e.target.value)}
              />
            </div>

            <button className="secondary" onClick={() => Q('')}>
              Reset search
            </button>
          </div>

          <div className="table">
            <div className="thead">
              <span>NAME</span>
              <span>USERNAME</span>
              <span>CATEGORY</span>
              <span>PASSWORD</span>
              <span></span>
            </div>

            {shown.length ? (
              shown.map(x => (
                <div className="row" key={x.id}>
                  <div className="site">
                    <div className="siteicon">
                      {x.title.toLowerCase().includes('github') ? (
                        <Github />
                      ) : x.title.toLowerCase().includes('linkedin') ? (
                        <BriefcaseBusiness />
                      ) : (
                        <Globe />
                      )}
                    </div>

                    <div>
                      <b>{x.title}</b>
                      <small>{x.url || x.category}</small>
                    </div>
                  </div>

                  <span>{x.username}</span>

                  <span className="tag">{x.category}</span>

                  <div className="pw">
                    <span>
                      {visible[x.id]
                        ? x.password
                        : '••••••••••••'}
                    </span>

                    <button
                      onClick={() =>
                        V({
                          ...visible,
                          [x.id]: !visible[x.id]
                        })
                      }
                    >
                      {visible[x.id] ? <EyeOff /> : <Eye />}
                    </button>

                    <button onClick={() => copy(x.password)}>
                      <Copy />
                    </button>
                  </div>

                  <button
                    className="delete"
                    onClick={() => del(x.id)}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))
            ) : (
              <div className="empty">
                <div>
                  <LockKeyhole />
                </div>

                <b>
                  {entries.length
                    ? 'No matching credentials'
                    : 'Your vault is ready'}
                </b>

                <p>
                  {entries.length
                    ? 'Try another search or category.'
                    : 'Add your first login to start organizing your digital life.'}
                </p>

                {!entries.length && (
                  <button
                    className="primary"
                    onClick={() => M(true)}
                  >
                    <Plus /> Add your first password
                  </button>
                )}
              </div>
            )}
          </div>

                    <div className="bottom">
            <div className="tip">
              <Sparkles />
              <div>
                <b>Security tip</b>
                <p>
                  Use a unique password for every account.
                  A password manager makes it easier to stay protected.
                </p>
              </div>
            </div>

            <div className="generator">
              <div>
                <small>QUICK TOOL</small>
                <b>Password generator</b>
                <p>Create a strong random password.</p>
              </div>

              <button className="secondary" onClick={gen}>
                <RefreshCw /> Generate
              </button>

              {generated && (
                <div className="generated">
                  <code>{generated}</code>
                  <button onClick={() => copy(generated)}>
                    <Copy />
                  </button>
                </div>
              )}
            </div>
          </div>

          <footer>
            VaultGuard • Your credentials, protected • Portfolio demo
          </footer>
        </section>
      </main>

      {modal && (
        <div className="overlay">
          <form className="modal" onSubmit={add}>
            <div className="modalhead">
              <div>
                <small>NEW CREDENTIAL</small>
                <h2>Add to your vault</h2>
              </div>

              <button
                type="button"
                className="ghost"
                onClick={() => M(false)}
              >
                <X />
              </button>
            </div>

            <label>
              Website or service
              <input
                placeholder="e.g. GitHub"
                value={form.title}
                onChange={e =>
                  F({ ...form, title: e.target.value })
                }
              />
            </label>

            <label>
              Username or email
              <input
                placeholder="name@example.com"
                value={form.username}
                onChange={e =>
                  F({ ...form, username: e.target.value })
                }
              />
            </label>

            <label>
              Password
              <input
                type="password"
                placeholder="Enter password"
                value={form.password}
                onChange={e =>
                  F({ ...form, password: e.target.value })
                }
              />
            </label>

            <label>
              Website URL
              <input
                placeholder="https://example.com"
                value={form.url}
                onChange={e =>
                  F({ ...form, url: e.target.value })
                }
              />
            </label>

            <label>
              Category
              <select
                value={form.category}
                onChange={e =>
                  F({ ...form, category: e.target.value })
                }
              >
                <option>Login</option>
                <option>Secure note</option>
                <option>Card</option>
                <option>Identity</option>
              </select>
            </label>

            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => M(false)}
              >
                Cancel
              </button>

              <button className="primary">
                <LockKeyhole /> Encrypt & save
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check />
          {toast}
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, value, detail }) {
  return (
    <div className="stat">
      <div>{icon}</div>
      <small>{label}</small>
      <b>{value}</b>
      <p>{detail}</p>
    </div>
  );
}

function Auth({
  title,
  subtitle,
  value,
  set,
  confirm,
  setConfirm,
  submit,
  button
}) {
  return (
    <div className="auth">
      <form onSubmit={submit}>
        <div className="brand">
          <div className="brandicon">
            <ShieldCheck />
          </div>

          <div>
            <b>VaultGuard</b>
            <small>SECURE PASSWORD MANAGER</small>
          </div>
        </div>

        <div className="heroicon">
          <ShieldCheck />
        </div>

        <small className="eyebrow">
          YOUR DIGITAL LIFE, PROTECTED
        </small>

        <h1>{title}</h1>
        <p>{subtitle}</p>

        <label>
          Master password

          <input
            type="password"
            value={value}
            onChange={e => set(e.target.value)}
            placeholder="At least 12 characters"
            required
            minLength={12}
          />
        </label>

        {confirm !== undefined && confirm !== null && (
          <label>
            Confirm master password

            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Re-enter master password"
              required
            />
          </label>
        )}

        <button className="primary wide">
          {button}
          <ArrowUpRight />
        </button>

        <div className="authfoot">
          <Lock />
          Protected connection • Encrypted vault
        </div>
      </form>
    </div>
  );
}
