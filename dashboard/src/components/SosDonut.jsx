const R = 40
const LENGTH = 2 * Math.PI * R

// Donat kejadian SOS: gestur vs sentuhan, total di tengah.
export default function SosDonut({ total, gesture, touch }) {
  const sum = gesture + touch || 1
  const gap = gesture && touch ? 4 : 0 // celah kecil antar bagian
  const a = (gesture / sum) * LENGTH
  const b = (touch / sum) * LENGTH

  return (
    <svg
      viewBox="0 0 100 100"
      className="aspect-square h-full max-h-36 shrink-0 lg:[@container(min-height:560px)]:h-48 lg:[@container(min-height:560px)]:max-h-none"
      role="img"
      aria-label={`${total} kejadian: ${gesture} gestur, ${touch} sentuhan`}
    >
      <g fill="none" strokeWidth="13" transform="rotate(-90 50 50)">
        <circle cx="50" cy="50" r={R} stroke="var(--muted)" />
        {gesture > 0 && (
          <circle
            cx="50"
            cy="50"
            r={R}
            stroke="var(--chart-1)"
            strokeDasharray={`${a - gap} ${LENGTH - a + gap}`}
          />
        )}
        {touch > 0 && (
          <circle
            cx="50"
            cy="50"
            r={R}
            stroke="var(--chart-2)"
            strokeDasharray={`${b - gap} ${LENGTH - b + gap}`}
            strokeDashoffset={-a}
          />
        )}
      </g>
      <text x="50" y="54" textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--foreground)">
        {total}
      </text>
      <text x="50" y="67" textAnchor="middle" fontSize="9.5" fill="var(--muted-foreground)">
        kejadian
      </text>
    </svg>
  )
}
