import { mapStructuredContent } from '../structured-content';

test('retains original item measurement units, separate from package data', () => {
  const result = mapStructuredContent('abo', {
    item_dimensions: { length: { value: 25, unit: 'centimeters', normalized_value: { value: 9.84, unit: 'inches' } } },
    item_weight: [{ value: 500, unit: 'grams' }],
    package_dimensions: { length: { value: 30, unit: 'centimeters' } },
    material: [{ language_tag: 'en_US', value: '<b>Leather</b>' }],
  });
  expect(result).toEqual(expect.arrayContaining([
    expect.objectContaining({ sourceKey: 'item_dimensions.length', value: 25, unit: 'centimeters', groupName: 'Measurements' }),
    expect.objectContaining({ sourceKey: 'item_weight.0', value: 500, unit: 'grams' }),
    expect.objectContaining({ sourceKey: 'material', value: 'Leather', groupName: 'Materials & care' }),
  ]));
  expect(result.some(item => item.sourceKey.startsWith('package_dimensions'))).toBe(false);
});

test('handles typed and unfamiliar Amazon detail fields without inventing values', () => {
  const result = mapStructuredContent('amazon', { details: { 'Water resistant': false, 'Pieces': 4, 'Special modes': ['Quiet', 'Fast'], Mystery: 'A <b>label</b>' } });
  expect(result).toEqual(expect.arrayContaining([
    expect.objectContaining({ label: 'Water resistant', value: false, valueType: 'BOOLEAN' }),
    expect.objectContaining({ label: 'Pieces', value: 4, valueType: 'NUMBER' }),
    expect.objectContaining({ label: 'Special modes', value: ['Quiet', 'Fast'], valueType: 'LIST' }),
    expect.objectContaining({ label: 'Mystery', value: 'A label' }),
  ]));
});

test('maps supplied generic style and typed fields without inventing missing details', () => {
  const result = mapStructuredContent('abo', {
    theme: [{ language_tag: 'en_US', value: 'Nature & outdoors' }],
    number_of_pieces: [{ value: 4 }],
    unknown_feature: [{ value: true }],
    color: [{ language_tag: 'fr_FR', value: 'Bleu' }],
  });
  expect(result).toEqual(expect.arrayContaining([
    expect.objectContaining({ label: 'Theme', value: 'Nature & outdoors', groupName: 'Style' }),
    expect.objectContaining({ label: 'Number of pieces', value: 4, valueType: 'NUMBER' }),
    expect.objectContaining({ label: 'Unknown feature', value: true, valueType: 'BOOLEAN' }),
  ]));
  expect(result.some(item => item.sourceKey === 'color')).toBe(false);
});

test('keeps source units, unfamiliar measurements, and English localized values', () => {
  const result = mapStructuredContent('abo', {
    unit_count: [{ value: 12, unit: 'count' }],
    scale: [{ language_tag: 'en_US', value: '1:24' }],
    battery_capacity: [{ value: 2500, unit: 'milliamp_hours' }],
    compatible_devices: [{ language_tag: 'fr_FR', value: 'Téléphone' }, { language_tag: 'en_US', value: 'Phone' }],
  });
  expect(result).toEqual(expect.arrayContaining([
    expect.objectContaining({ sourceKey: 'unit_count', value: 12, unit: 'count', groupName: 'Measurements' }),
    expect.objectContaining({ sourceKey: 'scale', value: '1:24', groupName: 'Measurements' }),
    expect.objectContaining({ sourceKey: 'battery_capacity', value: 2500, unit: 'milliamp_hours' }),
    expect.objectContaining({ sourceKey: 'compatible_devices', value: 'Phone' }),
  ]));
  expect(result.some(item => item.value === 'Téléphone')).toBe(false);
});

test('keeps typed Amazon details with their original measurement units', () => {
  const result = mapStructuredContent('amazon', { details: { 'Item weight': { value: 400, unit: 'grams' } } });
  expect(result).toEqual([expect.objectContaining({ sourceKey: 'details.Item weight', value: 400, unit: 'grams', original: { value: 400, unit: 'grams' } })]);
});

test('indexes source bullet points as editable highlights and category-specific details', () => {
  const result = mapStructuredContent('abo', {
    bullet_point: [{ language_tag: 'en_US', value: 'Adjustable <b>tilt</b>' }],
    power_source: [{ language_tag: 'en_US', value: 'Corded electric' }],
    electric_fan_design: [{ language_tag: 'en_US', value: 'Table fan' }],
    room_type: [{ language_tag: 'en_US', value: 'Bedroom' }],
    item_type_name: [{ language_tag: 'en_US', value: 'fan' }],
  });
  expect(result).toEqual(expect.arrayContaining([
    expect.objectContaining({ sourceKey: 'bullet_point', groupName: 'Highlights', value: ['Adjustable tilt'] }),
    expect.objectContaining({ sourceKey: 'power_source', groupName: 'Features & specifications' }),
    expect.objectContaining({ sourceKey: 'electric_fan_design', groupName: 'Style' }),
    expect.objectContaining({ sourceKey: 'room_type', groupName: 'Features & specifications' }),
    expect.objectContaining({ sourceKey: 'item_type_name', groupName: 'Item details' }),
  ]));
});

test('groups historical Amazon details without treating source review text as a product specification', () => {
  const result = mapStructuredContent('amazon', { details: { Size: '11.1 x 6.3 x 10.9 inches', 'Power Source': 'Corded Electric', 'Best Sellers Rank': '#1 in Table Fans', 'Customer Reviews': '4.3 out of 5 stars' } });
  expect(result).toEqual(expect.arrayContaining([
    expect.objectContaining({ sourceKey: 'details.Size', groupName: 'Measurements' }),
    expect.objectContaining({ sourceKey: 'details.Power Source', groupName: 'Features & specifications' }),
    expect.objectContaining({ sourceKey: 'details.Best Sellers Rank', groupName: 'Item details' }),
  ]));
  expect(result.some(item => item.sourceKey === 'details.Customer Reviews')).toBe(false);
});
