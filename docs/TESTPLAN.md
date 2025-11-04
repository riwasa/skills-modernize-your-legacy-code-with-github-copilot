# Test Plan for School Accounting COBOL App

This test plan covers the current business logic implemented in the COBOL application (`src/cobol/main.cob`, `src/cobol/operations.cob`, `src/cobol/data.cob`). Use this plan with business stakeholders to validate behavior before/after migration to Node.js.

Each row below is a test case which includes the required headings: Test Case ID, Test Case Description, Pre-conditions, Test Steps, Expected Result, Actual Result, Status (Pass/Fail), Comments.

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status (Pass/Fail) | Comments |
|---|---|---|---|---:|---|---|---|
| TC-01 | View current balance (TOTAL) | App compiled and running. Default in-memory balance = 1000.00 (from source). | 1. From menu enter `1` for View Balance. | Program reads stored balance via `DataProgram` READ and displays `1000.00` (or current stored value). | | | |
| TC-02 | Credit account with a valid amount | App compiled and running. Stored balance known (1000.00). | 1. From menu enter `2` (Credit). 2. When prompted, enter `50.00`. | Program reads balance, adds 50.00, writes back via `DataProgram` WRITE, and displays new balance `1050.00`. | | | |
| TC-03 | Debit account with sufficient funds | Stored balance >= amount to debit (e.g., 1000.00). | 1. From menu enter `3` (Debit). 2. When prompted, enter `200.00`. | Program reads balance, checks `FINAL-BALANCE >= AMOUNT`, subtracts 200.00, persists new balance `800.00`, and displays result. | | | |
| TC-04 | Debit account with insufficient funds | Stored balance < requested debit (e.g., balance 100.00, debit 200.00). | 1. From menu enter `3` (Debit). 2. Enter `200.00`. | Program reads balance, sees insufficient funds, does not update stored balance, and displays `Insufficient funds for this debit.` | | | |
| TC-05 | Sequence: Credit then Debit (state update) | Start balance 1000.00. | 1. Credit 150.00 (menu 2 → 150.00). 2. View balance (menu 1). 3. Debit 50.00 (menu 3 → 50.00). 4. View balance (menu 1). | After credit: 1150.00 displayed. After first view: 1150.00. After debit: 1100.00 displayed. Final view shows 1100.00. | | | |
| TC-06 | Non-numeric amount input for Credit | App compiled and running. | 1. Menu 2 (Credit). 2. Enter a non-numeric string (e.g., `abc`). | Behaviour is undefined in current COBOL code: `ACCEPT AMOUNT` may treat input as zero or cause unexpected numeric conversion behavior; program likely accepts but produces an incorrect result or runtime error. Expected to be flagged as validation missing; stakeholder decision required. | | | |
| TC-07 | Negative amount input for Credit/Debit | App compiled and running. | 1. Menu 2 (Credit). 2. Enter `-100.00`. Repeat for Debit. | Current app has no explicit sign validation. COBOL numeric PIC may accept sign if entered correctly; behavior depends on runtime CONVERT. Stakeholder: decide whether negatives should be rejected. Expected: reject negative input (business rule) — currently not implemented. | | | |
| TC-08 | Amount with more than 2 decimals | App compiled and running. | 1. Menu 2 (Credit). 2. Enter `10.123`. | COBOL PIC 9(6)V99 rounds/truncates to two decimals depending on runtime; expected result should be specified (e.g., 10.12 or 10.13). Current code does not explicitly round — record observed behavior and decide. | | | |
| TC-09 | Amount causing numeric overflow (exceed PIC 9(6)V99) | App compiled and running. | 1. Menu 2 (Credit). 2. Enter a very large amount `1000000.00` (1,000,000.00 which exceeds 9(6) max 999,999.99). | COBOL numeric overflow may occur or value will be truncated causing incorrect balance. Expected: application should reject/validate, but current code does not — record observed behavior. | | | |
| TC-10 | Persistence between runs (durability) | App compiled and running. | 1. Credit 100.00. 2. Exit program. 3. Restart program. 4. View balance. | Current implementation stores balance only in working-storage (in-memory). Expected: balance resets to initial 1000.00 on new run. Record this as limitation. | | | |
| TC-11 | Invalid menu choice handling | App compiled and running. | 1. At menu, enter `9` or `.` or `abc`. | Program displays `Invalid choice, please select 1-4.` and returns to the menu. Validate that program remains stable. | | | |
| TC-12 | Zero amount credit/debit | App compiled and running. | 1. Menu 2 (Credit). 2. Enter `0.00`. 3. Repeat for Debit. | Credit zero: balance unchanged, but program writes back same balance; display consistent message. Debit zero: treated as success (no change) unless business rule forbids zero-value transactions. | | | |

---

Notes and guidance for stakeholders:

- Fields `AMOUNT`, `STORAGE-BALANCE`, and `FINAL-BALANCE` are declared as `PIC 9(6)V99` (max 999,999.99). Test cases TC-08 and TC-09 are important to determine desired numeric rounding/truncation and overflow handling.
- The current implementation is a single-account in-memory demo. For a real school accounting system we must add per-student master records, durable storage, and robust validation.
- Use the Expected Result column above to record the required business outcome (for example: "Reject negative amounts with error message" or "Round to nearest cent"). Once stakeholders agree, use the Actual Result and Status columns during test execution.
- When porting to Node.js, implement unit tests that assert the arithmetic behavior (credit/debit), boundary handling (max/min), and validation rules defined by stakeholders.

If you want, I can:
- Commit this `docs/TESTPLAN.md` to your branch.
- Create a small Node.js test harness that implements these cases as automated integration tests and demonstrates the current COBOL behavior versus the new Node implementation.
