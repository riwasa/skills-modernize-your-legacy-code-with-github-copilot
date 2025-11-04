# School Accounting COBOL Programs

This `docs/README.md` documents the COBOL programs in `src/cobol/` used for a simple school accounting example. It explains the purpose of each file, the key procedures/paragraphs, data items and the explicit business rules implemented in the code.

## Files

### `src/cobol/main.cob`
- Purpose: Program entrypoint and user interface. Presents a simple text menu to perform account operations and orchestrates calls to the operations module.
- Key paragraphs / routines:
  - `MAIN-LOGIC` (Procedure Division entry point) — the main loop that displays the menu, accepts user input, and routes to operations.
- I/O and interactions:
  - Uses `DISPLAY`/`ACCEPT` for a console-based menu.
  - Calls `Operations` via `CALL 'Operations' USING <operation-string>` to execute requested actions.
- Notes:
  - Accepts numeric choice in `USER-CHOICE` and controls loop with `CONTINUE-FLAG`.

### `src/cobol/operations.cob`
- Purpose: Implements the business logic for account operations (view total, credit, debit) and delegates persistence to the data module.
- Program-ID: `Operations`
- Key data items:
  - `OPERATION-TYPE` (PIC X(6)) — local copy of the passed operation string.
  - `AMOUNT` (PIC 9(6)V99) — amount to credit/debit.
  - `FINAL-BALANCE` (PIC 9(6)V99) — balance used during operations (initialized to 1000.00 in the source).
- Linkage:
  - `PASSED-OPERATION` in the LINKAGE SECTION — receives the operation string from `main.cob`.
- Key logic / paragraphs:
  - Procedure Division using `PASSED-OPERATION`:
    - If `OPERATION-TYPE = 'TOTAL '` then calls `DataProgram` with `'READ'` to fetch balance and `DISPLAY` it.
    - If `OPERATION-TYPE = 'CREDIT'` then prompts for `AMOUNT`, reads current balance (`CALL 'DataProgram' USING 'READ', FINAL-BALANCE`), adds `AMOUNT` to `FINAL-BALANCE`, then writes back (`CALL 'DataProgram' USING 'WRITE', FINAL-BALANCE`).
    - If `OPERATION-TYPE = 'DEBIT '` then prompts for `AMOUNT`, reads current balance, checks `FINAL-BALANCE >= AMOUNT` and if so subtracts and writes back; otherwise displays an "Insufficient funds" message.
  - Ends each invocation with `GOBACK` (returns control to caller).
- Notes:
  - The operations module uses `CALL` to interact with the data persistence module rather than performing direct storage manipulation.

### `src/cobol/data.cob` (Program-ID: `DataProgram`)
- Purpose: Simple in-memory persistence for the account balance; it provides `READ` and `WRITE` semantics for a single stored balance.
- Key data items:
  - `STORAGE-BALANCE` (PIC 9(6)V99) — module-local stored balance (initialized to 1000.00).
  - `OPERATION-TYPE` (PIC X(6)) — copy of the passed operation.
- Linkage Section:
  - `PASSED-OPERATION` (PIC X(6)) — operation (READ/WRITE) passed by caller.
  - `BALANCE` (PIC 9(6)V99) — balance value passed back/forth.
- Key logic:
  - If `PASSED-OPERATION = 'READ'` then move `STORAGE-BALANCE` to `BALANCE` (caller receives current balance).
  - If `PASSED-OPERATION = 'WRITE'` then move `BALANCE` to `STORAGE-BALANCE` (update stored balance).
  - Ends with `GOBACK` to return to caller.
- Notes:
  - This program simulates persistence in working-storage only. There is no file I/O or durable storage in the current code.

## Business rules implemented (explicit)
- Only a single global account is represented (a single `STORAGE-BALANCE`), not per-student accounts.
- Credit (deposit) logic:
  - The entered credit `AMOUNT` is added to the stored balance and then persisted via `DataProgram` WRITE.
- Debit (withdrawal) logic:
  - Debit is allowed only if `FINAL-BALANCE >= AMOUNT`. If not, the operation is rejected and the balance remains unchanged. The user sees an "Insufficient funds" message.
- Read/Total logic:
  - The `TOTAL` operation reads the stored balance and displays it.
- Numeric representation and limits:
  - Amounts and balances use `PIC 9(6)V99` — i.e., up to 6 digits before the decimal and 2 decimal places (max: 999999.99). No explicit overflow handling beyond COBOL numeric semantics is present.

