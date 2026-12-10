import { UserProfile } from '../store/useAppStore';

export interface RolePolicySpec {
  label: string;
  workspace: 'public' | 'official';
  landingRoute: string;
  scopeType: string;
  capabilities: string[];
}

export const ROLE_POLICIES: Record<string, RolePolicySpec> = {
  ANONYMOUS: {
    label: 'Guest (Read-Only)',
    workspace: 'public',
    landingRoute: '/',
    scopeType: 'PUBLIC',
    capabilities: ['public:read'],
  },
  CITIZEN_REGISTERED: {
    label: 'Citizen (OTP Only)',
    workspace: 'public',
    landingRoute: '/citizen/dashboard',
    scopeType: 'SELF',
    capabilities: ['public:read', 'citizen:submit', 'citizen:comment', 'citizen:dashboard', 'dpdp:self'],
  },
  CITIZEN_VERIFIED: {
    label: 'Verified Citizen (e-KYC)',
    workspace: 'public',
    landingRoute: '/citizen/dashboard',
    scopeType: 'SELF',
    capabilities: ['public:read', 'citizen:submit', 'citizen:comment', 'citizen:endorse', 'citizen:dashboard', 'dpdp:self'],
  },
  NODAL_OFFICER: {
    label: 'Dept Nodal Officer (MAWS)',
    workspace: 'official',
    landingRoute: '/official/nodal',
    scopeType: 'DEPARTMENT',
    capabilities: ['public:read', 'cockpit:read', 'dossier:read', 'nodal:inbox', 'atr:draft', 'atr:publish', 'directive:update', 'field:verify'],
  },
  DISTRICT_COLLECTOR: {
    label: 'District Collector (Madurai)',
    workspace: 'official',
    landingRoute: '/official/cockpit',
    scopeType: 'DISTRICT',
    capabilities: ['public:read', 'cockpit:read', 'dossier:read', 'nodal:inbox', 'directive:issue', 'directive:update', 'analytics:read', 'analytics:export', 'blocker:manage', 'decision:record', 'field:verify', 'pii:reveal'],
  },
  EXECUTIVE_VIEWER: {
    label: 'CMO / Executive Viewer',
    workspace: 'official',
    landingRoute: '/official/executive',
    scopeType: 'STATE_AGGREGATE',
    capabilities: ['public:read', 'cockpit:read', 'dossier:read', 'directive:issue', 'analytics:read', 'analytics:export', 'blocker:manage', 'decision:record', 'assembly:read', 'audit:read', 'pii:reveal'],
  },
  AI_MODERATOR: {
    label: 'AI Moderator (HITL)',
    workspace: 'official',
    landingRoute: '/official/moderation',
    scopeType: 'MODERATION_QUEUE',
    capabilities: ['public:read', 'moderation:read', 'moderation:decide', 'moderation:drift'],
  },
  CONTENT_ADMIN: {
    label: 'Content Admin (Draft Only)',
    workspace: 'official',
    landingRoute: '/official/cms',
    scopeType: 'DEPARTMENT',
    capabilities: ['public:read', 'cms:draft', 'cms:read'],
  },
  DEPT_ADMIN_DPMU: {
    label: 'DPMU CMS Admin',
    workspace: 'official',
    landingRoute: '/official/cms',
    scopeType: 'DEPARTMENT',
    capabilities: ['public:read', 'cms:draft', 'cms:read', 'cms:publish', 'cms:hygiene', 'moderation:read'],
  },
  LA_SECRETARIAT: {
    label: 'Assembly Secretariat (5L)',
    workspace: 'official',
    landingRoute: '/official/assembly',
    scopeType: 'ASSEMBLY_5L',
    capabilities: ['public:read', 'assembly:read', 'assembly:export', 'dossier:read'],
  },
  SUPER_ADMIN: {
    label: 'Super Admin (TNeGA)',
    workspace: 'official',
    landingRoute: '/official/admin',
    scopeType: 'SYSTEM',
    capabilities: ['*'],
  },
};

export function can(user: UserProfile | null, capability: string): boolean {
  const role = user?.role || 'ANONYMOUS';
  const spec = ROLE_POLICIES[role] || ROLE_POLICIES.ANONYMOUS;
  return spec.capabilities.includes('*') || spec.capabilities.includes(capability);
}

export function getLandingRoute(role?: string | null): string {
  const spec = ROLE_POLICIES[role || 'ANONYMOUS'] || ROLE_POLICIES.ANONYMOUS;
  return spec.landingRoute;
}

export function getScopeSummary(user: UserProfile | null): string {
  if (!user) return 'Public Read-Only · Statewide Public Records';
  if (user.role === 'DISTRICT_COLLECTOR') {
    return `District Scoped: ${user.district_name_en || user.district_id} District · All Departments`;
  }
  if (['NODAL_OFFICER', 'DEPT_ADMIN_DPMU', 'CONTENT_ADMIN'].includes(user.role)) {
    return `Department Scoped: ${user.department_name_en || user.department_id} ${user.role === 'CONTENT_ADMIN' ? '(Draft-Only)' : ''}`;
  }
  if (user.role === 'EXECUTIVE_VIEWER') return 'Statewide Executive Aggregate · Zero Citizen PII';
  if (user.role === 'LA_SECRETARIAT') return 'Legislative Assembly 5-Lakh Referred Petitions Only (Procedural)';
  if (user.role === 'AI_MODERATOR') return 'Statewide HITL Moderation & Appeals Queue';
  if (user.role === 'SUPER_ADMIN') return 'System Administration & Hash-Chained Audit Scope';
  return 'Personal Citizen Scope';
}
