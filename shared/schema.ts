import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").default(""),
  phone: text("phone").default(""),
  email: text("email").default(""),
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

// Insert schemas
export const insertProductSchema = createInsertSchema(products).omit({
  id: true, lastUpdated: true, status: true, storeId: true,
});
export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true, createdAt: true, storeId: true,
});
export const insertStoreSchema = createInsertSchema(stores).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, storeId: true, totalSpent: true, visitCount: true, createdAt: true });
export const insertDiscountSchema = createInsertSchema(discounts).omit({ id: true, storeId: true, createdAt: true });

export type Store = typeof stores.$inferSelect;
export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Discount = typeof discounts.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type SaleItem = typeof saleItems.$inferSelect;
export type Activity = typeof activities.$inferSelect;

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type InsertStore = z.infer<typeof insertStoreSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type InsertDiscount = z.infer<typeof insertDiscountSchema>;

export interface SaleWithItems {
  sale: Sale;
  items: { id: number; productName: string; quantity: number; price: number }[];
  store: Store;
}
