import { useEffect, useMemo, useState } from 'react'
import { createBpmHistory, createMockState } from '../data/mock'
import { MAX_POINTS, tick } from '../data/simulator'
import { clearStore, loadStore, saveStore } from '../data/storage'
import { OFFLINE_TIMEOUT_S } from '../utils/format'
import { eventStatus, isEventOpen } from '../utils/status'
import { DataContext } from './useData'

// Sumber data tunggal untuk semua halaman. Dua mode lewat VITE_DATA_MODE:
//   demo     → data contoh + simulator, semua perubahan disimpan di localStorage
//   firebase → membaca devices/<id> dan sos_events/<id> (hanya baca); perubahan pengguna
//              (tanggapan, catatan, pengguna, pesan) disimpan di localStorage sebagai lapisan.
const DATA_MODE = import.meta.env.VITE_DATA_MODE === 'firebase' ? 'firebase' : 'demo'
const DEMO = DATA_MODE === 'demo'
const KEY = DEMO ? 'sos-demo-data-v1' : 'sos-fb-overlay-v1'
const DEMO_CONNECT_MS = 5000 // mode demo: gelang baru tersambung setelah 5 detik

function initialStore() {
  const saved = loadStore(KEY, DEMO ? ['devices', 'eventsByDevice'] : ['eventPatches'])
  if (saved) return saved
  const mock = createMockState()
  if (DEMO) return mock
  // Firebase: kondisi gelang dan kejadian datang dari Firebase, bukan dari data contoh.
  const { devices: _d, eventsByDevice: _e, nextSeq: _n, ...rest } = mock
  return { ...rest, eventPatches: {} }
}

// Mode firebase: gelang yang belum mengirim data tampil offline abu-abu ("Tidak diketahui").
const NO_DATA = {
  status: 'OFFLINE',
  last_seen_ms: 0,
  battery_pct: null,
  bpm: 0,
  bpm_valid: false,
  sos_active: false,
  urgency: 'NORMAL',
  model_version: null,
}

const historyFrom = (devices) =>
  Object.fromEntries(
    Object.entries(devices).map(([id, d]) => [id, createBpmHistory(id, d, Date.now())]),
  )

// Event lama tanpa trigger_source dianggap gesture; acknowledged selalu sejalan dengan status.
const normalizeEvent = (e) => ({
  ...e,
  trigger_source: e.trigger_source || 'gesture',
  status: eventStatus(e),
})

