/************************************************************
 MUNNAR DREAMS HOLIDAYS - BOOKING DATABASE (CLEAN VERSION)
 Sheets: Customer Entry, Booking Register, Dashboard, Settings
 Form values: B3:B26 | Register fields: A:X (24 columns)
************************************************************/

const MDH = {
  FORM: 'Customer Entry',
  REGISTER: 'Booking Register',
  DASHBOARD: 'Dashboard',
  SETTINGS: 'Settings',
  FORM_RANGE: 'B3:B26',
  COUNT: 24
};

const MDH_HEADERS = [
  'Booking ID','Customer Name','Mobile Number','Email Address',
  'Adults / Pax','No. of Kids','Kids Age','Package / Duration',
  'Room Category','Hotel Name','Room Price','Cab Category',
  'Cab Price','Pickup Date','Pickup Time','Pickup Place',
  'Drop Date','Drop Time','Drop Place','Total Cost',
  'Advance Amount','Balance Amount','Booking Status','Special Needs'
];

// Zero-based positions inside B3:B26 and A:X.
const F = {
  ID:0, NAME:1, MOBILE:2, EMAIL:3, ADULTS:4, KIDS:5, AGE:6,
  PACKAGE:7, ROOM:8, HOTEL:9, ROOM_PRICE:10, CAB:11, CAB_PRICE:12,
  PICKUP_DATE:13, PICKUP_TIME:14, PICKUP_PLACE:15, DROP_DATE:16,
  DROP_TIME:17, DROP_PLACE:18, TOTAL:19, ADVANCE:20, BALANCE:21,
  STATUS:22, NOTES:23
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('MDH DATABASE')
    .addItem('Customer Entry','openCustomerForm')
    .addItem('Save Booking','saveCustomer')
    .addItem('Search Booking','searchCustomer')
    .addItem('Update Booking','updateCustomer')
    .addItem('Clear Form','clearForm')
    .addSeparator()
    .addItem('Setup / Repair Database','setupDatabase')
    .addToUi();
}

