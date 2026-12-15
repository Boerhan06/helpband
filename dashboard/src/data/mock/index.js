import { createConversations } from './chats'
import { createDeviceMeta, createDevices } from './devices'
import { createEvents } from './events'
import { createIntegrations } from './integrations'
import { createNotifications } from './notifications'
import { SAMPLE_SOS } from './options'
import { createUsers } from './users'

export const STORE_VERSION = 4 // naik jika bentuk data berubah; data lama di localStorage diabaikan

// Seluruh state awal mode demo. Waktu dihitung mundur dari `now`.
export function createMockState(now = Date.now()) {
  const devices = createDevices(now)
  const { eventsByDevice, nextSeq } = SAMPLE_SOS
    ? createEvents(now)
    : { eventsByDevice: Object.fromEntries(Object.keys(devices).map((id) => [id, {}])), nextSeq: 1001 }
  return {
    version: STORE_VERSION,
    devices,
    deviceMeta: createDeviceMeta(),
    eventsByDevice,
    nextSeq,
    users: createUsers(now),
    notifications: createNotifications(now),
    conversations: createConversations(now),
    integrations: createIntegrations(),
    settings: {
      simRunning: true,
      simIntervalMs: 2000,
      simRandomSos: true,
      maintenance: false,
      bpmLow: 50,
      bpmHigh: 110,
      offlineTimeoutS: 60,
    },
  }
}

export { createBpmHistory, BASE_BPM } from './devices'
export { newSimulatedEvent } from './events'