## Key assumptions and limitations
- Single-account model: The code holds exactly one account balance in memory (`STORAGE-BALANCE`). Real school accounting would require per-student master records keyed by student ID.
- No file or database persistence: Balance is stored in working-storage and will be lost when the program exits. For durability, file access or a database should be introduced.
- Simple console UI: Uses `DISPLAY` and `ACCEPT` for interactive use. For batch processing, the driver (`main.cob`) should be adapted to read transaction files.
- Minimal validation: Input amounts are accepted as-is; there is no explicit validation for non-numeric input, negative amounts, or extremely large values.

## Suggested next steps for modernization
1. Introduce a per-student master record structure and a transaction input file:
   - Replace the single `STORAGE-BALANCE` with a FILE SECTION master file keyed by student ID.
   - Add a transaction input file (one record per transaction) and implement batch processing.
2. Add durable storage:
   - Use COBOL file I/O (FILE-CONTROL / FILE SECTION) or integrate with a DB to persist balances.
3. Improve validation and error handling:
   - Validate `AMOUNT` input, ensure sign handling, and add routines for malformed inputs.
4. Separate concerns further:
   - Keep `main.cob` as an orchestration layer, keep `operations.cob` to only contain business logic, and create a dedicated `persistence.cob` or extend `DataProgram` for I/O.
5. Add automated tests and build:
   - Use GnuCOBOL (`cobc`) to compile in CI and add small runnable scenarios that verify credit/debit behavior.

## How to compile & run (local example using GnuCOBOL)
- Compile all programs and link them together into a single executable:

```bash
cobc -x -free -o accounting src/cobol/main.cob src/cobol/operations.cob src/cobol/data.cob
```

- Run the program:

```bash
./accounting
```

Note: The programs use `CALL` to invoke `Operations` and `DataProgram`. When compiling and linking with `cobc`, the calls will be resolved if all object modules are linked into the executable.

## Small checklist for reviewers
- [ ] Add per-student records and transaction file processing
- [ ] Replace in-memory `STORAGE-BALANCE` with durable storage
- [ ] Add input validation and error logging
- [ ] Introduce automated compile-and-run checks in CI

---

If you want, I can:
- Create a small sample transaction/master dataset and a wrapper script to run a batch test, or
- Add a minimal CI job that compiles the COBOL sources using GnuCOBOL and runs a smoke test.

Tell me which you'd like next and I'll implement it.

## Sequence diagram (Mermaid)

```mermaid
sequenceDiagram
  participant User
  participant MainProgram as Main
  participant Operations
  participant DataProgram as Data

  User->>Main: choose option (1: TOTAL, 2: CREDIT, 3: DEBIT, 4: EXIT)
  Main->>Operations: CALL 'Operations' USING <operation-string>

  %% Common read of balance
  Operations->>Data: CALL 'DataProgram' USING 'READ', BALANCE
  Data-->>Operations: BALANCE

  alt TOTAL
    Operations-->>User: DISPLAY balance
  else CREDIT
    Operations-->>User: DISPLAY "Enter credit amount"
    User-->>Operations: AMOUNT
    Operations->>Data: CALL 'DataProgram' USING 'READ', BALANCE
    Data-->>Operations: BALANCE
    Operations->>Operations: NEW_BALANCE = BALANCE + AMOUNT
    Operations->>Data: CALL 'DataProgram' USING 'WRITE', NEW_BALANCE
    Data-->>Operations: ACK
    Operations-->>User: DISPLAY "Amount credited. New balance: " NEW_BALANCE
  else DEBIT
    Operations-->>User: DISPLAY "Enter debit amount"
    User-->>Operations: AMOUNT
    Operations->>Data: CALL 'DataProgram' USING 'READ', BALANCE
    Data-->>Operations: BALANCE
    alt BALANCE >= AMOUNT
      Operations->>Operations: NEW_BALANCE = BALANCE - AMOUNT
      Operations->>Data: CALL 'DataProgram' USING 'WRITE', NEW_BALANCE
      Data-->>Operations: ACK
      Operations-->>User: DISPLAY "Amount debited. New balance: " NEW_BALANCE
    else Insufficient
      Operations-->>User: DISPLAY "Insufficient funds for this debit."
    end
  end

  Main-->>User: loop or exit
```
