import { db } from "./db";
import {
  products,
  activities,
  stores,
  users,
  sales,
  saleItems,
  type Product,
  type InsertProduct,
  type Activity,
  type InsertActivity,
  type Store,
  type InsertStore,
  type User,
  type InsertUser,
  type Sale,
  type SaleItem
} from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPgSimple(session);

export interface IStorage {
  sessionStore: session.Store;
  
  getStore(id: number): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getProducts(storeId: number): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(storeId: number, product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  
  createSale(storeId: number, userId: number, data: { customerName?: string; items: { productId: number; quantity: number }[] }): Promise<Sale>;
  getSale(id: number): Promise<Sale | undefined>;
  getSaleItems(saleId: number): Promise<(SaleItem & { productName: string })[]>;
  
  getActivities(storeId: number): Promise<Activity[]>;
  createActivity(storeId: number, activity: InsertActivity): Promise<Activity>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getStore(id: number): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.id, id));
    return store;
  }

  async createStore(insertStore: InsertStore): Promise<Store> {
    const [store] = await db.insert(stores).values(insertStore).returning();
    return store;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getProducts(storeId: number): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.storeId, storeId)).orderBy(desc(products.id));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(storeId: number, insertProduct: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values({ ...insertProduct, storeId }).returning();
    await this.createActivity(storeId, {
      productId: product.id,
      action: 'Added',
      details: `Added new product: ${product.name}`,
      storeId
    });
    return product;
  }

  async updateProduct(id: number, updateData: Partial<InsertProduct>): Promise<Product> {
    const [product] = await db
      .update(products)
      .set({ ...updateData, lastUpdated: new Date() })
      .where(eq(products.id, id))
      .returning();
    if (product && product.storeId) {
      await this.createActivity(product.storeId, {
        productId: product.id,
        action: 'Updated',
        details: `Updated product: ${product.name}`,
        storeId: product.storeId
      });
    }
    return product;
  }

  async deleteProduct(id: number): Promise<void> {
    const product = await this.getProduct(id);
    if (product && product.storeId) {
      await db.delete(products).where(eq(products.id, id));
      await this.createActivity(product.storeId, {
        productId: id,
        action: 'Deleted',
        details: `Deleted product: ${product.name}`,
        storeId: product.storeId
      });
    }
  }

  async createSale(storeId: number, userId: number, data: { customerName?: string; items: { productId: number; quantity: number }[] }): Promise<Sale> {
    let totalAmount = 0;
    const saleProducts = await Promise.all(data.items.map(async (item) => {
      const p = await this.getProduct(item.productId);
      if (!p) throw new Error(`Product ${item.productId} not found`);
      totalAmount += p.price * item.quantity;
      return { product: p, quantity: item.quantity };
    }));

    const taxAmount = Math.round(totalAmount * 0.1); // 10% tax example

    const [sale] = await db.insert(sales).values({
      storeId,
      userId,
      customerName: data.customerName || "Walk-in Customer",
      totalAmount: totalAmount + taxAmount,
      taxAmount,
      status: 'completed'
    }).returning();

    await Promise.all(saleProducts.map(async (item) => {
      await db.insert(saleItems).values({
        saleId: sale.id,
        productId: item.product.id,
        quantity: item.quantity,
        priceAtSale: item.product.price
      });
      // Update stock
      await this.updateProduct(item.product.id, {
        stockLevel: Math.max(0, item.product.stockLevel - item.quantity)
      });
    }));

    return sale;
  }

  async getSale(id: number): Promise<Sale | undefined> {
    const [sale] = await db.select().from(sales).where(eq(sales.id, id));
    return sale;
  }

  async getSaleItems(saleId: number): Promise<(SaleItem & { productName: string })[]> {
    const items = await db.select({
      id: saleItems.id,
      saleId: saleItems.saleId,
      productId: saleItems.productId,
      quantity: saleItems.quantity,
      priceAtSale: saleItems.priceAtSale,
      productName: products.name
    })
    .from(saleItems)
    .leftJoin(products, eq(saleItems.productId, products.id))
    .where(eq(saleItems.saleId, saleId));
    
    return items.map(i => ({ ...i, productName: i.productName || "Unknown Product" }));
  }

  async getActivities(storeId: number): Promise<Activity[]> {
    return await db.select().from(activities).where(eq(activities.storeId, storeId)).orderBy(desc(activities.createdAt)).limit(10);
  }

  async createActivity(storeId: number, activity: InsertActivity): Promise<Activity> {
    const [act] = await db.insert(activities).values({ ...activity, storeId }).returning();
    return act;
  }
}

export const storage = new DatabaseStorage();
