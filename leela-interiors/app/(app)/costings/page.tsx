import { createClient } from '@/lib/supabase/server'
import { CostingsList } from './CostingsList'

export const dynamic = 'force-dynamic'

export default async function CostingsPage() {
  const supabase = await createClient()

  // Latest first: costing_date is date-only, so created_at breaks ties within a day.
  const { data: costings } = await supabase
    .from('costings')
    .select('id, costing_number, client_name, grand_total, status, costing_date')
    .order('costing_date', { ascending: false })
    .order('created_at', { ascending: false })

  return <CostingsList costings={costings ?? []} />
}
