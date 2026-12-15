import { cn } from 'cn'
import { EVENT_STATUS_LABEL, urgencyStyle } from '../../utils/format'
import { STATUS_META, URGENCY_META } from './meta'

export function EventStatus({ status, className }) {
  const { icon: Icon, className: tone } = STATUS_META[status] || STATUS_META.triggered
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <Icon className={cn('size-4 shrink-0', tone)} aria-hidden="true" />
      {EVENT_STATUS_LABEL[status]}
    </span>
  )
}

export function UrgencyLabel({ urgency, className }) {
  const { icon: Icon, className: tone } = URGENCY_META[urgency] || URGENCY_META.NORMAL
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <Icon className={cn('size-4 shrink-0', tone)} aria-hidden="true" />
      {urgencyStyle(urgency).label}
    </span>
  )
}
