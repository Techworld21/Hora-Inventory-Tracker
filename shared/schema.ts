import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(),
  category: text("category").notNull(),
  stockLevel: integer("stock_level").notNull().default(0),
  price: integer("price").notNull(), // Stored in cents
  supplier: text("supplier").notNull(),
  status: text("status").notNull().default('In Stock'), // e.g., 'Low Stock', 'Out of Stock', 'In Stock'
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  action: text("action").notNull(), // 'added', 'updated', 'deleted'
  details: text("details").notNull(), // e.g. "Added 50 new items", "Price changed"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(products).omit({ id: true, lastUpdated: true, status: true });
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true, createdAt: true });

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

export type CreateProductRequest = InsertProduct;
export type UpdateProductRequest = Partial<InsertProduct>;

export type ProductResponse = Product;
export type ActivityResponse = Activity;
