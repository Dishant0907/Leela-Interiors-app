export const GST_RATE = 18
export const COSTING_PREFIX = 'LI'
export const INVOICE_PREFIX = 'INV'
export const SECTIONS = ['kitchen', 'accessories', 'hardware', 'civil'] as const

// GST state / UT codes as assigned by the government (used for Place of Supply).
export const GST_STATE_CODES: Record<string, string> = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab',
  '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana',
  '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
  '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
  '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram',
  '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam',
  '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
  '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra',
  '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep',
  '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands', '36': 'Telangana',
  '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory',
}

export const UNITS = ['nos', 'sqft', 'rft', 'set', 'lot'] as const
export type Unit = (typeof UNITS)[number]
export const UNIT_LABELS: Record<Unit, string> = {
  nos: 'Nos',
  sqft: 'Sqft',
  rft: 'Rft',
  set: 'Set',
  lot: 'Lot',
}
export const DEFAULT_UNIT: Unit = 'nos'
export const DEFAULT_TERMS = `1. 60% advance payment required to start work.
2. 30% payment before delivery of material.
3. 10% payment on completion.
4. Warranty: 1 year on workmanship.
5. Any extra civil work will be charged separately.
6. Delivery time: 4–6 weeks from advance payment.`

export const SECTION_LABELS: Record<string, string> = {
  kitchen: 'Kitchen Cabinet Work',
  accessories: 'Accessories',
  hardware: 'Hardware',
  civil: 'Civil Work',
}

// Common HSN/SAC codes for reference — do not auto-insert
// 9403  – Furniture (kitchen cabinets, wardrobes)
// 9405  – Fixtures and fittings
// 9988  – Manufacturing services on physical inputs (civil/fabrication work)
// 8302  – Hardware (hinges, handles, channels)

export const FACTORY_ORDER_PREFIX = 'FO'
export const FACTORY_STATUSES = ['draft', 'sent', 'in_production', 'ready', 'delivered'] as const
export const FACTORY_STATUS_LABELS: Record<(typeof FACTORY_STATUSES)[number], string> = {
  draft: 'Draft',
  sent: 'Sent',
  in_production: 'In Production',
  ready: 'Ready',
  delivered: 'Delivered',
}
export const FACTORY_SECTIONS = ['cabinet', 'shutter', 'accessories', 'hardware', 'other'] as const
export const FACTORY_SECTION_LABELS: Record<(typeof FACTORY_SECTIONS)[number], string> = {
  cabinet: 'Cabinet in Ply',
  shutter: 'Shutter',
  accessories: 'Accessories',
  hardware: 'Hardware',
  other: 'Other',
}
