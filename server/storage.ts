import { db } from "./db";
import {
  products, activities, stores, users, sales, saleItems,
  type Product, type InsertProduct, type Activity, type InsertActivity,
  type Store, type InsertStore, type User, type InsertUser,
  type Sale, type SaleItem,
} from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPgSimple(session);

export interface IStorage {
  sessionStore: session.Store;
  // Store
  getStore(id: number): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: number, data: Partial<InsertStore>): Promise<Store>;
  // Users / Team
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getTeam(storeId: number): Promise<User[]>;
  deleteUser(id: number): Promise<void>;
  // Products
  getProducts(storeId: number): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(storeId: number, product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  // Sales
  getSales(storeId: number): Promise<any[]>;
  getSale(id: number): Promise<Sale | undefined>;
  getSaleItems(saleId: number): Promise<{ id: number; productName: string; quantity: number; price: number }[]>;
  createSale(storeId: number, userId: number, data: { customerName?: string; items: { productId: number; quantity: number }[] }): Promise<Sale>;
  // Activities
  getActivities(storeId: number): Promise<Activity[]>;
  createActivity(storeId: number, activity: InsertActivity): Promise<Activity>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;
  constructor() {
    this.sessionStore = new PostgresSessionStore({ pool, createTableIfMissing: true });
  }

  async getStore(id: number): Promise<Store | undefined> {
    const [s] = await db.select().from(stores).where(eq(stores.id, id));
    return s;
  }
  async createStore(data: InsertStore): Promise<Store> {
    const [s] = await db.insert(stores).values(data).returning();
    return s;
  }
  async updateStore(id: number, data: Partial<InsertStore>): Promise<Store> {
    const [s] = await db.update(stores).set(data).where(eq(stores.id, id)).returning();
    return s;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.id, id));
    return u;
  }
  async getUserByUsername(username: string): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.username, username));
    return u;
  }
  async createUser(data: InsertUser): Promise<User> {
    const [u] = await db.insert(users).values(data).returning();
    return u;
  }
  async getTeam(storeId: number): Promise<User[]> {
    return await db.select().from(users).where(eq(users.storeId, storeId)).orderBy(desc(users.createdAt));
  }
  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getProducts(storeId: number): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.storeId, storeId)).orderBy(desc(products.id));
  }
  async getProduct(id: number): Promise<Product | undefined> {
    const [p] = await db.select().from(products).where(eq(products.id, id));
    return p;
  }
  async createProduct(storeId: number, data: InsertProduct): Promise<Product> {
    const [p] = await db.insert(products).values({ ...data, storeId }).returning();
    await this.createActivity(storeId, { productId: p.id, action: "Added", details: `Added product: ${p.name}` });
    return p;
  }
  async updateProduct(id: number, data: Partial<InsertProduct>): Promise<Product> {
    const [p] = await db.update(products).set({ ...data, lastUpdated: new Date() }).where(eq(products.id, id)).returning();
    if (p?.storeId) await this.createActivity(p.storeId, { productId: p.id, action: "Updated", details: `Updated product: ${p.name}` });
    return p;
  }
  async deleteProduct(id: number): Promise<void> {
    const p = await this.getProduct(id);
    if (p) {
      await db.delete(products).where(eq(products.id, id));
      if (p.storeId) await this.createActivity(p.storeId, { productId: id, action: "Deleted", details: `Deleted product: ${p.name}` });
    }
  }

  async getSales(storeId: number): Promise<any[]> {
    const result = await db
      .select({
        id: sales.id,
        customerName: sales.customerName,
        totalAmount: sales.totalAmount,
        taxAmount: sales.taxAmount,
        status: sales.status,
        createdAt: sales.createdAt,
        userId: sales.userId,
        storeId: sales.storeId,
        itemCount: sql<number>`count(${saleItems.id})`.as("item_count"),
      })
      .from(sales)
      .leftJoin(saleItems, eq(saleItems.saleId, sales.id))
      .where(eq(sales.storeId, storeId))
      .groupBy(sales.id)
      .orderBy(desc(sales.createdAt));
    return result;
  }

  async getSale(id: number): Promise<Sale | undefined> {
    const [s] = await db.select().from(sales).where(eq(sales.id, id));
    return s;
  }

  async getSaleItems(saleId: number): Promise<{ id: number; productName: string; quantity: number; price: number }[]> {
    const items = await db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
    return items.map(i => ({ id: i.id, productName: i.productName, quantity: i.quantity, price: i.priceAtSale }));
  }

  async createSale(storeId: number, userId: number, data: { customerName?: string; items: { productId: number; quantity: number }[] }): Promise<Sale> {
    let subtotal = 0;
    const enriched: { product: Product; quantity: number }[] = [];
    for (const item of data.items) {
      const p = await this.getProduct(item.productId);
      if (!p) throw new Error(`Product ${item.productId} not found`);
      subtotal += p.price * item.quantity;
      enriched.push({ product: p, quantity: item.quantity });
    }
    const taxAmount = Math.round(subtotal * 0.1);
    const [sale] = await db.insert(sales).values({
      storeId, userId,
      customerName: data.customerName || "Walk-in Customer",
      totalAmount: subtotal + taxAmount,
      taxAmount,
      status: "completed",
    }).returning();

    for (const { product, quantity } of enriched) {
      await db.insert(saleItems).values({
        saleId: sale.id, productId: product.id, productName: product.name,
        quantity, priceAtSale: product.price,
      });
      await this.updateProduct(product.id, { stockLevel: Math.max(0, product.stockLevel - quantity) });
    }
    await this.createActivity(storeId, { action: "Sale", details: `Sale #${sale.id} — ${data.customerName || "Walk-in"} — $${((subtotal + taxAmount) / 100).toFixed(2)}` });
    return sale;
  }

  async getActivities(storeId: number): Promise<Activity[]> {
    return await db.select().from(activities).where(eq(activities.storeId, storeId)).orderBy(desc(activities.createdAt)).limit(20);
  }
  async createActivity(storeId: number, data: InsertActivity): Promise<Activity> {
    const [a] = await db.insert(activities).values({ ...data, storeId }).returning();
    return a;
  }
}

export const storage = new DatabaseStorage();
