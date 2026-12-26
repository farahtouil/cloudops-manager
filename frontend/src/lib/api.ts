export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export type Role = 'ADMIN' | 'DEVOPS' | 'VIEWER';

export interface Team {
  id: number;
  name: string;
  members?: User[];
  projects?: Project[];
}

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  team?: Team | null;
}

export interface Environment {
  id: number;
  name: string;
  type: 'dev' | 'staging' | 'prod' | string;
  project?: Project;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  team?: Team | null;
  environments?: Environment[];
  servers?: Server[];
}

export interface Server {
  id: number;
  name: string;
  provider: string;
  region: string;
  cpu: number;
  ram: number;
  storage: number;
  ip: string;
  status: 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | string;
  project?: Project;
  applications?: Application[];
}

export interface Application {
  id: number;
  name: string;
  version: string;
  status: 'RUNNING' | 'STOPPED' | 'ERROR' | string;
  server?: Server;
  environment?: Environment;
}

export interface Metric {
  id: number;
  cpuUsage: number;
  ramUsage: number;
  isUp: boolean;
  timestamp: string;
  server?: Server;
}

export interface AlertRule {
  id: number;
  metricType: 'CPU' | 'RAM' | string;
  threshold: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;
  server?: Server;
}

export interface Alert {
  id: number;
  message: string;
  severity: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | string;
  createdAt: string;
  alertRule?: AlertRule;
}

export interface DashboardSummary {
  counters: {
    totalProjects: number;
    totalServers: number;
    onlineServers: number;
    offlineServers: number;
    totalApplications: number;
    runningApplications: number;
    openAlerts: number;
    acknowledgedAlerts: number;
    avgCpu: number;
    avgRam: number;
  };
  serverSnapshots: Array<{
    serverId: number;
    serverName: string;
    provider: string;
    region: string;
    status: string;
    projectName: string;
    cpuUsage: number;
    ramUsage: number;
    isUp: boolean;
    lastUpdated: string | null;
  }>;
  recentAlerts: Alert[];
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('cloudops_token') : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.message) {
        message = Array.isArray(errBody.message)
          ? errBody.message.join(', ')
          : errBody.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}
