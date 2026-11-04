import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Pencil, Copy } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { CostingPreview } from '@/components/costing/CostingPreview'
import { PrintButton } from '@/components/costing/PrintButton'
import { ConvertToInvoiceButton } from './ConvertToInvoiceButton'
import { CreateFactoryOrderButton } from './CreateFactoryOrderButton'
import { DeleteCostingButton } from './DeleteCostingButton'
import { RelatedDocuments } from '@/components/shared/RelatedDocuments'
import { FirstRunBanner } from '@/components/shared/FirstRunBanner'
import { formatDate, formatDateCompact, toFilenameSegment } from '@/lib/format'
import type { CostingFormState, Totals } from '@/types/costing'
import type { LineItems } from '@/types/supabase'

export const dynamic = 'force-dynamic'

export default async function CostingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: costing, error }, { data: profile }] = await Promise.all([
    supabase.from('costings').select('*').eq('id', id).single(),
    supabase.from('business_profile').select('business_name, gstin, address, state_code, pan').maybeSingle(),
  ])

  if (error || !costing) {
    notFound()
  }

  const lineItems = costing.line_items as LineItems

  const formState: CostingFormState = {
    costingDate: costing.costing_date ?? undefined,
    clientName: costing.client_name ?? '',
    clientPhone: costing.client_phone ?? '',
    clientAddress: costing.client_address ?? '',
    clientReference: costing.client_reference ?? '',
    clientGstin: costing.client_gstin ?? undefined,
    placeOfSupplyCode: costing.place_of_supply_code ?? undefined,
    shutterTop: costing.shutter_top ?? '',
    shutterBase: costing.shutter_base ?? '',
    cabinetColor: costing.cabinet_color ?? '',
    sections: lineItems.sections,
    freight: Number(costing.freight),
    gstRate: Number(costing.gst_rate),
    transactionType: (costing.transaction_type ?? 'intra') as 'intra' | 'inter',
    notes: costing.notes ?? '',
  }

  const totals: Totals = {
    kitchenTotal: Number(costing.kitchen_total),
    accessoriesTotal: Number(costing.accessories_total),
    hardwareTotal: Number(costing.hardware_total),
    civilTotal: Number(costing.civil_total),
    cgstRate: Number(costing.cgst_rate),
    sgstRate: Number(costing.sgst_rate),
    igstRate: Number(costing.igst_rate),
    cgstAmount: Number(costing.cgst_amount),
    sgstAmount: Number(costing.sgst_amount),
    igstAmount: Number(costing.igst_amount),
    gstAmount: Number(costing.gst_amount),
    grandTotal: Number(costing.grand_total),
  }

  const displayDate = costing.costing_date ? formatDate(costing.costing_date) : undefined

  const businessProfile = profile
    ? { business_name: profile.business_name, gstin: profile.gstin, address: profile.address, state_code: profile.state_code, pan: profile.pan }
    : null

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <FirstRunBanner show={!businessProfile?.gstin || !businessProfile?.business_name} />
      {/* Action bar — hidden in print */}
      <div className="mb-6 flex flex-col gap-4 print:hidden">
        <div className="flex items-start justify-between gap-3">
          <Link
            href="/costings"
            className="flex items-center gap-1 text-sm text-text-muted hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Costings
          </Link>
          <div className="text-right">
            <h1 className="text-xl sm:text-2xl font-semibold text-text-primary">
              {costing.costing_number}
            </h1>
            {costing.client_name && (
              <p className="text-sm text-text-muted mt-0.5">{costing.client_name}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Link
            href={`/costings/${id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-2.5 sm:py-1.5 text-sm font-medium text-text-primary hover:bg-gray-100 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Link>
          <Link
            href={`/costings/new?duplicateFrom=${id}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-2.5 sm:py-1.5 text-sm font-medium text-text-primary hover:bg-gray-100 transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
            Duplicate
          </Link>
          <ConvertToInvoiceButton costingId={id} />
          <CreateFactoryOrderButton costingId={id} />
          <PrintButton
            documentTitle={[
              costing.costing_number.replace(/-/g, ''),
              costing.client_name ? toFilenameSegment(costing.client_name) : null,
              costing.costing_date ? formatDateCompact(costing.costing_date) : null,
            ]
              .filter(Boolean)
              .join('-')}
          />
          <DeleteCostingButton costingId={id} />
        </div>
      </div>

      <RelatedDocuments costingId={id} current="costing" />

      {/* Costing document — full width when printing */}
      <div className="overflow-x-auto print:overflow-visible">
        <div className="min-w-140 md:min-w-0 print:min-w-0">
          <CostingPreview
            formState={formState}
            totals={totals}
            costingNumber={costing.costing_number}
            date={displayDate}
            businessProfile={businessProfile}
          />
        </div>
      </div>
    </div>
  )
}
