import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AssignDialog from '../../components/sos/AssignDialog'
import ImportCsvDialog from '../../components/sos/ImportCsvDialog'
import SosDataTable from '../../components/sos/SosDataTable'
import SosDetailSheet from '../../components/sos/SosDetailSheet'
import { ADMIN_SOS_COLUMNS } from '../../components/sos/adminColumns'
import { useData } from '../../context/useData'

// Log SOS semua gelang: tabel + penanggap & waktu tanggap, tetapkan ulang penanggap,
// ekspor & impor CSV. Admin tidak menanggapi (tanpa dialog Tanggapi).
export default function AdminSosPage() {
  const { allEvents, deviceIds } = useData()
  const [params, setParams] = useSearchParams()
  const [assigning, setAssigning] = useState(null)
  const open = allEvents.find((e) => e.id === params.get('sos')) || null
  const onOpen = useCallback((e) => setParams({ sos: e.id }), [setParams])

  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border bg-card p-4">
      <SosDataTable
        events={allEvents}
        deviceIds={deviceIds}
        onOpen={onOpen}
        extraColumns={ADMIN_SOS_COLUMNS}
        onAssign={setAssigning}
        toolbarExtra={<ImportCsvDialog />}
        filename="-log"
      />
      <SosDetailSheet event={open} onClose={() => setParams({})} />
      <AssignDialog event={assigning} onClose={() => setAssigning(null)} />
    </section>
  )
}
