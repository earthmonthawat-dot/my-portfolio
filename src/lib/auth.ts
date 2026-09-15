export type AuthUser = {
  username: string;
  name: string;
  role: 'admin';
};

export type LoginSession = {
  username: string;
  loggedInAt: string;
};

export type LoginValidationResult = {
  valid: boolean;
  user?: AuthUser;
  message?: string;
};

export const AUTH_STORAGE_KEY = 'portfolio-auth-session';

const AUTH_USERS: Record<string, AuthUser> = {
  admin: {
    username: 'admin',
    name: 'Admin',
    role: 'admin',
  },
};

export function validateLoginCredentials(username: string, password: string): LoginValidationResult {
  const trimmedUsername = username.trim();
  const trimmedPassword = password.trim();

  if (!trimmedUsername || !trimmedPassword) {
    return {
      valid: false,
      message: 'Username and password are required.',
    };
  }

  const user = AUTH_USERS[trimmedUsername];
  if (!user) {
    return {
      valid: false,
      message: 'Invalid username or password.',
    };
  }

  if (trimmedPassword !== 'admin123') {
    return {
      valid: false,
      message: 'Invalid username or password.',
    };
  }

  return {
    valid: true,
    user,
  };
}

export function buildSession(username: string): LoginSession {
  return {
    username,
    loggedInAt: new Date().toISOString(),
  };
}

export function getStoredSession(): LoginSession | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const storedValue = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (!storedValue) {
    return null;
  }

  try {
    const parsedValue = JSON.parse(storedValue) as Partial<LoginSession>;
    if (!parsedValue.username || !parsedValue.loggedInAt) {
      return null;
    }

    return {
      username: parsedValue.username,
      loggedInAt: parsedValue.loggedInAt,
    };
  } catch {
    return null;
  }
}

export function saveSession(session: LoginSession): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}