function sheet_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  const form = sheet_(ss, MDH.FORM);
  const reg = sheet_(ss, MDH.REGISTER);
  const dash = sheet_(ss, MDH.DASHBOARD);
  const settings = sheet_(ss, MDH.SETTINGS);

  // Back up the register only if its existing header row is not the new A:X structure.
  const lr = reg.getLastRow();
  const lc = reg.getLastColumn();
  let match = false;
  if (lr > 0 && lc >= MDH.COUNT) {
    const old = reg.getRange(1,1,1,MDH.COUNT).getDisplayValues()[0]
      .map(x => String(x).trim());
    match = MDH_HEADERS.every((h,i) => old[i] === h);
  }
  if (lr > 0 && !match) {
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    reg.copyTo(ss).setName(('Booking Backup ' + stamp).substring(0,99));
    reg.clear();
  }
  reg.getRange(1,1,1,MDH.COUNT).setValues([MDH_HEADERS]);
  reg.getRange(1,1,1,MDH.COUNT).setBackground('#174D37')
    .setFontColor('#FFFFFF').setFontWeight('bold').setWrap(true);
  reg.setFrozenRows(1);
  reg.setRowHeight(1,58);
  reg.getRange('N:N').setNumberFormat('dd-mmm-yyyy');
  reg.getRange('Q:Q').setNumberFormat('dd-mmm-yyyy');
  reg.getRange('O:O').setNumberFormat('hh:mm AM/PM');
  reg.getRange('R:R').setNumberFormat('hh:mm AM/PM');
  reg.getRange('K:K').setNumberFormat('"₹"#,##0.00');
  reg.getRange('M:M').setNumberFormat('"₹"#,##0.00');
  reg.getRange('T:V').setNumberFormat('"₹"#,##0.00');
  reg.autoResizeColumns(1,MDH.COUNT);

  // Rebuild the entry form. This does not clear the Booking Register.
  form.clear();
  form.getRange('A1:B1').merge().setValue('MUNNAR DREAMS HOLIDAYS');
  form.getRange('A1:B1').setBackground('#174D37').setFontColor('#FFFFFF')
    .setFontWeight('bold').setFontSize(17).setHorizontalAlignment('center');
  form.getRange('A2:B2').merge().setValue('CUSTOMER BOOKING ENTRY FORM');
  form.getRange('A2:B2').setBackground('#DDEBE2').setFontWeight('bold')
    .setHorizontalAlignment('center');

  const rows = [
    ['Booking ID',''],['Customer Name',''],['Mobile Number',''],['Email Address',''],
    ['Adults / Pax',2],['No. of Kids',0],['Kids Age',''],['Package / Duration',''],
    ['Room Category',''],['Hotel Name',''],['Room Price',0],['Cab Category',''],
    ['Cab Price',0],['Pickup Date',''],['Pickup Time',''],['Pickup Place',''],
    ['Drop Date',''],['Drop Time',''],['Drop Place',''],['Total Cost',0],
    ['Advance Amount',0],['Balance Amount',0],['Booking Status','Pending'],['Special Needs','']
  ];
  form.getRange(3,1,rows.length,2).setValues(rows);
  form.getRange('A3:A26').setBackground('#E2EFE7').setFontWeight('bold');
  form.getRange('B3:B26').setBackground('#FFF8DC');
  form.setColumnWidth(1,220);
  form.setColumnWidth(2,300);
  form.setFrozenRows(2);
  form.getRange('A1:B26').setVerticalAlignment('middle').setWrap(true);
  form.setRowHeights(3,24,29);
  form.setRowHeight(26,55);

  // Dropdown source lists.
  settings.clear();
  settings.getRange('A1:E1').setValues([[
    'Package / Duration','Room Category','Cab Category','Booking Status','Kids Age'
  ]]);
  settings.getRange('A2:A7').setValues([
    ['3 Nights / 4 Days'],['4 Nights / 5 Days'],['5 Nights / 6 Days'],
    ['6 Nights / 7 Days'],['7 Nights / 8 Days'],['Custom Package']
  ]);
  settings.getRange('B2:B7').setValues([
    ['Budget'],['Standard'],['Deluxe'],['Premium'],['Luxury'],['5 Star']
  ]);
  settings.getRange('C2:C6').setValues([
    ['Sedan'],['Ertiga'],['Innova'],['Innova Crysta'],['Tempo Traveller']
  ]);
  settings.getRange('D2:D6').setValues([
    ['Pending'],['Confirmed'],['Advance Paid'],['Completed'],['Cancelled']
  ]);
  settings.getRange('E2:E13').setValues(
    Array.from({length:12},(_,i)=>[String(i+1)])
  );
  settings.getRange('A1:E1').setBackground('#174D37')
    .setFontColor('#FFFFFF').setFontWeight('bold');
  settings.autoResizeColumns(1,5);

  dropdown_(form,'B9',settings.getRange('E2:E13'));
  dropdown_(form,'B10',settings.getRange('A2:A7'));
  dropdown_(form,'B11',settings.getRange('B2:B7'));
  dropdown_(form,'B14',settings.getRange('C2:C6'));
  dropdown_(form,'B25',settings.getRange('D2:D6'));

  const dateRule = SpreadsheetApp.newDataValidation().requireDate()
    .setAllowInvalid(false).setHelpText('Select a valid date.').build();
  form.getRange('B16').setDataValidation(dateRule).setNumberFormat('dd-mmm-yyyy');
  form.getRange('B19').setDataValidation(dateRule).setNumberFormat('dd-mmm-yyyy');
  form.getRange('B17').setNumberFormat('hh:mm AM/PM');
  form.getRange('B20').setNumberFormat('hh:mm AM/PM');
  form.getRange('B13').setNumberFormat('"₹"#,##0.00');
  form.getRange('B15').setNumberFormat('"₹"#,##0.00');
  form.getRange('B22:B24').setNumberFormat('"₹"#,##0.00');
  form.getRange('B22').setFormula('=SUM(B13,B15)');
  form.getRange('B24').setFormula('=B22-B23');

  // Dashboard metrics reference the correct register columns.
  dash.clear();
  dash.getRange('A1:B1').merge().setValue('MUNNAR DREAMS HOLIDAYS - DASHBOARD');
  dash.getRange('A1:B1').setBackground('#174D37').setFontColor('#FFFFFF')
    .setFontWeight('bold').setFontSize(15);
  dash.getRange('A3:A7').setValues([
    ['Total Bookings'],['Total Booking Value'],['Total Advance Received'],
    ['Outstanding Balance'],['Confirmed Bookings']
  ]);
  dash.getRange('B3').setFormula("=COUNTA('Booking Register'!A2:A)");
  dash.getRange('B4').setFormula("=SUM('Booking Register'!T2:T)");
  dash.getRange('B5').setFormula("=SUM('Booking Register'!U2:U)");
  dash.getRange('B6').setFormula("=SUM('Booking Register'!V2:V)");
  dash.getRange('B7').setFormula("=COUNTIF('Booking Register'!W2:W,\"Confirmed\")");
  dash.getRange('A3:A7').setFontWeight('bold');
  dash.getRange('B4:B6').setNumberFormat('"₹"#,##0.00');
  dash.setColumnWidth(1,240);
  dash.setColumnWidth(2,190);

  form.activate();
  SpreadsheetApp.flush();
  ui.alert('MDH DATABASE SETUP COMPLETED',
    'Customer Entry, Booking Register, Settings and Dashboard are ready. ' +
    'If the old register structure differed, a backup copy was created first.',
    ui.ButtonSet.OK);
}

