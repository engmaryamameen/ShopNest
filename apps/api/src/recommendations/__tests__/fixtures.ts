import type { CatalogDocument } from '../content-model';

export const FIXTURE_TIME = '2026-01-01T12:00:00.000Z';
export function document(id: string, changes: Partial<CatalogDocument> = {}): CatalogDocument {
  return { id, name: `Item ${id}`, description: '', brand: '', productType: '', categoryId: 'fans', categoryPath: [{ id: 'fans', name: 'Fans' }, { id: 'appliances', name: 'Appliances' }], attributes: [], createdAt: FIXTURE_TIME, updatedAt: FIXTURE_TIME, soldUnits: 0, ...changes };
}
/** Illustrative catalog only. Never inserted into ShopNest or reported as real usage. */
export function fixtureCatalog() {
  return [
    document('desk-fan', { name: 'Quiet desk fan 12 inch', description: 'Compact electric fan with three speeds and oscillation', attributes: ['Power: 30 watts', 'Material: metal'] }),
    document('table-fan', { name: 'Oscillating tabletop cooling fan', description: 'Quiet electric desk fan with three speeds', attributes: ['Power: 30 watts', 'Material: metal'] }),
    document('ceiling-fan', { name: 'Ceiling fan with remote control', description: 'Large ceiling mounted cooling fan', attributes: ['Mount: ceiling', 'Power: 75 watts'] }),
    document('heater', { name: 'Quiet electric room heater', description: 'Compact heater with three power settings', categoryId: 'heaters', categoryPath: [{ id: 'heaters', name: 'Heaters' }, { id: 'appliances', name: 'Appliances' }] }),
    document('fan-shirt', { name: 'Electric fan print shirt', description: 'Quiet desk fan graphic printed on a cotton shirt', categoryId: 'shirts', categoryPath: [{ id: 'shirts', name: 'Shirts' }, { id: 'fashion', name: 'Fashion' }] }),
    document('duplicate', { name: 'Quiet desk fan 12 inch', description: 'Another source listing of the same product' }),
  ];
}
