// ─── TYPES ────────────────────────────────────────────────────────────────────

export interface Container {
  name: string;
  image: string;
  status: "running" | "stopped" | "restarting";
  uptime: string;
}

export interface Backup {
  filename: string;
  date: string;
  sizeMb: number;
  status: string;
}

export interface Client {
  id: string;
  name: string;
  ip: string;
  agentPort: number;
  agentToken: string;
  sshUser: string;
  sshPort: number;
  sshAuthType: "key" | "password";
  urlApp: string;
  urlWeb: string;
  plan: string;
  contact: string;
  notes: string;
  owncloudFolder: string;
  version: string;
  latestAvailable: string;
  status: "online" | "degraded" | "offline" | "unknown";
  pendingUpdate: boolean;
  cpu: number;
  ram: number;
  disk: number;
  uptime: string;
  lastSeen: string;
  history: boolean[];
  containers: Container[];
  backups: Backup[];
  logs: Array<{ line: string } | string>;
}

export interface Settings {
  owncloud_url?: string;
  owncloud_user?: string;
  owncloud_pass?: string;
  owncloud_pass_set?: boolean;
}

// ─── User ─────────────────────────────────────────────────────────────────────
export type Role = 'admin' | 'operator' | 'viewer';

export interface User {
  id: number;
  username: string;
  role: Role;
  fullName?: string;
  email?: string;
  createdAt: string;
}

export interface AuthPayload {
  token: string;
  username: string;
  role: Role;
}