function dropdown_(form, cell, source) {
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(source,true).setAllowInvalid(false).build();
  form.getRange(cell).setDataValidation(rule);
}

function calculate_(v) {
  const total = (Number(v[F.ROOM_PRICE])||0) + (Number(v[F.CAB_PRICE])||0);
  const advance = Number(v[F.ADVANCE])||0;
  v[F.TOTAL] = total;
  v[F.BALANCE] = total - advance;
  return v;
}

function updateFormTotals_(form) {
  const v = form.getRange(MDH.FORM_RANGE).getValues().flat();
  calculate_(v);
  form.getRange('B22').setValue(v[F.TOTAL]);
  form.getRange('B24').setValue(v[F.BALANCE]);
  form.getRange('B22:B24').setNumberFormat('"₹"#,##0.00');
}

// The ONLY onEdit function: automatic ID + price calculations.
function onEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== MDH.FORM || e.range.getColumn() !== 2 ||
      e.range.getNumRows() !== 1 || e.range.getNumColumns() !== 1) return;

  const a1 = e.range.getA1Notation();
  if (a1 === 'B4' && String(e.range.getValue()).trim()) {
    const idCell = sh.getRange('B3');
    if (!String(idCell.getValue()).trim()) idCell.setValue(generateID_());
  }
  if (['B13','B15','B23'].includes(a1)) updateFormTotals_(sh);
}

function generateID_() {
  const lock = LockService.getDocumentLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const reg = ss.getSheetByName(MDH.REGISTER);
    const year = Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyy');
    let max = 0;
    if (reg && reg.getLastRow() > 1) {
      const ids = reg.getRange(2,1,reg.getLastRow()-1,1).getDisplayValues().flat();
      const re = new RegExp('^MDH-' + year + '-(\\d+)$');
      ids.forEach(id => {
        const m = String(id).trim().match(re);
        if (m) max = Math.max(max,Number(m[1]));
      });
    }
    const props = PropertiesService.getDocumentProperties();
    const key = 'MDH_COUNTER_' + year;
    const next = Math.max(max,Number(props.getProperty(key)||0))+1;
    props.setProperty(key,String(next));
    return 'MDH-' + year + '-' + String(next).padStart(4,'0');
  } finally {
    lock.releaseLock();
  }
}

function openCustomerForm() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MDH.FORM);
  if (!sh) return SpreadsheetApp.getUi().alert('Run Setup / Repair Database first.');
  sh.activate();
}

function saveCustomer() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const form = ss.getSheetByName(MDH.FORM);
  const reg = ss.getSheetByName(MDH.REGISTER);
  const ui = SpreadsheetApp.getUi();
  if (!form || !reg) return ui.alert('Run Setup / Repair Database first.');

  let v = form.getRange(MDH.FORM_RANGE).getValues().flat();
  const existingID = String(v[F.ID]).trim();
  if (existingID && reg.getLastRow() > 1) {
    const savedIDs = reg.getRange(2,1,reg.getLastRow()-1,1).getDisplayValues().flat();
    if (savedIDs.some(x => String(x).trim() === existingID)) {
      return ui.alert('This Booking ID is already saved. Use Update Booking to modify that booking.');
    }
  }
  if (!String(v[F.NAME]).trim() || !String(v[F.MOBILE]).trim()) {
    return ui.alert('Please enter Customer Name and Mobile Number.');
  }

  if (!existingID) v[F.ID] = generateID_();
  calculate_(v);
  const total = Number(form.getRange('B22').getValue()) || 0;
  const advance = Number(form.getRange('B23').getValue()) || 0;
  if (advance < 0 || advance > total) return ui.alert('Advance must be between zero and Total Cost.');

  // A:X = the 24 values in MDH_HEADERS order.
  reg.appendRow(v);
  form.getRange(MDH.FORM_RANGE).setValues(v.map(x=>[x]));
  form.getRange('B22:B24').setNumberFormat('"₹"#,##0.00');
  ui.alert('BOOKING SAVED SUCCESSFULLY\\nBooking ID: '+v[F.ID]+'\\nTotal: ₹'+total.toFixed(2)+'\\nBalance: ₹'+Number(v[F.BALANCE]).toFixed(2));
}

