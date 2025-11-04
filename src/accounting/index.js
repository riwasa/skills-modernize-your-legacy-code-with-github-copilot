// Simple Node.js port of the COBOL school accounting sample
// Preserves app structure: Main (menu), Operations (business logic), DataProgram (in-memory storage)

const prompt = require('prompt-sync')({ sigint: true });

// DataProgram: simple in-memory persistence of a single account balance
const DataProgram = (() => {
  // STORAGE-BALANCE initialized to 1000.00 to match COBOL source
  let storageBalance = 1000.00;

  function read() {
    return storageBalance;
  }

  function write(newBalance) {
    storageBalance = Number(Number(newBalance).toFixed(2));
    return storageBalance;
  }

  // Test helper: set balance explicitly
  function set(balance) {
    storageBalance = Number(Number(balance).toFixed(2));
    return storageBalance;
  }

  function execute(operation, balance) {
    if (operation === 'READ') return read();
    if (operation === 'WRITE') return write(balance);
    throw new Error(`Unknown data operation: ${operation}`);
  }

  return { execute, read, write, set };
})();

// Operations: business logic (TOTAL, CREDIT, DEBIT)
const Operations = (() => {
  // Non-interactive helpers used by tests and interactive perform
  function total() {
    return DataProgram.read();
  }

  function creditAmount(amount) {
    const num = Number(amount);
    if (Number.isNaN(num)) return { success: false, error: 'Invalid amount', balance: DataProgram.read() };
    const newBalance = DataProgram.read() + num;
    DataProgram.write(newBalance);
    return { success: true, balance: DataProgram.read() };
  }

  function debitAmount(amount) {
    const num = Number(amount);
    if (Number.isNaN(num)) return { success: false, error: 'Invalid amount', balance: DataProgram.read() };
    const current = DataProgram.read();
    if (current >= num) {
      const newBalance = current - num;
      DataProgram.write(newBalance);
      return { success: true, balance: DataProgram.read() };
    }
    return { success: false, error: 'Insufficient funds', balance: current };
  }

  function perform(operationType) {
    operationType = operationType.padEnd(6, ' ');
    if (operationType === 'TOTAL ') {
      const finalBalance = total();
      console.log(`Current balance: ${finalBalance.toFixed(2)}`);
      return;
    }
    if (operationType === 'CREDIT') {
      const amountStr = prompt('Enter credit amount: ').trim();
      const res = creditAmount(amountStr);
      if (!res.success) console.log('Invalid amount entered. Operation aborted.');
      else console.log(`Amount credited. New balance: ${res.balance.toFixed(2)}`);
      return;
    }
    if (operationType === 'DEBIT ') {
      const amountStr = prompt('Enter debit amount: ').trim();
      const res = debitAmount(amountStr);
      if (!res.success) console.log(res.error === 'Insufficient funds' ? 'Insufficient funds for this debit.' : 'Invalid amount entered. Operation aborted.');
      else console.log(`Amount debited. New balance: ${res.balance.toFixed(2)}`);
      return;
    }
    console.log('Unknown operation: ', operationType);
  }

  return { perform, total, creditAmount, debitAmount };
})();

// Main: menu and orchestration
function main() {
  let continueFlag = true;
  while (continueFlag) {
    console.log('--------------------------------');
    console.log('Account Management System');
    console.log('1. View Balance');
    console.log('2. Credit Account');
    console.log('3. Debit Account');
    console.log('4. Exit');
    console.log('--------------------------------');

    const choiceStr = prompt('Enter your choice (1-4): ').trim();
    const choice = Number(choiceStr);

    switch (choice) {
      case 1:
        Operations.perform('TOTAL ');
        break;
      case 2:
        Operations.perform('CREDIT');
        break;
      case 3:
        Operations.perform('DEBIT ');
        break;
      case 4:
        continueFlag = false;
        break;
      default:
        console.log('Invalid choice, please select 1-4.');
    }
  }
  console.log('Exiting the program. Goodbye!');
}

if (require.main === module) {
  main();
}

module.exports = { DataProgram, Operations, main };
