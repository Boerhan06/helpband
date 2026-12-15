import { Badge } from '@/components/ui/badge'
import { urgencyStyle } from '../utils/format'

const VARIANT = { NORMAL: 'normal', HIGH: 'high', CRITICAL: 'critical' }

// Badge urgensi; offline menggantikan urgensi karena datanya sudah lama.
export default function StatusBadge({ urgency, offline = false, stale = false}) {
  if (stale) return <Badge variant="offline">Offline · Data Kedaluwarsa</Badge>
  if (offline) return <Badge variant="offline">Offline</Badge>
  return <Badge variant={VARIANT[urgency] || 'normal'}>{urgencyStyle(urgency).label}</Badge>
}
