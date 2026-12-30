export type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: Pagination;
};

export type ProductCategory = {
  id: string;
  name: string;
  description: string | null;
  categoryCode: string;
  isActive: boolean;
  createdAt: string;
};

export type ProductUnit = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};

export type Tax = {
  id: string;
  name: string;
  rate: number;
  taxType?: 'ppn' | 'other' | 'pph';
  dppNumerator?: number;
  dppDenominator?: number;
  isActive?: boolean;
};

export type AccountOption = {
  id: string;
  label: string;
  categoryID?: string;
  disabled?: boolean;
};

export type MasterDataItem = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  code?: string;
};

export type BuyingInfo = {
  /** Purchase unit from the API; older products may only have the base unit. */
  unit?: string | null;
  unitId?: string | null;
  isPurchased: boolean;
  unitPrice: number | null;
  purchaseAccount: string | null;
  purchaseTax: string | null;
};

export type SellingInfo = {
  /** Sales unit from the API; older products may only have the base unit. */
  unit?: string | null;
  unitId?: string | null;
  isSold: boolean;
  unitPrice: number | null;
  salesAccount: string | null;
  accountReceivable: string | null;
  salesTax: string | null;
};

export type InventoryInfo = {
  isTracked: boolean;
  inventoryAccount: string | null;
  minStock: number;
};

export type ProductTag = {
  id: string;
  name: string;
  color: string | null;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  image: string | null;
  externalCode: string | null;
  /** Name of the product's unit (Jam, Bulan, ...), when it has one. */
  unit: string | null;
  unitId: string | null;
  category: Pick<ProductCategory, 'id' | 'name'> | null;
  tags: ProductTag[];
  buyingInfo: BuyingInfo;
  sellingInfo: SellingInfo;
  inventoryInfo: InventoryInfo;
  /** The stock count counting this product now; tracking and the unit cannot change until it ends. */
  countingOpname: { id: string; number: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductListParams = {
  page: number;
  limit: number;
  search?: string;
  /** Tag ids; a product with any of them matches. */
  tag?: string[];
};

export type ProductFormValues = {
  name: string;
  sku: string;
  productCategory: string | null;
  /** One unit per product; the API cannot clear it once set. */
  unit: string | null;
  image: File | null;
  /** Tag names; the service creates the ones it does not know yet. */
  tags: string[];
  buyingInfo: BuyingInfo;
  sellingInfo: SellingInfo;
  inventoryInfo: InventoryInfo;
};

export type MasterDataInput = {
  name: string;
  description: string | null;
};
