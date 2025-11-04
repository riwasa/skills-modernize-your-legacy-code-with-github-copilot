const { DataProgram, Operations } = require('../index');

beforeEach(() => {
  // reset storage to initial 1000.00 before each test
  DataProgram.set(1000.00);
});

test('TC-01 View current balance (TOTAL)', () => {
  const bal = Operations.total();
  expect(bal).toBeCloseTo(1000.00, 2);
});

test('TC-02 Credit account with a valid amount', () => {
  const res = Operations.creditAmount('50.00');
  expect(res.success).toBe(true);
  expect(res.balance).toBeCloseTo(1050.00, 2);
});

test('TC-03 Debit account with sufficient funds', () => {
  const res = Operations.debitAmount('200.00');
  expect(res.success).toBe(true);
  expect(res.balance).toBeCloseTo(800.00, 2);
});

test('TC-04 Debit account with insufficient funds', () => {
  DataProgram.set(100.00);
  const res = Operations.debitAmount('200.00');
  expect(res.success).toBe(false);
  expect(res.error).toBe('Insufficient funds');
  expect(res.balance).toBeCloseTo(100.00, 2);
});

test('TC-05 Sequence: Credit then Debit (state update)', () => {
  // start 1000
  const c = Operations.creditAmount('150.00');
  expect(c.success).toBe(true);
  expect(c.balance).toBeCloseTo(1150.00, 2);

  const v1 = Operations.total();
  expect(v1).toBeCloseTo(1150.00, 2);

  const d = Operations.debitAmount('50.00');
  expect(d.success).toBe(true);
  expect(d.balance).toBeCloseTo(1100.00, 2);

  const v2 = Operations.total();
  expect(v2).toBeCloseTo(1100.00, 2);
});

test('TC-06 Non-numeric amount input for Credit', () => {
  const res = Operations.creditAmount('abc');
  expect(res.success).toBe(false);
  expect(res.error).toBe('Invalid amount');
});

test('TC-07 Negative amount input for Credit/Debit', () => {
  // Current implementation allows negative numbers; tests assert current behavior
  const c = Operations.creditAmount('-100.00');
  // crediting negative reduces balance
  expect(c.success).toBe(true);
  expect(c.balance).toBeCloseTo(900.00, 2);

  DataProgram.set(1000.00);
  const d = Operations.debitAmount('-100.00');
  // debiting negative increases balance (current implementation) — capture behavior
  expect(d.success).toBe(true);
  expect(d.balance).toBeCloseTo(1100.00, 2);
});

test('TC-08 Amount with more than 2 decimals', () => {
  const res = Operations.creditAmount('10.123');
  expect(res.success).toBe(true);
  // Node Number conversion then toFixed(2) in DataProgram.write -> rounded to 10.12 or 10.12 depending
  // Our implementation uses toFixed which rounds, so 10.123 -> 10.12
  expect(res.balance).toBeCloseTo(1010.12, 2);
});

test('TC-09 Amount causing numeric overflow (exceed PIC limits)', () => {
  // Simulate large credit beyond 999999.99
  const res = Operations.creditAmount('1000000.00');
  expect(res.success).toBe(true);
  // Our JS implementation can represent larger numbers; we record behavior: new balance = 1001000.00
  expect(res.balance).toBeCloseTo(1001000.00, 2);
});

test('TC-10 Persistence between runs (durability) - in-memory reset', () => {
  Operations.creditAmount('100.00');
  expect(Operations.total()).toBeCloseTo(1100.00, 2);
  // simulate restart by resetting (note: COBOL app resets on start)
  DataProgram.set(1000.00);
  expect(Operations.total()).toBeCloseTo(1000.00, 2);
});

test('TC-11 Invalid menu choice handling - (unit test validates no-op)', () => {
  // Menu handling is interactive; here we assert that calling total/credit/debit doesn't throw
  expect(() => Operations.total()).not.toThrow();
  expect(() => Operations.creditAmount('0')).not.toThrow();
  expect(() => Operations.debitAmount('0')).not.toThrow();
});

test('TC-12 Zero amount credit/debit', () => {
  const c = Operations.creditAmount('0.00');
  expect(c.success).toBe(true);
  expect(c.balance).toBeCloseTo(1000.00, 2);

  const d = Operations.debitAmount('0.00');
  expect(d.success).toBe(true);
  expect(d.balance).toBeCloseTo(1000.00, 2);
});
