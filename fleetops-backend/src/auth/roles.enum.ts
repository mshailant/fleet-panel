export enum Role {
  Admin    = 'admin',
  Operator = 'operator',
  Viewer   = 'viewer',
}

// What each role can do
export const RolePermissions: Record<Role, string[]> = {
  [Role.Admin]: [
    'clients:read', 'clients:write', 'clients:delete',
    'agent:update', 'agent:rollback', 'agent:restart', 'agent:backup', 'agent:logs',
    'settings:read', 'settings:write',
    'users:read', 'users:write', 'users:delete',
  ],
  [Role.Operator]: [
    'clients:read',
    'agent:restart', 'agent:logs',
  ],
  [Role.Viewer]: [
    'clients:read',
    'agent:logs',
  ],
};

export function hasPermission(role: Role, permission: string): boolean {
  return RolePermissions[role]?.includes(permission) ?? false;
}
