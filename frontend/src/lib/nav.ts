import type { Role } from './types';

export function homeForRole(role: Role | undefined) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'CLERK') return '/console';
  return '/';
}