export function DataProvider({ children }) {
  // store disimpan ke localStorage; history (riwayat BPM) tidak. Disatukan dalam satu state
  // supaya langkah simulator dan aksi pengguna tidak saling menimpa.
  const [state, setState] = useState(() => {
    const store = initialStore()
    return { store, history: DEMO ? historyFrom(store.devices) : {} }
  })
  const { store, history } = state
  const setStore = (fn) => setState((st) => ({ ...st, store: fn(st.store) }))
  const [remote, setRemote] = useState({ devices: {}, eventsByDevice: {} })
  const [connection, setConnection] = useState(DEMO ? 'demo' : 'connecting')
  const [connectionError, setConnectionError] = useState(null)
  // Jam untuk timeout offline: gelang yang lama tidak mengirim data dianggap offline
  // walaupun data terakhirnya masih ONLINE (gelang mati tidak sempat menulis OFFLINE).
  const [clock, setClock] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 5000)
    return () => clearInterval(timer)
  }, [])

  const deviceIds = useMemo(() => Object.keys(store.deviceMeta).sort(), [store.deviceMeta])
  const { simRunning, simIntervalMs } = store.settings
  const randomSos = store.settings.simRandomSos !== false

  useEffect(() => saveStore(KEY, store), [store])

  // Simulator mode demo
  useEffect(() => {
    if (!DEMO || !simRunning) return
    const timer = setInterval(() => {
      setState((st) => tick(st.store, st.history, Math.random, Date.now(), simIntervalMs, randomSos))
    }, simIntervalMs)
    return () => clearInterval(timer)
  }, [simRunning, simIntervalMs, randomSos])

  // Mode firebase: berlangganan (hanya baca)
  const idsKey = deviceIds.join(',')
  useEffect(() => {
    if (DEMO) return
    let stop = () => {}
    let cancelled = false
    import('../data/firebaseSource').then(({ subscribe }) => {
      if (cancelled) return
      stop = subscribe(idsKey.split(',').filter(Boolean), {
        onDevice: (id, data) => {
          setConnection('connected')
          setConnectionError(null)
          setRemote((r) => ({ ...r, devices: { ...r.devices, [id]: data } }))
          if (data?.bpm_valid && data.bpm > 0) {
            setState((st) => ({
              ...st,
              history: {
                ...st.history,
                [id]: [...(st.history[id] || []), { t: data.last_seen_ms || Date.now(), bpm: data.bpm }].slice(-MAX_POINTS),
              },
            }))
          }
        },
        onEvents: (id, events) =>
          setRemote((r) => ({ ...r, eventsByDevice: { ...r.eventsByDevice, [id]: events } })),
        onError: (message) => {
          setConnection('error')
          setConnectionError(message)
        },
      })
    })
    return () => {
      cancelled = true
      stop()
    }
  }, [idsKey])

  // ---- Data efektif ----
  // Gelang terdaftar yang belum mengirim data tampil sebagai NO_DATA (offline abu-abu).
  const timeoutMs = (store.settings.offlineTimeoutS ?? OFFLINE_TIMEOUT_S) * 1000
  const now = Math.max(clock, ...deviceIds.map((id) => (DEMO ? store.devices[id] : remote.devices[id])?.last_seen_ms || 0))
  const devices = Object.fromEntries(
    deviceIds.map((id) => {
      const d = (DEMO ? store.devices[id] : remote.devices[id]) ?? NO_DATA
      const hasData = Boolean(d.last_seen_ms && d.last_seen_ms > 0)
      const stale = hasData && now - d.last_seen_ms > timeoutMs
      if (!stale) return [id, { ...d, stale: false}]
      return [
              id,
              {
                ...d,
                status: 'OFFLINE',
                stale: true,
                last_sos_active: Boolean(d.sos_active),
                sos_active: false,
              },
            ]
    }),
  )

  const eventsByDevice = useMemo(() => {
    if (DEMO) return store.eventsByDevice
    const merged = {}
    for (const id of deviceIds) {
      const patches = store.eventPatches[id] || {}
      merged[id] = Object.fromEntries(
        Object.entries(remote.eventsByDevice[id] || {}).map(([eid, e]) => [eid, { ...e, ...patches[eid] }]),
      )
    }
    return merged
  }, [store.eventsByDevice, store.eventPatches, remote.eventsByDevice, deviceIds])

  const change = setStore

  // ---- Aksi (semua tersimpan di localStorage) ----
  function updateEvent(deviceId, eventId, patch) {
    const full = { ...patch }
    if (full.status) full.acknowledged = full.status !== 'triggered'

    if (!DEMO) {
      const currentEvents = eventsByDevice[deviceId] || {}
      const nextEvents = {
        ...currentEvents,
        [eventId]: { ...currentEvents[eventId], ...full },
      }
      const stillOpen = Object.values(nextEvents).some(isEventOpen)
      const clearDeviceSos = !stillOpen

      // Optimistic update di state lokal agar UI langsung berubah
      change((s) => {
        const prev = s.eventPatches[deviceId] || {}
        return {
          ...s,
          eventPatches: {
            ...s.eventPatches,
            [deviceId]: { ...prev, [eventId]: { ...prev[eventId], ...full } },
          },
        }
      })
      if (clearDeviceSos) {
        setRemote((r) => {
          const dev = r.devices[deviceId]
          if (!dev) return r
          return {
            ...r,
            devices: {
              ...r.devices,
              [deviceId]: { ...dev, sos_active: false, urgency: 'NORMAL' },
            },
          }
        })
      }

      // Write-back ke Firebase RTDB secara asinkron
      import('../data/firebaseSource')
        .then(({ writeEventPatch }) => writeEventPatch(deviceId, eventId, full, clearDeviceSos))
        .then(() => {
          setConnectionError(null)
          // Bersihkan patch lokal yang sudah tersinkron agar update penanggap lain tidak tertimpa
          change((s) => {
            const devPatches = s.eventPatches[deviceId]
            const evPatch = devPatches?.[eventId]
            if (!evPatch) return s
            const remaining = { ...evPatch }
            for (const [k, v] of Object.entries(full)) {
              if (remaining[k] === v) delete remaining[k]
            }
            const nextDevPatches = { ...devPatches }
            if (Object.keys(remaining).length === 0) delete nextDevPatches[eventId]
            else nextDevPatches[eventId] = remaining
            return { ...s, eventPatches: { ...s.eventPatches, [deviceId]: nextDevPatches } }
          })
        })
        .catch((err) => {
          setConnectionError(err?.message || 'Gagal menulis perubahan ke Firebase.')
        })
      return
    }

    change((s) => {
      const events = { ...s.eventsByDevice[deviceId], [eventId]: { ...s.eventsByDevice[deviceId][eventId], ...full } }
      // Alarm gelang padam hanya kalau semua kejadiannya sudah selesai / alarm palsu.
      const stillOpen = Object.values(events).some(isEventOpen)
      const device = s.devices[deviceId]
      return {
        ...s,
        eventsByDevice: { ...s.eventsByDevice, [deviceId]: events },
        devices: stillOpen || !device
          ? s.devices
          : { ...s.devices, [deviceId]: { ...device, sos_active: false, urgency: 'NORMAL' } },
      }
    })
  }


  function acknowledge(deviceId, eventId, userId) {
    updateEvent(deviceId, eventId, {
      status: 'acknowledged',
      acknowledged_by: userId,
      acknowledged_at_ms: Date.now(),
    })
  }

  // Satu gelang dipegang satu penanggap; userId null = belum ditugaskan.
  function assignDevice(deviceId, userId) {
    change((s) => ({
      ...s,
      users: s.users.map((u) => {
        const others = u.device_ids.filter((id) => id !== deviceId)
        return { ...u, device_ids: u.id === userId ? [...others, deviceId].sort() : others }
      }),
    }))
  }

  const upsertUser = (user) =>
    change((s) => {
      const exists = s.users.some((u) => u.id === user.id)
      const id = user.id || `user-${Date.now().toString(36)}`
      return {
        ...s,
        users: exists
          ? s.users.map((u) => (u.id === user.id ? { ...u, ...user } : u))
          : [...s.users, { device_ids: [], created_at_ms: Date.now(), ...user, id }],
      }
    })

  const removeUser = (userId) => change((s) => ({ ...s, users: s.users.filter((u) => u.id !== userId) }))

  const setDeviceMeta = (deviceId, meta) =>
    change((s) => ({ ...s, deviceMeta: { ...s.deviceMeta, [deviceId]: { ...s.deviceMeta[deviceId], ...meta } } }))

  // Daftarkan gelang baru (Hubungkan Gelang). Disimpan di localStorage, tidak ditulis ke Firebase.
  // Mode firebase: setelah terdaftar, devices/<id> mulai dibaca. Mode demo: gelang "tersambung"
  // sendiri setelah ±5 detik lalu ikut bergerak di simulator.
  function registerDevice(deviceId, { wearer, caregiverId }) {
    change((s) => ({
      ...s,
      deviceMeta: { ...s.deviceMeta, [deviceId]: { wearer_name: wearer, registered_at_ms: Date.now() } },
      users: s.users.map((u) => {
        const others = u.device_ids.filter((id) => id !== deviceId)
        return { ...u, device_ids: u.id === caregiverId ? [...others, deviceId].sort() : others }
      }),
      ...(DEMO && { eventsByDevice: { ...s.eventsByDevice, [deviceId]: s.eventsByDevice[deviceId] || {} } }),
    }))
    if (!DEMO) return
    setTimeout(() => {
      change((s) =>
        s.deviceMeta[deviceId]
          ? {
              ...s,
              devices: {
                ...s.devices,
                [deviceId]: {
                  status: 'ONLINE',
                  last_seen_ms: Date.now(),
                  battery_pct: 100,
                  bpm: 75,
                  bpm_valid: true,
                  sos_active: false,
                  urgency: 'NORMAL',
                  model_version: 'rf-v1.2',
                  roll_deg: 0,
                  pitch_deg: 0,
                  heading_deg: 0,
                  compass_dir: 'N',
                },
              },
            }
          : s,
      )
    }, DEMO_CONNECT_MS)
  }

  // Hapus gelang dari daftar terdaftar (dan dari penugasan). Mode demo ikut menghapus data
  // contohnya; mode firebase hanya berhenti membaca path-nya (tidak menulis ke Firebase).
  const removeDevice = (deviceId) =>
    change((s) => {
      const drop = (obj) => Object.fromEntries(Object.entries(obj || {}).filter(([id]) => id !== deviceId))
      return {
        ...s,
        deviceMeta: drop(s.deviceMeta),
        users: s.users.map((u) => ({ ...u, device_ids: u.device_ids.filter((id) => id !== deviceId) })),
        ...(DEMO && { devices: drop(s.devices), eventsByDevice: drop(s.eventsByDevice) }),
      }
    })

  // Impor kejadian dari CSV (mode demo). ID yang sudah ada dilewati. Mengembalikan jumlah yang ditambahkan.
  function importEvents(list) {
    // ID SOS harus unik di semua gelang (dipakai ?sos=ID untuk membuka detail).
    const taken = new Set(Object.values(store.eventsByDevice || {}).flatMap((evs) => Object.keys(evs)))
    const fresh = list.filter(({ id, deviceId }) => store.deviceMeta[deviceId] && !taken.has(id) && taken.add(id))
    change((s) => {
      const eventsByDevice = { ...s.eventsByDevice }
      for (const { id, deviceId, ...e } of fresh) {
        if (eventsByDevice[deviceId]?.[id]) continue
        eventsByDevice[deviceId] = { ...eventsByDevice[deviceId], [id]: e }
      }
      return { ...s, eventsByDevice }
    })
    return fresh.length
  }

  // id satu notifikasi, atau array id (mis. semua notifikasi milik pengguna ini)
  const markNotificationRead = (ids) => {
    const set = new Set([ids].flat())
    change((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (set.has(n.id) ? { ...n, read: true } : n)),
    }))
  }

  const markConversationRead = (convId, userId) =>
    change((s) => ({
      ...s,
      conversations: s.conversations.map((c) =>
        c.id === convId && !c.read_by.includes(userId) ? { ...c, read_by: [...c.read_by, userId] } : c,
      ),
    }))

  const sendMessage = (convId, text, userId) =>
    change((s) => ({
      ...s,
      conversations: s.conversations.map((c) =>
        c.id === convId
          ? {
              ...c,
              messages: [...c.messages, { id: `m${Date.now()}`, from: userId, text, ts: Date.now() }],
              read_by: [userId],
            }
          : c,
      ),
    }))

  const setIntegration = (id, connected) =>
    change((s) => ({
      ...s,
      integrations: s.integrations.map((i) => (i.id === id ? { ...i, connected } : i)),
    }))

  const addNotification = (n) =>
    change((s) => ({
      ...s,
      notifications: [{ id: `ntf-${Date.now()}`, read: false, ts: Date.now(), ...n }, ...s.notifications],
    }))

  const setSettings = (patch) => change((s) => ({ ...s, settings: { ...s.settings, ...patch } }))

  function resetDemoData() {
    clearStore(KEY)
    const fresh = initialStore()
    setState({ store: fresh, history: DEMO ? historyFrom(fresh.devices) : {} })
  }

  // ---- Turunan ----
  const users = store.users
  const eventsOf = (deviceId) =>
    Object.entries(eventsByDevice[deviceId] || {})
      .map(([id, e]) => ({ id, deviceId, ...normalizeEvent(e) }))
      .sort((a, b) => b.timestamp_ms - a.timestamp_ms)
  const pendingOf = (deviceId) => eventsOf(deviceId).filter((e) => !e.acknowledged).length
  const allEvents = deviceIds.flatMap(eventsOf).sort((a, b) => b.timestamp_ms - a.timestamp_ms)

  const value = {
    mode: DATA_MODE,
    connection,
    connectionError,
    // Mode firebase: menunggu data pertama (tampilkan skeleton)
    loading: connection === 'connecting',
    // Data terbaru dari gelang mana pun (untuk "Diperbarui x detik lalu")
    lastUpdated: Math.max(0, ...deviceIds.map((id) => devices[id]?.last_seen_ms || 0)),
    deviceIds,
    devices,
    deviceMeta: store.deviceMeta,
    users,
    // Penanggap yang bisa ditugaskan: hanya yang aktif
    caregivers: users.filter((u) => u.role === 'caregiver' && u.status === 'active'),
    wearerOf: (deviceId) => store.deviceMeta[deviceId]?.wearer_name || '-',
    bpmHistoryOf: (deviceId) => history[deviceId] || [],
    eventsOf,
    pendingOf,
    allEvents,
    totalPending: allEvents.filter((e) => !e.acknowledged).length,
    userName: (userId) => users.find((u) => u.id === userId)?.name || '-',
    devicesOf: (userId) => users.find((u) => u.id === userId)?.device_ids || [],
    caregiverOf: (deviceId) => users.find((u) => u.device_ids.includes(deviceId)) || null,
    notifications: store.notifications,
    conversations: store.conversations,
    integrations: store.integrations.map((i) =>
      i.id === 'firebase' ? { ...i, connected: connection === 'connected', status: connection } : i,
    ),
    settings: store.settings,
    simulator: {
      available: DEMO,
      running: DEMO && simRunning,
      intervalMs: simIntervalMs,
      setRunning: (running) => setSettings({ simRunning: running }),
      setIntervalMs: (ms) => setSettings({ simIntervalMs: Math.max(500, ms) }),
      randomSos,
      setRandomSos: (on) => setSettings({ simRandomSos: on }),
    },
    acknowledge,
    updateEvent,
    assignDevice,
    upsertUser,
    removeUser,
    setDeviceMeta,
    removeDevice,
    registerDevice,
    importEvents,
    markNotificationRead,
    addNotification,
    sendMessage,
    markConversationRead,
    setIntegration,
    setSettings,
    resetDemoData,
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
