import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import sanitizeHtml = require('sanitize-html');
import { decodeHTML } from 'entities';
import { PrismaService } from '../prisma/prisma.service';
import { ProductContentDto } from './dto/product-content.dto';
import { legacySpecificationLabel, mapStructuredContent } from '../catalog-import/structured-content';

export function normalizeProductContent(dto: ProductContentDto) {
    const clean = (value: string) => decodeHTML(sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })).trim();
    const groupName = clean(dto.groupName), label = clean(dto.label), unit = dto.unit ? clean(dto.unit) : null;
    if (!groupName || !label) throw new BadRequestException('Group and label are required');
    let value: Prisma.InputJsonValue;
    if (dto.valueType === 'TEXT' && typeof dto.value === 'string' && dto.value.length <= 4000 && clean(dto.value)) value = clean(dto.value);
    else if (dto.valueType === 'NUMBER' && typeof dto.value === 'number' && Number.isFinite(dto.value)) value = dto.value;
    else if (dto.valueType === 'BOOLEAN' && typeof dto.value === 'boolean') value = dto.value;
    else if (dto.valueType === 'LIST' && Array.isArray(dto.value) && dto.value.length > 0 && dto.value.length <= 50 && dto.value.every(v => typeof v === 'string' && v.length <= 1000 && clean(v))) value = dto.value.map(v => clean(v));
    else throw new BadRequestException('Value does not match the selected type');
    return { groupName, label, value, valueType: dto.valueType, unit, position: dto.position, manuallyEdited: true };
}

@Injectable()
export class ProductContentService {
  constructor(private readonly prisma: PrismaService) {}

  async adminContent(productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true, contentAttributes: { orderBy: [{ position: 'asc' }, { id: 'asc' }] }, sources: { select: { source: true, externalId: true, record: { select: { payload: true } } } } } });
    if (!product) throw new NotFoundException('Product not found');
    return { attributes: product.contentAttributes, sources: product.sources };
  }

  async save(productId: string, dto: ProductContentDto, id?: string) {
    const data = normalizeProductContent(dto);
    if (id) {
      const existing = await this.prisma.productContentAttribute.findFirst({ where: { id, productId }, select: { id: true } });
      if (!existing) throw new NotFoundException('Product content not found');
      return this.prisma.productContentAttribute.update({ where: { id }, data });
    }
    if (!(await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true } }))) throw new NotFoundException('Product not found');
    return this.prisma.productContentAttribute.create({ data: { ...data, productId } });
  }

  async remove(productId: string, id: string) {
    const result = await this.prisma.productContentAttribute.updateMany({ where: { id, productId, hidden: false }, data: { hidden: true, manuallyEdited: true } });
    if (!result.count) throw new NotFoundException('Product content not found');
    return { removed: true };
  }

  async restore(productId: string, id: string) {
    const result = await this.prisma.productContentAttribute.updateMany({ where: { id, productId, hidden: true }, data: { hidden: false, manuallyEdited: true } });
    if (!result.count) throw new NotFoundException('Product content not found');
    return { restored: true };
  }

  /** Copy the already stored text as-is; original units cannot be reconstructed. */
  async backfill(productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true, contentAttributes: { select: { sourceLabel: true, source: true, sourceKey: true, label: true } }, attributeValues: { include: { attributeDefinition: { select: { name: true } } } } } });
    if (!product) throw new NotFoundException('Product not found');
    return this.prisma.$transaction(async tx => {
      for (const [position, attribute] of product.attributeValues.entries()) {
        const sourceKey = `legacy.${attribute.id}`;
        if (product.contentAttributes.some(existing => legacySpecificationLabel(existing).toLowerCase() === attribute.attributeDefinition.name.toLowerCase() && !(existing.source === 'LEGACY' && existing.sourceKey === sourceKey))) continue;
        await tx.productContentAttribute.upsert({
          where: { productId_source_sourceKey: { productId, source: 'LEGACY', sourceKey } },
          create: { productId, source: 'LEGACY', sourceKey, sourceLabel: attribute.attributeDefinition.name, groupName: 'Existing specifications', label: attribute.attributeDefinition.name, value: attribute.value, valueType: 'TEXT', original: attribute.value, position },
          update: {},
        });
      }
      return { processed: product.attributeValues.length };
    });
  }

  /** Re-map saved source records without deleting missing values or replacing edits. */
  async remapSources(productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true, sources: { include: { record: true } } } });
    if (!product) throw new NotFoundException('Product not found');
    const available = product.sources.filter(source => source.record && ['AMAZON_BERKELEY', 'AMAZON'].includes(source.source));
    if (!available.length) throw new BadRequestException('No retained source record is available for this product.');
    return this.prisma.$transaction(async tx => {
      let added = 0;
      const conflictDetails: Array<{ id: string; label: string; source: string }> = [];
      for (const source of available) {
        const payload = source.record!.payload;
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) continue;
        const mapped = mapStructuredContent(source.source === 'AMAZON_BERKELEY' ? 'abo' : 'amazon', payload as Record<string, unknown>);
        for (const attribute of mapped) {
          const key = { productId, source: source.source, sourceKey: attribute.sourceKey };
          const inserted = await tx.productContentAttribute.createMany({ data: [{ ...key, sourceLabel: attribute.label, groupName: attribute.groupName, label: attribute.label, value: attribute.value, valueType: attribute.valueType, unit: attribute.unit, position: attribute.position, original: attribute.original === null ? Prisma.JsonNull : JSON.parse(JSON.stringify(attribute.original)) }], skipDuplicates: true });
          if (inserted.count) { added++; continue; }
          const existing = await tx.productContentAttribute.findUnique({ where: { productId_source_sourceKey: key } });
          if (existing && (JSON.stringify(existing.value) !== JSON.stringify(attribute.value) || (existing.unit ?? null) !== (attribute.unit ?? null)))
            conflictDetails.push({ id: existing.id, label: existing.label, source: source.source });
        }
      }
      return { added, conflicts: conflictDetails.length, conflictDetails };
    });
  }
}
