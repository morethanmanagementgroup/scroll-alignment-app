// Role-based admin access. The ADMIN_EMAIL account is always owner;
// other people are granted roles in the admin_users table.
import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_EMAIL, getAdminClient, getAuthUser, AuthUser } from './auth'

export type AdminRole = 'owner' | 'admin' | 'editor' | 'support'
const RANK: Record<AdminRole, number> = { support: 1, editor: 2, admin: 3, owner: 4 }

export async function adminRoleOf(email: string): Promise<AdminRole | null> {
  if (email && email === ADMIN_EMAIL) return 'owner'
  try {
    const { data } = await getAdminClient().from('admin_users').select('role').eq('email', email).maybeSingle()
    return (data?.role as AdminRole) ?? null
  } catch {
    return null
  }
}

/** Require at least `min` role. */
export async function requireAdmin(req: NextRequest, min: AdminRole = 'editor'):
  Promise<{ ok: true; user: AuthUser; role: AdminRole } | { ok: false; response: NextResponse }> {
  const user = await getAuthUser(req)
  if (!user) return { ok: false, response: NextResponse.json({ error: 'Sign in required' }, { status: 401 }) }
  const role = await adminRoleOf(user.email)
  if (!role || RANK[role] < RANK[min]) return { ok: false, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { ok: true, user, role }
}

export function atLeast(role: AdminRole, min: AdminRole) {
  return RANK[role] >= RANK[min]
}
