import type {
  NamedRef,
  WarehouseRef,
  PartyRef,
  PaymentMethodRef,
  PaymentTermOption,
  ProductRef,
  TaxRef,
} from '@/module/purchases/domain/purchaseCommon';
import type { PurchaseAccessProfile } from '@/module/purchases/domain/purchaseAccess';
import type { PaymentRequestFundingOptions } from '@/module/purchases/domain/paymentRequest';
import { PURCHASE_API } from '@/module/purchases/infrastructure/purchaseEndpoints';
import type {
  ApiEnvelope,
  ContactListDto,
  ListDto,
  PartyDto,
  PaymentMethodDto,
  ProductDto,
  TaxDto,
} from '@/module/purchases/infrastructure/purchaseDto';
import type { PaymentRequestFundingOptionsDto } from '@/module/purchases/infrastructure/paymentRequestFundingDto';
import type { MyPermissionsDto } from '@/module/purchases/infrastructure/purchaseLookupDto';
import { http } from '@/module/purchases/infrastructure/purchaseHttp';
import {
  toParty,
  toPaymentMethod,
  toProduct,
  toTax,
} from '@/module/purchases/infrastructure/purchaseMappers';

const PICKER_LIMIT = 50;

export type PaymentRequestVendorSource = 'REGULAR' | 'ADVANCE';

interface PaymentRequestVendorOptionDto {
  vendor: string;
  vendorName: string;
  billCount: number;
  availableAmount: number;
}

/** Vendors with verified bills that remain available for a Payment Request. */
export const listPaymentRequestVendorOptions = async (
  source: PaymentRequestVendorSource
): Promise<Pick<PartyRef, 'id' | 'name'>[]> => {
  const { data } = await http.get<ApiEnvelope<{ vendors: PaymentRequestVendorOptionDto[] }>>(
    PURCHASE_API.paymentRequestVendorOptions,
    { source }
  );
  return data.vendors.map(({ vendor, vendorName }) => ({ id: vendor, name: vendorName }));
};

/** Cash and bank accounts the backend permits for this request amount. */
export const listPaymentRequestFundingOptions = async (
  amount: number
): Promise<PaymentRequestFundingOptions> => {
  const { data } = await http.get<ApiEnvelope<PaymentRequestFundingOptionsDto>>(
    PURCHASE_API.paymentRequestFundingOptions,
    { amount }
  );
  return {
    precision: data.precision,
    accounts: data.accounts.map((option) => ({
      account: {
        id: option.account.id,
        name: option.account.name ?? '',
        accountNumber: option.account.accountNumber ?? '',
      },
      balance: option.balance,
      needed: option.needed,
      shortage: option.shortage,
      sufficient: option.sufficient,
    })),
  };
};

/** Suppliers matching a search; the picker queries as the user types. */
export const searchSuppliers = async (search?: string): Promise<PartyRef[]> => {
  const { data } = await http.get<ApiEnvelope<ContactListDto<PartyDto>>>(PURCHASE_API.contacts, {
    contactType: 'Supplier',
    search,
    limit: PICKER_LIMIT,
    page: 1,
  });
  return data.data.map(toParty);
};

type PurchasableProductDto = ProductDto & { buyingInfo?: { isPurchased?: boolean } };

/** Products flagged as purchasable. */
export const searchPurchasableProducts = async (search?: string): Promise<ProductRef[]> => {
  const { data } = await http.get<ApiEnvelope<{ data: PurchasableProductDto[] }>>(
    PURCHASE_API.products,
    { search, limit: 100, page: 1 }
  );
  return data.data
    .filter((product) => product.buyingInfo?.isPurchased)
    .map((product) => toProduct(product))
    .filter((product): product is ProductRef => product !== null);
};

export const listTaxes = async (): Promise<TaxRef[]> => {
  const { data } = await http.get<ApiEnvelope<{ data: TaxDto[] }>>(PURCHASE_API.taxes, {
    limit: 100,
    page: 1,
  });
  return data.data.flatMap((tax) => {
    const mapped = toTax(tax);
    return mapped ? [mapped] : [];
  });
};

export const listPaymentMethods = async (): Promise<PaymentMethodRef[]> => {
  const { data } = await http.get<ApiEnvelope<{ data: PaymentMethodDto[] }>>(
    PURCHASE_API.paymentMethods
  );
  return data.data.map((method) => toPaymentMethod(method) as PaymentMethodRef);
};

