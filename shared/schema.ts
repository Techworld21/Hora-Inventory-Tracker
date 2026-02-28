import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default('agent'), // 'admin', 'agent'
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  category: text("category").notNull(),
  stockLevel: integer("stock_level").notNull().default(0),
  price: integer("price").notNull(), // Stored in cents
  supplier: text("supplier").notNull(),
  status: text("status").notNull().default('In Stock'),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  userId: integer("user_id").references(() => users.id),
  customerName: text("customer_name"),
  totalAmount: integer("total_amount").notNull(), // in cents
  taxAmount: integer("tax_amount").notNull().default(0),
  status: text("status").notNull().default('completed'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").references(() => sales.id),
  productId: integer("product_id").references(() => products.id),
  quantity: integer("quantity").notNull(),
  priceAtSale: integer("price_at_sale").notNull(), // in cents
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").references(() => stores.id),
  productId: integer("product_id"),
  action: text("action").notNull(),
  details: text("details").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertStoreSchema = createInsertSchema(stores).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, lastUpdated: true, status: true });
export const insertSaleSchema = createInsertSchema(sales).omit({ id: true, createdAt: true });
export const insertSaleItemSchema = createInsertSchema(saleItems).omit({ id: true });
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true, createdAt: true });

export type Store = typeof stores.$inferSelect;
export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type SaleItem = typeof saleItems.$inferSelect;
export type Activity = typeof activities.$inferSelect;

export type CreateSaleRequest = {
  customerName?: string;
  items: { productId: number; quantity: number }[];
};
