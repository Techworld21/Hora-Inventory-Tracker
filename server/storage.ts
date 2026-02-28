import { db } from "./db";
import {
  products,
  activities,
  type Product,
  type InsertProduct,
  type Activity,
  type InsertActivity,
  type CreateProductRequest,
  type UpdateProductRequest
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: CreateProductRequest): Promise<Product>;
  updateProduct(id: number, product: UpdateProductRequest): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  
  getActivities(): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;
}

export class DatabaseStorage implements IStorage {
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.id));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(insertProduct: CreateProductRequest): Promise<Product> {
    const [product] = await db.insert(products).values(insertProduct).returning();
    
    // Create an activity for it
    await this.createActivity({
      productId: product.id,
      action: 'Added',
      details: `Added new product: ${product.name}`,
    });

    return product;
  }

  async updateProduct(id: number, updateData: UpdateProductRequest): Promise<Product> {
    const [product] = await db
      .update(products)
      .set({ ...updateData, lastUpdated: new Date() })
      .where(eq(products.id, id))
      .returning();

    // Create an activity for it
    if (product) {
      await this.createActivity({
        productId: product.id,
        action: 'Updated',
        details: `Updated product details: ${product.name}`,
      });
    }

    return product;
  }

  async deleteProduct(id: number): Promise<void> {
    const product = await this.getProduct(id);
    if (product) {
      await db.delete(products).where(eq(products.id, id));
      await this.createActivity({
        productId: id,
        action: 'Deleted',
        details: `Deleted product: ${product.name}`,
      });
    }
  }

  async getActivities(): Promise<Activity[]> {
    return await db.select().from(activities).orderBy(desc(activities.createdAt)).limit(10);
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [act] = await db.insert(activities).values(activity).returning();
    return act;
  }
}

export const storage = new DatabaseStorage();