interface PaymentTermDto {
  id: string;
  name: string;
  days?: number | null;
  advanceType?: PaymentTermOption['advanceType'] | null;
  billingSplit?: PaymentTermOption['billingSplit'] | null;
  hasDueTerm?: boolean | null;
  hasRetention?: boolean | null;
  defaultAdvancePercent?: number | null;
  defaultInstallments?: number | null;
  defaultPeriods?: number | null;
  periodUnit?: PaymentTermOption['periodUnit'] | null;
  defaultDueDays?: number | null;
  defaultRetentionPercent?: number | null;
  defaultMaintenanceDuration?: number | null;
  defaultMaintenanceUnit?: 'day' | 'month' | 'year' | null;
  defaultMaintenanceMonths?: number | null;
  summary?: { paymentLabel?: string; billingLabel?: string; dueLabel?: string } | null;
  isActive?: boolean | null;
}

/**
 * Active payment terms for the quote and the bill. `appliesTo` keeps only the terms for goods or for
 * services (a term for both stays); without it every active term comes back. The answer is a plain
 * list, not a page.
 */
export const listPaymentTerms = async (
  appliesTo?: 'goods' | 'service'
): Promise<PaymentTermOption[]> => {
  const { data } = await http.get<ApiEnvelope<PaymentTermDto[]>>(
    `${PURCHASE_API.paymentTerms}/options`,
    { appliesTo }
  );
  return data.map((term) => ({
    id: term.id,
    name: term.name,
    days: term.days ?? 0,
    advanceType: term.advanceType ?? 'none',
    billingSplit: term.billingSplit ?? 'single',
    hasDueTerm: Boolean(term.hasDueTerm),
    hasRetention: Boolean(term.hasRetention),
    defaultAdvancePercent: term.defaultAdvancePercent ?? null,
    defaultInstallments: term.defaultInstallments ?? null,
    defaultPeriods: term.defaultPeriods ?? null,
    periodUnit: term.periodUnit ?? 'monthly',
    defaultDueDays: term.defaultDueDays ?? null,
    defaultRetentionPercent: term.defaultRetentionPercent ?? null,
    defaultMaintenanceDuration:
      term.defaultMaintenanceDuration ?? term.defaultMaintenanceMonths ?? null,
    defaultMaintenanceUnit: term.defaultMaintenanceUnit ?? 'month',
    paymentLabel: term.summary?.paymentLabel ?? '',
    billingLabel: term.summary?.billingLabel ?? '',
    dueLabel: term.summary?.dueLabel ?? '',
    isActive: term.isActive !== false,
  }));
};

export const getAccessProfile = async (): Promise<PurchaseAccessProfile> => {
  const body = await http.get<MyPermissionsDto>(PURCHASE_API.myPermissions);
  const rights: PurchaseAccessProfile['rights'] = {};
  body.permissions.forEach((item) => {
    rights[item.menuId] = {
      create: Boolean(item.create),
      read: Boolean(item.read),
      update: Boolean(item.update),
      delete: Boolean(item.delete),
    };
  });
  return { isSuperAdmin: body.role === 'superadmin', rights };
};

interface NamedDto {
  id: string;
  name: string;
}

/** Active departments of the site, for the department choice of a request. */
export const listDepartments = async (): Promise<NamedRef[]> => {
  const { data } = await http.get<ApiEnvelope<ListDto<NamedDto>>>(PURCHASE_API.departments, {
    isActive: true,
    limit: 200,
  });
  return data.results.map(({ id, name }) => ({ id, name }));
};

/** Units of measure, for the lines of a request. The service allows at most 100 per page. */
export const listUnits = async (): Promise<NamedRef[]> => {
  const { data } = await http.get<ApiEnvelope<{ data: NamedDto[] }>>(PURCHASE_API.units, {
    limit: 100,
  });
  return data.data.map(({ id, name }) => ({ id, name }));
};

/**
 * Active warehouses, for the delivery warehouse of a request or an order. The options call needs
 * only the stock right or the request right, so a requester without stock access can still load
 * it. The main warehouse is first and marked, because a new request starts on it.
 */
export const listWarehouses = async (): Promise<WarehouseRef[]> => {
  const { data } = await http.get<
    ApiEnvelope<(NamedDto & { code?: string | null; isDefault?: boolean })[]>
  >(PURCHASE_API.warehouseOptions);
  return data.map(({ id, name, code, isDefault }) => ({
    id,
    name,
    ...(code ? { code } : {}),
    isDefault: isDefault === true,
  }));
};

/** Transaction tags a bill can carry (the service allows 100 per page). */
export const listTags = async (): Promise<NamedRef[]> => {
  const { data } = await http.get<ApiEnvelope<{ data: NamedDto[] }>>(PURCHASE_API.tags, {
    limit: 100,
  });
  return data.data.map(({ id, name }) => ({ id, name }));
};

export const createTag = async (name: string): Promise<string | null> => {
  const { data } = await http.post<ApiEnvelope<{ id?: string }>>(PURCHASE_API.tags, { name });
  return data.id ?? null;
};
