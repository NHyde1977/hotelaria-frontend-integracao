import { apiRequest } from './api.js';

const sessionKey = 'vista-do-paraiso.session';

export function readSession() {
  try {
    const user = JSON.parse(
      localStorage.getItem(sessionKey) ??
      sessionStorage.getItem(sessionKey)
    );

    if (!user?.id || !user?.token || !user?.expiresAt) {
      return null;
    }

    if (Date.now() >= user.expiresAt) {
      saveSession(null);
      return null;
    }

    return user;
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

export async function authenticateDemo({
  register,
  admin,
  name,
  email,
  password,
  cpf,
  birthDate,
  sex
}) {
  try {
    if (register) {
      await apiRequest('/usuarios', {
        method: 'POST',
        body: {
          nome: name,
          email,
          senha: password,
          cpf,
          data_nascimento: birthDate,
          sexo: sex
        }
      });

      return { success: true };
    }

    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: {
        email,
        senha: password
      }
    });

    const usuario = result.usuario;
    const roles = usuario.roles || [];
    const isAdmin = roles.includes('ADMIN');

    if (admin && !isAdmin) {
      return {
        error: 'Este usuário não possui permissão administrativa.'
      };
    }

    if (!admin && !roles.includes('HOSPEDE')) {
      return {
        error: 'Utilize a opção de login administrativo.'
      };
    }

    return {
      user: {
        id: usuario.id,
        name: usuario.nome,
        email: usuario.email,
        role: isAdmin ? 'admin' : 'guest',
        roles,
        token: result.token,
        expiresAt: Date.now() + 60 * 60 * 1000
      }
    };

  } catch (error) {
    return {
      error: error.message || 'Não foi possível realizar a autenticação.'
    };
  }
}