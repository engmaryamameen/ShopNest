import sanitizeHtml = require('sanitize-html');
import { decodeHTML } from 'entities';

export type ImportedContentAttribute = {
  groupName: string; label: string; sourceKey: string; value: string | number | boolean | string[];
  valueType: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'LIST'; unit?: string; original: unknown; position: number;
};

const ABO_GROUPS: Record<string, [string, string]> = {
  color: ['Style', 'Color'], style: ['Style', 'Style'], pattern: ['Style', 'Pattern'], electric_fan_design: ['Style', 'Design'],
  animal_theme: ['Style', 'Animal theme'], theme: ['Style', 'Theme'], character: ['Style', 'Character'], collection_name: ['Style', 'Collection'], occasion: ['Style', 'Occasion'],
  material: ['Materials & care', 'Material'], fabric_type: ['Materials & care', 'Fabric'], outer_material: ['Materials & care', 'Outer material'], care_instructions: ['Materials & care', 'Care instructions'],
  special_feature: ['Features & specifications', 'Special features'], power_source: ['Features & specifications', 'Power source'], room_type: ['Features & specifications', 'Room type'], recommended_uses_for_product: ['Features & specifications', 'Recommended uses'], mounting_type: ['Features & specifications', 'Mounting type'], controller_type: ['Features & specifications', 'Controller type'], number_of_speeds: ['Features & specifications', 'Number of speeds'], noise_level: ['Features & specifications', 'Noise level'], wattage: ['Features & specifications', 'Wattage'], number_of_blades: ['Features & specifications', 'Number of blades'], voltage: ['Features & specifications', 'Voltage'], control_method: ['Features & specifications', 'Control method'], standby_power_shutoff: ['Features & specifications', 'Standby power shutoff'], number_of_power_levels: ['Features & specifications', 'Number of power levels'], installation_type: ['Features & specifications', 'Installation type'], language: ['Features & specifications', 'Language'], number_of_batteries: ['Features & specifications', 'Number of batteries'], number_of_players: ['Features & specifications', 'Number of players'], operation_mode: ['Features & specifications', 'Operation mode'],
  additional_features: ['Features & specifications', 'Additional features'], play_activity_location: ['Features & specifications', 'Play activity location'], educational_objective: ['Features & specifications', 'Educational objective'], indoor_outdoor_usage: ['Features & specifications', 'Indoor/outdoor usage'],
  size: ['Measurements', 'Size'], number_of_pieces: ['Measurements', 'Number of pieces'], unit_count: ['Measurements', 'Unit count'],
  scale: ['Measurements', 'Scale'],
  finish_type: ['Style', 'Finish'], item_shape: ['Features & specifications', 'Shape'],
  model_name: ['Item details', 'Model'], model_number: ['Item details', 'Model number'], model_year: ['Item details', 'Model year'], manufacturer: ['Item details', 'Manufacturer'], included_components: ['Item details', 'Included components'], part_number: ['Item details', 'Part number'], item_type_name: ['Item details', 'Item type'],
};
function clean(value: string) { return decodeHTML(sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })).replace(/\s+/g, ' ').trim(); }
function label(key: string) { return key.replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase()); }
function inferredGroup(key: string) {
  if (/(?:brand|manufacturer|model|part.number|item.type|included.components|upc|gtin|asin|best.sellers.rank)/i.test(key)) return 'Item details';
  if (/(?:color|colour|style|pattern|design|finish|theme|occasion)/i.test(key)) return 'Style';
  if (/(?:material|fabric|care|wash|leather)/i.test(key)) return 'Materials & care';
  if (/(?:size|dimension|weight|height|width|length|count|scale|capacity)/i.test(key)) return 'Measurements';
  if (/(?:power|voltage|watt|speed|noise|feature|mode|usage|type|compatible|battery)/i.test(key)) return 'Features & specifications';
  return 'Additional details';
}
type SourceValue = { value: string | number | boolean; unit?: string; original: unknown };
function sourceValue(entry: unknown): SourceValue | null {
  if (typeof entry === 'string' || typeof entry === 'number' || typeof entry === 'boolean')
    return { value: entry, original: entry };
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  const item = entry as Record<string, unknown>;
  if (item.language_tag && (typeof item.language_tag !== 'string' || !item.language_tag.startsWith('en'))) return null;
  if (typeof item.value !== 'string' && typeof item.value !== 'number' && typeof item.value !== 'boolean') return null;
  return { value: item.value, unit: typeof item.unit === 'string' && item.unit.trim() ? item.unit.trim() : undefined, original: entry };
}

