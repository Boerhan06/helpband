import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import SosDataTable from '../components/sos/SosDataTable'
import SosDetailSheet from '../components/sos/SosDetailSheet'

// Riwayat SOS: tabel + panel detail. ?sos=SOS-1060 membuka detail kejadian itu
// (dipakai pencarian Ctrl+K dan notifikasi).
export default function SosHistoryPage({ events, deviceIds }) {
  const [params, setParams] = useSearchParams()
  const openId = params.get('sos')
  const open = events.find((e) => e.id === openId) || null

  const onOpen = useCallback((e) => setParams({ sos: e.id }), [setParams])

  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border bg-card p-4">
      <SosDataTable events={events} deviceIds={deviceIds} onOpen={onOpen} />
      <SosDetailSheet event={open} onClose={() => setParams({})} />
    </section>
  )
}
