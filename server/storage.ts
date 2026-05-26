import { db } from "./db";
import {
  products, activities, stores, users, sales, saleItems, customers, discounts,
  type Product, type InsertProduct, type Activity, type InsertActivity,
  type Store, type InsertStore, type User, type InsertUser,
  type Sale, type Customer, type InsertCustomer, type Discount, type InsertDiscount,
} from "@shared/schema";
import { eq, desc, sql, asc } from "drizzle-orm";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPgSimple(session);

export interface IStorage {
  sessionStore: session.Store;
  getStore(id: number): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: number, data: Partial<InsertStore>): Promise<Store>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getTeam(storeId: number): Promise<User[]>;
  deleteUser(id: number): Promise<void>;
  updateUserPassword(id: number, password: string): Promise<void>;
  updateUserPermissions(id: number, permissions: string[]): Promise<void>;
  getCustomers(storeId: number): Promise<Customer[]>;
  createCustomer(storeId: number, data: InsertCustomer): Promise<Customer>;
  deleteCustomer(id: number): Promise<void>;
  updateCustomerStats(id: number, amount: number): Promise<void>;
  getDiscounts(storeId: number): Promise<Discount[]>;
  getDiscountByCode(storeId: number, code: string): Promise<Discount | undefined>;
  createDiscount(storeId: number, data: InsertDiscount): Promise<Discount>;
  deleteDiscount(id: number): Promise<void>;
  getProducts(storeId: number): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(storeId: number, product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  getSales(storeId: number): Promise<any[]>;
  getSale(id: number): Promise<Sale | undefined>;
  getSaleItems(saleId: number): Promise<{ id: number; productName: string; quantity: number; price: number }[]>;
  createSale(storeId: number, userId: number, data: { customerName?: string; customerId?: number; discountCode?: string; items: { productId: number; quantity: number }[] }): Promise<Sale>;
  getTopSelling(storeId: number): Promise<{ productName: string; totalQty: number; totalRevenue: number }[]>;
  getActivities(storeId: number): Promise<Activity[]>;
  createActivity(storeId: number, activity: InsertActivity): Promise<Activity>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;
  constructor() {
    this.sessionStore = new PostgresSessionStore({ pool, createTableIfMissing: true });
  }

  async getStore(id: number) { const [s] = await db.select().from(stores).where(eq(stores.id, id)); return s; }
  async createStore(data: InsertStore) { const [s] = await db.insert(stores).values(data).returning(); return s; }
  async updateStore(id: number, data: Partial<InsertStore>) { const [s] = await db.update(stores).set(data).where(eq(stores.id, id)).returning(); return s; }

  async getUser(id: number) { const [u] = await db.select().from(users).where(eq(users.id, id)); return u; }
  async getUserByUsername(username: string) { const [u] = await db.select().from(users).where(eq(users.username, username)); return u; }
  async createUser(data: InsertUser) { const [u] = await db.insert(users).values(data).returning(); return u; }
  async getTeam(storeId: number) { return await db.select().from(users).where(eq(users.storeId, storeId)).orderBy(desc(users.createdAt)); }
  async deleteUser(id: number) { await db.delete(users).where(eq(users.id, id)); }
  async updateUserPassword(id: number, password: string) { await db.update(users).set({ password }).where(eq(users.id, id)); }
  async updateUserPermissions(id: number, permissions: string[]) { await db.update(users).set({ permissions }).where(eq(users.id, id)); }

  async getCustomers(storeId: number) { return await db.select().from(customers).where(eq(customers.storeId, storeId)).orderBy(desc(customers.createdAt)); }
  async createCustomer(storeId: number, data: InsertCustomer) { const [c] = await db.insert(customers).values({ ...data, storeId }).returning(); return c; }
  async deleteCustomer(id: number) { await db.delete(customers).where(eq(customers.id, id)); }
  async updateCustomerStats(id: number, amount: number) {
    await db.update(customers).set({ totalSpent: sql`${customers.totalSpent} + ${amount}`, visitCount: sql`${customers.visitCount} + 1` }).where(eq(customers.id, id));
  }

  async getDiscounts(storeId: number) { return await db.select().from(discounts).where(eq(discounts.storeId, storeId)).orderBy(desc(discounts.createdAt)); }
  async getDiscountByCode(storeId: number, code: string) {
    const [d] = await db.select().from(discounts).where(eq(discounts.storeId, storeId)).where(eq(discounts.code, code.toUpperCase()));
    return d;
  }
  async createDiscount(storeId: number, data: InsertDiscount) {
    const [d] = await db.insert(discounts).values({ ...data, storeId, code: data.code.toUpperCase() }).returning();
    return d;
  }
  async deleteDiscount(id: number) { await db.delete(discounts).where(eq(discounts.id, id)); }

  async getProducts(storeId: number) { return await db.select().from(products).where(eq(products.storeId, storeId)).orderBy(desc(products.id)); }
  async getProduct(id: number) { const [p] = await db.select().from(products).where(eq(products.id, id)); return p; }
  async createProduct(storeId: number, data: InsertProduct) {
    const [p] = await db.insert(products).values({ ...data, storeId }).returning();
    return p;
  }
  async updateProduct(id: number, data: Partial<InsertProduct>) {
    const [p] = await db.update(products).set({ ...data, lastUpdated: new Date() }).where(eq(products.id, id)).returning();
    return p;
  }
  async deleteProduct(id: number) {
    const p = await this.getProduct(id);
    if (p) {
      await db.delete(products).where(eq(products.id, id));
      if (p.storeId) await this.createActivity(p.storeId, { productId: id, action: "Deleted", details: `Deleted product: ${p.name}` });
    }
  }

  async getSales(storeId: number) {
    return await db.select({
      id: sales.id, customerName: sales.customerName, customerId: sales.customerId,
      totalAmount: sales.totalAmount, taxAmount: sales.taxAmount, discountAmount: sales.discountAmount,
      discountCode: sales.discountCode, status: sales.status, createdAt: sales.createdAt,
      userId: sales.userId, storeId: sales.storeId,
      itemCount: sql<number>`count(${saleItems.id})`.as("item_count"),
    })
      .from(sales).leftJoin(saleItems, eq(saleItems.saleId, sales.id))
      .where(eq(sales.storeId, storeId)).groupBy(sales.id).orderBy(desc(sales.createdAt));
  }

  async getSale(id: number) { const [s] = await db.select().from(sales).where(eq(sales.id, id)); return s; }
  async getSaleItems(saleId: number) {
    const items = await db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
    return items.map(i => ({ id: i.id, productName: i.productName, quantity: i.quantity, price: i.priceAtSale }));
  }

  async createSale(storeId: number, userId: number, data: { customerName?: string; customerId?: number; discountCode?: string; items: { productId: number; quantity: number }[] }) {
    let subtotal = 0;
    const enriched: { product: Product; quantity: number }[] = [];
    for (const item of data.items) {
      const p = await this.getProduct(item.productId);
      if (!p) throw new Error(`Product ${item.productId} not found`);
      subtotal += p.price * item.quantity;
      enriched.push({ product: p, quantity: item.quantity });
    }

    // Apply discount
    let discountAmount = 0;
    if (data.discountCode) {
      const discount = await this.getDiscountByCode(storeId, data.discountCode);
      if (discount?.active) {
        discountAmount = discount.type === "percentage" ? Math.round(subtotal * discount.value / 100) : Math.min(discount.value, subtotal);
      }
    }

    const taxBase = subtotal - discountAmount;
    const taxAmount = Math.round(taxBase * 0.1);
    const totalAmount = taxBase + taxAmount;

    const [sale] = await db.insert(sales).values({
      storeId, userId,
      customerId: data.customerId || null,
      customerName: data.customerName || "Walk-in Customer",
      discountCode: data.discountCode || "",
      discountAmount,
      totalAmount,
      taxAmount,
      status: "completed",
    }).returning();

    for (const { product, quantity } of enriched) {
      await db.insert(saleItems).values({ saleId: sale.id, productId: product.id, productName: product.name, quantity, priceAtSale: product.price });
      await this.updateProduct(product.id, { stockLevel: Math.max(0, product.stockLevel - quantity) });
    }

    if (data.customerId) await this.updateCustomerStats(data.customerId, totalAmount);

    await this.createActivity(storeId, { action: "Sale", details: `Sale #${sale.id} — ${data.customerName || "Walk-in"} — $${(totalAmount / 100).toFixed(2)}` });
    return sale;
  }

  async getTopSelling(storeId: number) {
    const rows = await db.select({
      productName: saleItems.productName,
      totalQty: sql<number>`sum(${saleItems.quantity})`.as("total_qty"),
      totalRevenue: sql<number>`sum(${saleItems.quantity} * ${saleItems.priceAtSale})`.as("total_revenue"),
    })
      .from(saleItems).innerJoin(sales, eq(saleItems.saleId, sales.id))
      .where(eq(sales.storeId, storeId))
      .groupBy(saleItems.productName)
      .orderBy(desc(sql`sum(${saleItems.quantity})`))
      .limit(10);
    return rows.map(r => ({ productName: r.productName, totalQty: Number(r.totalQty), totalRevenue: Number(r.totalRevenue) }));
  }

  async getActivities(storeId: number) { return await db.select().from(activities).where(eq(activities.storeId, storeId)).orderBy(desc(activities.createdAt)).limit(20); }
  async createActivity(storeId: number, data: InsertActivity) { const [a] = await db.insert(activities).values({ ...data, storeId }).returning(); return a; }
}

export const storage = new DatabaseStorage();
