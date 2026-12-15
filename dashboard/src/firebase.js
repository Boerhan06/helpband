import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

const config = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FB_DATABASE_URL,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
}

export const DEVICE_ID = import.meta.env.VITE_DEVICE_ID || 'wristband-01'

// Jika .env belum diisi, dashboard berjalan dengan data dummy.
export const isFirebaseConfigured = Boolean(config.apiKey && config.databaseURL)

export const db = isFirebaseConfigured ? getDatabase(initializeApp(config)) : null
