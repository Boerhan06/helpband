import { useNow } from '../hooks/useNow'
import { lastInferenceMs } from '../utils/status'
import { compassLabel, formatTime, timeAgo, urgencyStyle } from '../utils/format'

const show = (value, unit = '') => (value == null ? '-' : `${value}${unit}`)
const yesNo = (value, yes, no) => (value == null ? '-' : value ? yes : no)

function groups(device, events, deviceId) {
  return [
    {
      title: 'Perangkat',
      rows: [
        ['ID', deviceId],
        ['Status', device.stale ? 'Offline' : device.status === 'ONLINE' ? 'Online' : 'Offline'],
        ['Baterai', device.battery_pct == null ? 'Tanpa ADC' : show(device.battery_pct, '%')],
        ['Terakhir aktif', `${timeAgo(device.last_seen_ms)} · ${formatTime(device.last_seen_ms)}`],
      ],
    },
    {
      title: 'Sensor & SOS',
      rows: [
        ['Detak jantung', show(device.bpm, ' BPM')],
        ['Sensor BPM', yesNo(device.bpm_valid, 'Valid', 'Error')],
        ['Sensor IMU', device.imu_valid === false ? 'Error' : device.imu_valid === true ? 'Valid' : '-'],
        ['Status SOS', `${yesNo(device.sos_active, 'Aktif', 'Aman')} · ${device.urgency ? urgencyStyle(device.urgency).label : '-'}`],
      ],
    },
    {
      title: 'Model TinyML',
      rows: [
        ['Versi', show(device.model_version)],
        ['Inferensi', show(lastInferenceMs(events), ' ms')],
      ],
    },
    {
      title: 'Orientasi',
      rows: [
        ['Arah', compassLabel(device.compass_dir)],
        ['Heading', show(device.heading_deg, '°')],
        ['Roll / Pitch', `${show(device.roll_deg, '°')} / ${show(device.pitch_deg, '°')}`],
      ],
    },
  ]
}

// Semua field dari devices/<deviceId>.
export default function DevicePage({ device, events, deviceId }) {
  useNow()
  if (!device) return null

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {groups(device, events, deviceId).map(({ title, rows }) => (
        <section key={title} className="rounded-xl border bg-card p-5">
          <h2 className="mb-2 text-lg font-medium">{title}</h2>
          <dl className="text-sm">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-t py-2.5 first:border-0"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
