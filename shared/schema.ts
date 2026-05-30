import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").default(""),
  phone: text("phone").default(""),
  email: text("email").default(""),
  taxRate: integer("tax_rate").notNull().default(10),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("agent"),
  name: text("name").notNull(),
  permissions: text("permissions").array().notNull().default(["dashboard", "sales", "inventory", "customers"]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  name: text("name").notNull(),
  email: text("email").default(""),
  phone: text("phone").default(""),
  totalSpent: integer("total_spent").notNull().default(0),
  visitCount: integer("visit_count").notNull().default(0),
  loyaltyPoints: integer("loyalty_points").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  name: text("name").notNull(),
  email: text("email").default(""),
  phone: text("phone").default(""),
  address: text("address").default(""),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const discounts = pgTable("discounts", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  code: text("code").notNull(),
  type: text("type").notNull().default("percentage"),
  value: integer("value").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  barcode: text("barcode").default(""),
  imageUrl: text("image_url").default(""),
  category: text("category").notNull(),
  variant: text("variant").default(""),
  stockLevel: integer("stock_level").notNull().default(0),
  price: integer("price").notNull(),
  supplier: text("supplier").notNull(),
  status: text("status").notNull().default("In Stock"),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  userId: integer("user_id").references(() => users.id),
  customerId: integer("customer_id").references(() => customers.id),
  customerName: text("customer_name").default("Walk-in Customer"),
  discountCode: text("discount_code").default(""),
  discountAmount: integer("discount_amount").notNull().default(0),
  loyaltyPointsRedeemed: integer("loyalty_points_redeemed").notNull().default(0),
  loyaltyPointsEarned: integer("loyalty_points_earned").notNull().default(0),
  paymentMethod: text("payment_method").notNull().default("cash"),
  totalAmount: integer("total_amount").notNull(),
  taxAmount: integer("tax_amount").notNull().default(0),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").references(() => sales.id),
  productId: integer("product_id").references(() => products.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  priceAtSale: integer("price_at_sale").notNull(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  productId: integer("product_id"),
  action: text("action").notNull(),
  details: text("details").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  description: text("description").notNull(),
  amount: integer("amount").notNull(),
  category: text("category").notNull().default("General"),
  date: timestamp("date").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  supplierName: text("supplier_name").notNull(),
  status: text("status").notNull().default("pending"),
  notes: text("notes").default(""),
  totalAmount: integer("total_amount").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => purchaseOrders.id),
  productId: integer("product_id").references(() => products.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  costPrice: integer("cost_price").notNull(),
});

export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  userId: integer("user_id").references(() => users.id),
  userName: text("user_name").notNull(),
  status: text("status").notNull().default("open"),
  openingFloat: integer("opening_float").notNull().default(0),
  closingFloat: integer("closing_float").default(0),
  salesTotal: integer("sales_total").notNull().default(0),
  salesCount: integer("sales_count").notNull().default(0),
  notes: text("notes").default(""),
  openedAt: timestamp("opened_at").defaultNow().notNull(),
  closedAt: timestamp("closed_at"),
});

export const returns = pgTable("returns", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  saleId: integer("sale_id").references(() => sales.id),
  userId: integer("user_id").references(() => users.id),
  reason: text("reason").notNull().default(""),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const returnItems = pgTable("return_items", {
  id: serial("id").primaryKey(),
  returnId: integer("return_id").references(() => returns.id),
  productId: integer("product_id").references(() => products.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  priceAtReturn: integer("price_at_return").notNull(),
});

export const supportMessages = pgTable("support_messages", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  userId: integer("user_id").references(() => users.id),
  message: text("message").notNull(),
  isFromAdmin: boolean("is_from_admin").default(false).notNull(),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Insert schemas
export const insertProductSchema = createInsertSchema(products).omit({ id: true, lastUpdated: true, status: true, storeId: true });
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true, createdAt: true, storeId: true });
export const insertStoreSchema = createInsertSchema(stores).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, storeId: true, totalSpent: true, visitCount: true, loyaltyPoints: true, createdAt: true });
export const insertDiscountSchema = createInsertSchema(discounts).omit({ id: true, storeId: true, createdAt: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true, storeId: true, createdAt: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, storeId: true, createdAt: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, storeId: true, createdAt: true });
export const insertShiftSchema = createInsertSchema(shifts).omit({ id: true, storeId: true, closedAt: true, salesTotal: true, salesCount: true });
export const insertReturnSchema = createInsertSchema(returns).omit({ id: true, storeId: true, createdAt: true });

export type Store = typeof stores.$inferSelect;
export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Discount = typeof discounts.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type SaleItem = typeof saleItems.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type Shift = typeof shifts.$inferSelect;
export type Return = typeof returns.$inferSelect;
export type ReturnItem = typeof returnItems.$inferSelect;
export type SupportMessage = typeof supportMessages.$inferSelect;

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type InsertStore = z.infer<typeof insertStoreSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type InsertDiscount = z.infer<typeof insertDiscountSchema>;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type InsertShift = z.infer<typeof insertShiftSchema>;
export type InsertReturn = z.infer<typeof insertReturnSchema>;

export interface SaleWithItems {
  sale: Sale;
  items: { id: number; productName: string; quantity: number; price: number }[];
  store: Store;
}
