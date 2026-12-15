import { Button } from '@/components/ui/button'

// Tombol "Tanggapi" untuk satu kejadian SOS.
export default function AckButton({ eventId, ack }) {
  const saving = ack.savingIds.includes(eventId)

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={saving}
      onClick={() => ack.acknowledge(eventId)}
      className="relative z-10 cursor-pointer dark:bg-destructive dark:hover:bg-destructive/90"
    >
      {saving ? 'Menyimpan' : 'Tanggapi'}
    </Button>
  )
}
