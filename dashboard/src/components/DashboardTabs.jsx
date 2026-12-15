import { useSearchParams } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Tab Dashboard yang tersimpan di URL (?tab=analitik), jadi bisa ditautkan dari kartu.
// tabs: [{ value, label, count?, content }]
export default function DashboardTabs({ tabs }) {
  const [params, setParams] = useSearchParams()
  const current = tabs.some((t) => t.value === params.get('tab')) ? params.get('tab') : tabs[0].value

  return (
    <Tabs
      value={current}
      onValueChange={(v) => setParams(v === tabs[0].value ? {} : { tab: v }, { replace: true })}
      className="flex gap-3 lg:h-full"
    >
      <TabsList>
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="cursor-pointer">
            {t.label}
            {t.count > 0 && (
              <Badge variant="critical" className="ml-1 h-5 min-w-5 px-1 tabular-nums">
                {t.count}
              </Badge>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value} className="min-h-0 lg:flex-1">
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
