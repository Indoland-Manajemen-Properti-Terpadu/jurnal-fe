import type {
  Paginated,
  Product,
  ProductCategory,
  ProductTag,
  ProductUnit,
  Tax,
} from '@/module/products/domain/product';
import type {
  PaginatedDto,
  ProductCategoryDto,
  ProductDto,
  TagDto,
  TaxDto,
  UnitDto,
  UnitReferenceDto,
} from './productDto';

export const mapCategory = (dto: ProductCategoryDto): ProductCategory => ({
  id: dto.id,
  name: dto.name,
  description: dto.description,
  categoryCode: dto.categoryCode,
  isActive: dto.isActive,
  createdAt: dto.createdAt,
});

export const mapUnit = (dto: UnitDto): ProductUnit => ({
  id: dto.id,
  name: dto.name,
  description: dto.description,
  createdAt: dto.createdAt,
});

export const mapTax = (dto: TaxDto): Tax => ({
  id: dto.id,
  name: dto.name,
  rate: dto.rate,
  ...(dto.taxType && { taxType: dto.taxType }),
  ...(dto.dppNumerator !== undefined && { dppNumerator: dto.dppNumerator }),
  ...(dto.dppDenominator !== undefined && { dppDenominator: dto.dppDenominator }),
  ...(dto.isActive !== undefined && { isActive: dto.isActive }),
});

export const mapTag = (dto: TagDto): ProductTag => ({
  id: dto.id || dto._id || '',
  name: dto.name || '',
  color: dto.color || null,
});

const extractId = (val: unknown): string | null => {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && 'id' in val) return String((val as { id: unknown }).id);
  if (typeof val === 'object' && '_id' in val) return String((val as { _id: unknown })._id);
  return null;
};

/** Unpopulated Mongo ids are references, never user-facing unit labels. */
const mapUnitReference = (unit: UnitReferenceDto | undefined) => {
  if (typeof unit === 'string') {
    return /^[a-f0-9]{24}$/i.test(unit)
      ? { unit: null, unitId: unit }
      : { unit: unit || null, unitId: null };
  }
  return { unit: unit?.name || null, unitId: extractId(unit) };
};

export const mapProduct = (dto: ProductDto): Product => {
  const categoryRaw = dto.productCategory || dto.category;
  const baseUnit = mapUnitReference(dto.unit);
  const buyUnit = dto.buyingInfo?.unit ? mapUnitReference(dto.buyingInfo.unit) : baseUnit;
  const sellUnit = dto.sellingInfo?.unit ? mapUnitReference(dto.sellingInfo.unit) : baseUnit;
  return {
    id: dto.id || dto._id || '',
    name: dto.name || '',
    sku: dto.sku || dto.SKU || '',
    image: dto.image ?? null,
    externalCode: dto.external_code ?? dto.externalCode ?? null,
    ...baseUnit,
    category: categoryRaw
      ? {
          id: categoryRaw.id || categoryRaw._id || '',
          name: categoryRaw.name || '',
        }
      : null,
    buyingInfo: {
      ...buyUnit,
      isPurchased: dto.buyingInfo?.isPurchased ?? false,
      unitPrice: dto.buyingInfo?.unitPrice ?? null,
      purchaseAccount: extractId(dto.buyingInfo?.purchaseAccount),
      purchaseTax: extractId(dto.buyingInfo?.purchaseTax),
    },
    sellingInfo: {
      ...sellUnit,
      isSold: dto.sellingInfo?.isSold ?? false,
      unitPrice: dto.sellingInfo?.unitPrice ?? null,
      salesAccount: extractId(dto.sellingInfo?.salesAccount),
      accountReceivable: extractId(dto.sellingInfo?.accountReceivable),
      salesTax: extractId(dto.sellingInfo?.salesTax),
    },
    inventoryInfo: {
      isTracked: dto.inventoryInfo?.isTracked ?? false,
      inventoryAccount: extractId(dto.inventoryInfo?.inventoryAccount),
      minStock: dto.inventoryInfo?.minStock ?? 0,
    },
    // An id the service did not expand has no name to show, so it is left out.
    tags: (dto.tags ?? []).flatMap((tag) => (tag?.name ? [mapTag(tag)] : [])),
    countingOpname:
      dto.countingOpname?.id && dto.countingOpname.number
        ? { id: dto.countingOpname.id, number: dto.countingOpname.number }
        : null,
    createdAt: dto.createdAt || dto.created_at || '',
    updatedAt: dto.updatedAt || dto.updated_at || '',
  };
};

export const mapPaginated = <D, T>(dto: PaginatedDto<D>, map: (d: D) => T): Paginated<T> => ({
  items: (dto.data ?? []).map(map),
  pagination: dto.pagination,
});
