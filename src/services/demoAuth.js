const sessionKey = 'vista-do-paraiso.demo-session';
const accounts = new Map();

export function readSession() {
  try {
    const user = JSON.parse(localStorage.getItem(sessionKey) ?? sessionStorage.getItem(sessionKey));
    return typeof user?.name === 'string' && typeof user.email === 'string' ? user : null;
  } catch {
    return null;
  }
}

export function saveSession(user, remember) {
  localStorage.removeItem(sessionKey);
  sessionStorage.removeItem(sessionKey);
  if (user) {
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(sessionKey, JSON.stringify(user));
  }
}

async function fingerprint(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).join(',');
}

export async function authenticateDemo({ register, admin, name, email, password }) {
  const adminEmail = 'admin@vistadoparaiso.com';
  if (admin) {
    return email === adminEmail && password === 'admin123'
      ? { user: { name: 'Administrador', email, role: 'admin' } }
      : { error: 'Credenciais administrativas inválidas.' };
  }
  const isDemoAccount = email === 'carlos.sf@gmail.com';
  if (register) {
    const digest = await fingerprint(password);
    if (isDemoAccount || email === adminEmail || accounts.has(email)) return { error: 'Este e-mail já está cadastrado.' };
    const user = { name, email };
    accounts.set(email, { user, digest });
    return { user };
  }
  if (isDemoAccount && password === 'demo123') return { user: { name: 'Carlos', email } };
  const account = accounts.get(email);
  if (account && account.digest === await fingerprint(password)) return { user: account.user };
  return { error: 'E-mail ou senha inválidos.' };
}
