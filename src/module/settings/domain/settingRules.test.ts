import {
  buildTaxPayload,
  previewNumber,
  validateAdminFee,
  validateFeeAccount,
  validateNumberFormatPrefix,
  validatePaymentMethodName,
  validateStartNumber,
  validateTagName,
  validateTaxName,
  validateTaxRate,
  validateTaxType,
} from './settingRules';

describe('name validators', () => {
  it.each([
    [validateTaxName, 'validation.taxNameRequired'],
    [validatePaymentMethodName, 'validation.paymentMethodNameRequired'],
    [validateTagName, 'validation.tagNameRequired'],
    [validateNumberFormatPrefix, 'validation.prefixRequired'],
  ])('rejects a blank value with its key', (validate, key) => {
    expect(validate('')).toBe(key);
    expect(validate('   ')).toBe(key);
    expect(validate('PPN')).toBeNull();
  });
});

describe('numeric validators', () => {
  it('accepts a zero or positive tax rate and rejects negative or missing ones', () => {
    expect(validateTaxRate(0)).toBeNull();
    expect(validateTaxRate(11)).toBeNull();
    expect(validateTaxRate(-0.1)).toBe('validation.taxRateMin');
    expect(validateTaxRate(undefined)).toBe('validation.taxRateRequired');
    expect(validateTaxRate('')).toBe('validation.taxRateRequired');
  });

  it('accepts zero or more as an admin fee, rejects negatives', () => {
    expect(validateAdminFee(0)).toBeNull();
    expect(validateAdminFee(-5)).toBe('validation.adminFeeMin');
  });

  it('needs a start number of at least 1', () => {
    expect(validateStartNumber(1)).toBeNull();
    expect(validateStartNumber(0)).toBe('validation.startNumberMin');
    expect(validateStartNumber(undefined)).toBe('validation.startNumberMin');
  });
});

describe('validateTaxType', () => {
  it('requires the user to choose PPN or Other', () => {
    expect(validateTaxType('')).toBe('validation.taxTypeRequired');
    expect(validateTaxType(undefined)).toBe('validation.taxTypeRequired');
    expect(validateTaxType('ppn')).toBeNull();
    expect(validateTaxType('other')).toBeNull();
    expect(validateTaxType('pph')).toBe('validation.taxTypeRequired');
  });
});

describe('validateFeeAccount', () => {
  it('requires a fee account only when an admin fee is charged', () => {
    expect(validateFeeAccount(1500, null)).toBe('validation.feeAccountRequired');
    expect(validateFeeAccount(0.01, '')).toBe('validation.feeAccountRequired');
    expect(validateFeeAccount(1500, 'acc-1')).toBeNull();
    expect(validateFeeAccount(0, null)).toBeNull();
    expect(validateFeeAccount(undefined, null)).toBeNull();
  });
});

describe('previewNumber', () => {
  it('pads the number to six digits and joins prefix and suffix with a slash', () => {
    expect(previewNumber('PRO/INV', 1, '')).toBe('PRO/INV/000001');
    expect(previewNumber('JV', 42, '2026')).toBe('JV/000042/2026');
  });

  it('leaves out the slash of an empty prefix or suffix', () => {
    expect(previewNumber('', 42, '')).toBe('000042');
  });

  it('keeps a number that is already longer than six digits', () => {
    expect(previewNumber('INV', 1234567, '')).toBe('INV/1234567');
  });
});

describe('buildTaxPayload', () => {
  it('sends null for cleared optional accounts and keeps the rate', () => {
    expect(
      buildTaxPayload({
        name: 'PPN',
        taxType: 'ppn',
        rate: 11,
        salesAccount: '',
        purchaseAccount: '',
      })
    ).toEqual({
      name: 'PPN',
      taxType: 'ppn',
      rate: 11,
      salesAccount: null,
      purchaseAccount: null,
    });
  });

  it('keeps chosen accounts for Other taxes', () => {
    expect(
      buildTaxPayload({
        name: 'PPh 23',
        taxType: 'other',
        rate: 2,
        salesAccount: 's1',
        purchaseAccount: 'p1',
      })
    ).toEqual({
      name: 'PPh 23',
      taxType: 'other',
      rate: 2,
      salesAccount: 's1',
      purchaseAccount: 'p1',
    });
  });

  it('does not silently default an unselected tax type to PPN', () => {
    expect(() =>
      buildTaxPayload({
        name: 'Pajak',
        taxType: '',
        rate: 11,
        salesAccount: '',
        purchaseAccount: '',
      })
    ).toThrow('Jenis pajak wajib dipilih sebelum disimpan.');
  });

  it('requires a rate instead of sending an empty placeholder value', () => {
    expect(() =>
      buildTaxPayload({
        name: 'PPN',
        taxType: 'ppn',
        rate: '',
        salesAccount: '',
        purchaseAccount: '',
      })
    ).toThrow('Tarif pajak wajib diisi dengan nilai 0 atau lebih.');
  });
});
