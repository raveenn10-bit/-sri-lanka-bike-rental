# Staff User Guide — Sri Lanka Bike Rentals ERP & POS

## 1. Staff Roles
- **Owner / Administrator**: Full access to Dashboard, Inventory, Bookings, Returns, Reports, Website Management, Staff, Settings, and Audit Logs.
- **Cashier**: Access to Touch POS (`/pos`), Customer registration, Payments, Invoices, and Thermal/A4 Receipts.
- **Rental Staff**: Access to Bookings, Active Rentals, Returns, Bike Inventory, and Maintenance logs.

## 2. Touch POS (`/pos`) Handover Workflow
1. Search an existing customer by phone number or enter new customer details (Name, Phone, NIC/Passport, Driving Licence).
2. Tap an available bike model (models with `0` availability are locked automatically).
3. Choose **Daily**, **Weekly**, or **Monthly** plan and enter Pickup/Return timestamps.
4. Review the auto-calculated Rental Charge and Refundable Security Deposit. Enter any approved discount and the payment amount/method.
5. Click **Confirm Bike Handover** — this atomically decreases public availability, records rental income separately from the refundable deposit liability, and opens the **58mm/80mm Thermal & A4 PDF Receipt** modal.

## 3. Rental Return Workflow (`/admin` → Returns)
1. Select the active or overdue rental.
2. Enter actual return mileage, fuel level, and condition notes.
3. Enter **only** staff-approved late-return or damage fees (the system never invents charges automatically).
4. Record deposit refund or approved deductions.
5. If the bike needs workshop service, check **Send bike to Maintenance** so it does not return to public stock.

## 4. Installing as a PWA (Windows / Android)
Open `/pos` in Chrome or Edge and click **Install App** in the address bar to run the POS as a standalone desktop/tablet app.
