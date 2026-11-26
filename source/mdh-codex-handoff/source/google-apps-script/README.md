# Legacy Apps Script source

`MDH_Booking_Database.gs` is copied unchanged from the source text attached earlier in this conversation. It is the original Google Apps Script booking database implementation used as the basis for this conversion.

It creates/uses `Customer Entry`, `Booking Register`, `Dashboard` and `Settings`, stores 24 fields in the register, generates `MDH-YYYY-0001` IDs, calculates total from room price + cab price, tracks a single advance and balance, and provides save/search/update/clear functions.

Do not deploy this Apps Script as part of the PHP application. Use it only to understand the legacy columns, validations, calculation behavior and migration source. See `docs/13_LEGACY_SHEET_MIGRATION.md` for target mapping and limitations.
