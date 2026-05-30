---
name: Hora feature decisions
description: Key implementation rules for Hora's extended features — loyalty, tax, payments, returns, barcode scanner
---

## Loyalty Points
- Earn: 1 point per $1 of final total (after discounts + tax); stored on `customers.loyaltyPoints`
- Redeem: 100 points = $1 off (100 cents); applied before tax calculation
- Points invalidated during returns

## Tax Rate
- Stored as integer percentage in `stores.taxRate` (e.g. 10 = 10%)
- Applied after discounts: `taxBase = subtotal - discounts; tax = round(taxBase * rate / 100)`
- Default 10% used in receipt modal display

## Prices
- All prices stored as cents (integers) in the database
- UI converts: price / 100 for display, Math.round(input * 100) for storage

## Returns
- Creates a `returns` record, restores stock on related products, marks sale status = "refunded"
- Demo simplification: whole-sale return only (no partial line-item returns in UI yet)

## Camera Barcode Scanner
- Uses native BarcodeDetector API (Chrome/Android); gracefully shows unsupported message on other browsers
- Matches `products.barcode` field; opens a Dialog with live video stream

## Sidebar Navigation
- "Main" section: dashboard, inventory, sales, customers, reports — permission-filtered for agents
- "Operations" section: expenses, suppliers, purchase orders, shifts, audit log, team, settings — admin only

## Auth
- Demo credentials: admin/admin123, agent1/agent123
- Session stores userId + storeId via express-session + connect-pg-simple

**Why:** Established during a 12-feature batch build; these rules ensure consistency across future additions.