function searchCustomer() {
  const ui = SpreadsheetApp.getUi();
  const ask = ui.prompt('SEARCH BOOKING','Enter Booking ID, Customer Name or Mobile Number:',ui.ButtonSet.OK_CANCEL);
  if (ask.getSelectedButton() !== ui.Button.OK) return;
  const q = ask.getResponseText().trim().toLowerCase();
  if (!q) return ui.alert('Enter a search value.');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const reg = ss.getSheetByName(MDH.REGISTER);
  const form = ss.getSheetByName(MDH.FORM);
  if (!reg || reg.getLastRow()<2) return ui.alert('No bookings found.');

  const data = reg.getRange(2,1,reg.getLastRow()-1,MDH.COUNT).getValues();
  for (let i=0;i<data.length;i++) {
    const row = data[i];
    if ([row[F.ID],row[F.NAME],row[F.MOBILE]].some(x=>String(x).toLowerCase().includes(q))) {
      form.getRange(MDH.FORM_RANGE).setValues(row.map(x=>[x]));
      form.getRange('B13').setNumberFormat('"₹"#,##0.00');
      form.getRange('B15').setNumberFormat('"₹"#,##0.00');
      form.getRange('B22:B24').setNumberFormat('"₹"#,##0.00');
      form.activate();
      return ui.alert('BOOKING FOUND\\nCustomer: '+row[F.NAME]+'\\nBooking ID: '+row[F.ID]);
    }
  }
  ui.alert('Customer not found.');
}

function updateCustomer() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const form = ss.getSheetByName(MDH.FORM);
  const reg = ss.getSheetByName(MDH.REGISTER);
  const ui = SpreadsheetApp.getUi();
  if (!form || !reg) return ui.alert('Run Setup / Repair Database first.');

  const v = form.getRange(MDH.FORM_RANGE).getValues().flat();
  const id = String(v[F.ID]).trim();
  if (!id) return ui.alert('Search for a saved booking first.');
  if (!String(v[F.NAME]).trim() || !String(v[F.MOBILE]).trim()) return ui.alert('Customer Name and Mobile Number are required.');

  calculate_(v);
  const total = Number(v[F.TOTAL])||0;
  const advance = Number(v[F.ADVANCE])||0;
  if (advance < 0 || advance > total) return ui.alert('Advance must be between zero and Total Cost.');

  if (reg.getLastRow()<2) return ui.alert('No saved bookings found.');
  const ids = reg.getRange(2,1,reg.getLastRow()-1,1).getDisplayValues().flat();
  const index = ids.findIndex(x=>String(x).trim()===id);
  if (index<0) return ui.alert('Booking ID not found. Search again.');
  reg.getRange(index+2,1,1,MDH.COUNT).setValues([v]);
  form.getRange(MDH.FORM_RANGE).setValues(v.map(x=>[x]));
  form.getRange('B22:B24').setNumberFormat('"₹"#,##0.00');
  ui.alert('BOOKING UPDATED SUCCESSFULLY: '+id);
}

function clearForm() {
  const form = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MDH.FORM);
  if (!form) return SpreadsheetApp.getUi().alert('Run Setup / Repair Database first.');
  // Clear values only, retaining dropdowns, date validation and formatting.
  form.getRange(MDH.FORM_RANGE).clearContent();
  form.getRange('B7').setValue(2);
  form.getRange('B8').setValue(0);
  form.getRange('B13').setValue(0);
  form.getRange('B15').setValue(0);
  form.getRange('B22').setFormula('=SUM(B13,B15)');
  form.getRange('B23').setValue(0);
  form.getRange('B24').setFormula('=B22-B23');
  form.getRange('B25').setValue('Pending');
  form.getRange('B22:B24').setNumberFormat('"₹"#,##0.00');
  form.activate();
  SpreadsheetApp.getUi().alert('Form cleared. Ready for the next booking.');
}








function restoreBookingDropdowns() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const form = ss.getSheetByName('Customer Entry');
  const settings = ss.getSheetByName('Settings');

  if (!form || !settings) {
    SpreadsheetApp.getUi().alert(
      'Customer Entry or Settings sheet not found!'
    );
    return;
  }

  const dropdowns = [
    ['B9', 'E2:E13'],
    ['B10', 'A2:A7'],
    ['B11', 'B2:B7'],
    ['B14', 'C2:C6'],
    ['B25', 'D2:D6']
  ];

  dropdowns.forEach(function(item) {
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInRange(settings.getRange(item[1]), true)
      .setAllowInvalid(false)
      .build();

    form.getRange(item[0]).setDataValidation(rule);
  });

  SpreadsheetApp.getUi().alert(
    'All 5 booking dropdowns restored successfully!'
  );
}