/** Map supplied metadata only; retain every original source field in the separate snapshot. */
export function mapStructuredContent(source: 'abo' | 'amazon', record: Record<string, unknown>): ImportedContentAttribute[] {
  const output: ImportedContentAttribute[] = [];
  function add(groupName: string, name: string, sourceKey: string, raw: unknown, unit?: string, original: unknown = raw) {
    let value: ImportedContentAttribute['value'] | undefined;
    let valueType: ImportedContentAttribute['valueType'] = 'TEXT';
    if (typeof raw === 'string') value = clean(raw) || undefined;
    else if (typeof raw === 'number' && Number.isFinite(raw)) { value = raw; valueType = 'NUMBER'; }
    else if (typeof raw === 'boolean') { value = raw; valueType = 'BOOLEAN'; }
    else if (Array.isArray(raw)) {
      const values = raw.filter((v): v is string => typeof v === 'string').map(clean).filter(Boolean);
      if (values.length) { value = values; valueType = 'LIST'; }
    }
    if (value !== undefined) output.push({ groupName, label: name, sourceKey, value, valueType, unit, original, position: output.length });
  }
  if (source === 'abo') {
    const bullets = Array.isArray(record.bullet_point) ? record.bullet_point as Array<{ language_tag?: string; value?: unknown }> : [];
    const englishBullets = bullets.filter(entry => typeof entry?.language_tag === 'string' && entry.language_tag.startsWith('en'));
    const selectedBullets = englishBullets.length ? englishBullets : bullets.filter(entry => entry && !entry.language_tag);
    add('Highlights', 'About this item', 'bullet_point', selectedBullets.map(entry => entry.value).filter((value): value is string => typeof value === 'string'), undefined, record.bullet_point);
    for (const [key, [group, name]] of Object.entries(ABO_GROUPS)) {
      const entries = Array.isArray(record[key]) ? record[key] as Array<{ language_tag?: string; value?: unknown }> : [];
      const english = entries.filter(e => e && typeof e.language_tag === 'string' && e.language_tag.startsWith('en'));
      const selected = english.length ? english : entries.filter(e => e && !e.language_tag);
      const values = selected.map(sourceValue).filter((value): value is SourceValue => !!value);
      if (values.length === 1) add(group, name, key, values[0].value, values[0].unit, record[key]);
      else if (values.length > 1 && values.every(value => value.unit === values[0].unit))
        add(group, name, key, values.map(value => String(value.value)), values[0].unit, record[key]);
      else values.forEach((value, index) => add(group, name, `${key}.${index}`, value.value, value.unit, value.original));
    }
    const dimensions = record.item_dimensions;
    if (dimensions && typeof dimensions === 'object' && !Array.isArray(dimensions)) {
      for (const [key, raw] of Object.entries(dimensions)) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
        const item = raw as { value?: unknown; unit?: unknown };
        if (typeof item.unit === 'string' && item.unit.trim()) add('Measurements', `Item ${label(key).toLowerCase()}`, `item_dimensions.${key}`, item.value, item.unit, raw);
      }
    }
    const weights = Array.isArray(record.item_weight) ? record.item_weight : [];
    for (const [index, entry] of weights.entries()) {
      if (!entry || typeof entry !== 'object') continue;
      const weight = entry as { value?: unknown; unit?: unknown };
      if (typeof weight.unit === 'string' && weight.unit.trim()) add('Measurements', 'Item weight', `item_weight.${index}`, weight.value, weight.unit, entry);
    }
    const packageDimensions = record.item_package_dimensions;
    if (packageDimensions && typeof packageDimensions === 'object' && !Array.isArray(packageDimensions)) {
      for (const [key, raw] of Object.entries(packageDimensions)) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
        const item = raw as { value?: unknown; unit?: unknown };
        if (typeof item.unit === 'string' && item.unit.trim()) add('Measurements', `Package ${label(key).toLowerCase()}`, `item_package_dimensions.${key}`, item.value, item.unit, raw);
      }
    }
    const excluded = new Set([...Object.keys(ABO_GROUPS), 'item_dimensions', 'item_weight', 'item_package_dimensions', 'item_id', 'domain_name', 'marketplace', 'country', 'node', 'main_image_id', 'other_image_id', 'item_name', 'brand', 'product_type', 'bullet_point', 'product_description', 'item_keywords', 'spin_id', '3dmodel_id']);
    for (const [key, raw] of Object.entries(record)) {
      if (excluded.has(key)) continue;
      if (Array.isArray(raw)) {
        const localized = raw.filter(entry => entry && typeof entry === 'object' && !Array.isArray(entry) && typeof entry.language_tag === 'string');
        const english = localized.filter(entry => String(entry.language_tag).startsWith('en'));
        const selected = english.length ? english : localized.length ? [] : raw;
        const values = selected.map(sourceValue).filter((value): value is SourceValue => !!value);
        if (values.length === 1) add(inferredGroup(key), label(key), key, values[0].value, values[0].unit, raw);
        else if (values.length > 1 && values.every(value => value.unit === values[0].unit))
          add(inferredGroup(key), label(key), key, values.map(value => String(value.value)), values[0].unit, raw);
        else values.forEach((value, index) => add(inferredGroup(key), label(key), `${key}.${index}`, value.value, value.unit, value.original));
      } else {
        const value = sourceValue(raw);
        if (value) add(inferredGroup(key), label(key), key, value.value, value.unit, raw);
      }
    }
  } else {
    add('Highlights', 'About this item', 'features', record.features, undefined, record.features);
    let details = record.details;
    if (typeof details === 'string') { try { details = JSON.parse(details); } catch { details = null; } }
    if (details && typeof details === 'object' && !Array.isArray(details)) {
      for (const [key, value] of Object.entries(details)) {
        const measurement = sourceValue(value);
        if (/^customer reviews$/i.test(key)) continue;
        if (measurement) add(inferredGroup(key), key, `details.${key}`, measurement.value, measurement.unit, value);
        else add(inferredGroup(key), key, `details.${key}`, value);
      }
    }
  }
  return output;
}

/** Legacy ABO specifications used a different name for dimensions. */
export function legacySpecificationLabel(attribute: { source?: string | null; sourceKey?: string | null; sourceLabel?: string | null; label: string }): string {
  if (attribute.source === 'AMAZON_BERKELEY' && attribute.sourceKey?.startsWith('item_dimensions.'))
    return `Item dimensions — ${attribute.sourceKey.slice('item_dimensions.'.length).replace(/_/g, ' ')}`;
  return attribute.sourceLabel ?? attribute.label;
}
