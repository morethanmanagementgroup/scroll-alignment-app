// Digital delivery: which file in the PRIVATE "products" bucket each
// downloadable entitlement serves. Shared by the download route and the
// readiness check that decides whether digital checkout can open.
import 'server-only'
import { getAdminClient } from '@/lib/server/auth'

export const DOWNLOAD_FILES: Record<string, { env: string; fallback: string; name: string }> = {
  brainz365_digital: { env: 'B365_DIGITAL_FILE', fallback: 'brainz365/Brainz365_Digital_Journal.pdf', name: 'Brainz365-Digital-Journal.pdf' },
}

export function downloadPathFor(entitlement: string): string | null {
  const f = DOWNLOAD_FILES[entitlement]
  return f ? process.env[f.env] || f.fallback : null
}

/** True when the delivery file for this entitlement exists in storage. */
export async function deliveryFileReady(entitlement: string): Promise<boolean> {
  const path = downloadPathFor(entitlement)
  if (!path) return false
  try {
    const slash = path.lastIndexOf('/')
    const dir = slash >= 0 ? path.slice(0, slash) : ''
    const name = slash >= 0 ? path.slice(slash + 1) : path
    const { data, error } = await getAdminClient().storage.from('products').list(dir, { search: name, limit: 10 })
    return !error && !!data?.some(o => o.name === name)
  } catch {
    return false
  }
}
