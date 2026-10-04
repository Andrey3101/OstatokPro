import { isValidGtin, parseScannedCode } from '../services/barcodeScanService';

jest.mock('../database/connection', () => ({ prisma: {} }));
jest.mock('../services/marketplaceSyncService', () => ({ pushStocks: jest.fn() }));

describe('штрихкоды и коды маркировки', () => {
  it('проверяет контрольную цифру GTIN', () => {
    expect(isValidGtin('4600000000015')).toBe(true);
    expect(isValidGtin('4600000000016')).toBe(false);
    expect(isValidGtin('96385074')).toBe(true); // EAN-8
    expect(isValidGtin('036000291452')).toBe(true); // UPC-A
  });

  it('разбирает DataMatrix «Честный знак»', () => {
    const raw = '0104600000000015215abcDEF\u001d91EE10\u001d92testcrypto';
    const p = parseScannedCode(raw);
    expect(p.isMarkingCode).toBe(true);
    expect(p.gtin).toBe('04600000000015');
    expect(p.barcode).toBe('4600000000015');
    expect(p.serial).toBe('5abcDEF');
  });

  it('обычный нецифровой код не проверяет контрольную сумму', () => {
    expect(parseScannedCode('SKU-123').checksumValid).toBeNull();
  });
});
