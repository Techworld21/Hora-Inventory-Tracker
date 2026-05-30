import { db } from "./db";
import {
  products, activities, stores, users, sales, saleItems, customers, discounts,
  suppliers, expenses, purchaseOrders, purchaseOrderItems, shifts, returns, returnItems,
  supportMessages,
  type Product, type InsertProduct, type Activity, type InsertActivity,
  type Store, type InsertStore, type User, type InsertUser,
  type Sale, type Customer, type InsertCustomer, type Discount, type InsertDiscount,
  type Supplier, type InsertSupplier, type Expense, type InsertExpense,
  type PurchaseOrder, type Shift, type Return, type SupportMessage,
} from "@shared/schema";
import { eq, desc, sql, and } from "drizzle-orm";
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
  updateCustomerStats(id: number, amount: number, pointsEarned?: number): Promise<void>;
  redeemLoyaltyPoints(id: number, points: number): Promise<void>;
  getSuppliers(storeId: number): Promise<Supplier[]>;
  getSupplier(id: number): Promise<Supplier | undefined>;
  createSupplier(storeId: number, data: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: number, data: Partial<InsertSupplier>): Promise<Supplier>;
  deleteSupplier(id: number): Promise<void>;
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
  createSale(storeId: number, userId: number, data: {
    customerName?: string; customerId?: number; discountCode?: string;
    paymentMethod?: string; loyaltyPointsToRedeem?: number;
    items: { productId: number; quantity: number }[];
  }): Promise<Sale>;
  updateSaleStatus(id: number, status: string): Promise<void>;
  getReturns(storeId: number): Promise<any[]>;
  createReturn(storeId: number, userId: number, data: { saleId: number; reason: string; items: { productId: number; productName: string; quantity: number; priceAtReturn: number }[] }): Promise<Return>;
  getExpenses(storeId: number): Promise<Expense[]>;
  createExpense(storeId: number, data: InsertExpense): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;
  getPurchaseOrders(storeId: number): Promise<any[]>;
  getPurchaseOrder(id: number): Promise<PurchaseOrder | undefined>;
  createPurchaseOrder(storeId: number, data: { supplierId: number; supplierName: string; notes?: string; items: { productId: number; productName: string; quantity: number; costPrice: number }[] }): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: number, status: string): Promise<PurchaseOrder>;
  receivePurchaseOrder(id: number): Promise<void>;
  getOpenShift(storeId: number): Promise<Shift | undefined>;
  getShifts(storeId: number): Promise<Shift[]>;
  openShift(storeId: number, userId: number, userName: string, openingFloat: number): Promise<Shift>;
  closeShift(id: number, closingFloat: number, notes: string): Promise<Shift>;
  updateShiftSales(storeId: number, amount: number): Promise<void>;
  getTopSelling(storeId: number): Promise<{ productName: string; totalQty: number; totalRevenue: number }[]>;
  getActivities(storeId: number, limit?: number): Promise<Activity[]>;
  createActivity(storeId: number, activity: InsertActivity): Promise<Activity>;
  // Support
  getSupportMessages(storeId: number): Promise<SupportMessage[]>;
  createSupportMessage(storeId: number, userId: number | null, message: string, isFromAdmin: boolean): Promise<SupportMessage>;
  markSupportRead(storeId: number): Promise<void>;
  getAllSupportThreads(): Promise<any[]>;
  // Super admin
  getAllStoresWithStats(): Promise<any[]>;
  getPlatformStats(): Promise<{ totalStores: number; totalRevenue: number; totalSales: number; totalUsers: number }>;
  getSuperAdminUser(): Promise<User | undefined>;
  createSuperAdminUser(username: string, password: string, name: string): Promise<User>;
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
  async updateCustomerStats(id: number, amount: number, pointsEarned = 0) {
    await db.update(customers).set({
      totalSpent: sql`${customers.totalSpent} + ${amount}`,
      visitCount: sql`${customers.visitCount} + 1`,
      loyaltyPoints: sql`${customers.loyaltyPoints} + ${pointsEarned}`,
    }).where(eq(customers.id, id));
  }
  async redeemLoyaltyPoints(id: number, points: number) {
    await db.update(customers).set({ loyaltyPoints: sql`GREATEST(0, ${customers.loyaltyPoints} - ${points})` }).where(eq(customers.id, id));
  }

  async getSuppliers(storeId: number) { return await db.select().from(suppliers).where(eq(suppliers.storeId, storeId)).orderBy(desc(suppliers.createdAt)); }
  async getSupplier(id: number) { const [s] = await db.select().from(suppliers).where(eq(suppliers.id, id)); return s; }
  async createSupplier(storeId: number, data: InsertSupplier) { const [s] = await db.insert(suppliers).values({ ...data, storeId }).returning(); return s; }
  async updateSupplier(id: number, data: Partial<InsertSupplier>) { const [s] = await db.update(suppliers).set(data).where(eq(suppliers.id, id)).returning(); return s; }
  async deleteSupplier(id: number) { await db.delete(suppliers).where(eq(suppliers.id, id)); }

  async getDiscounts(storeId: number) { return await db.select().from(discounts).where(eq(discounts.storeId, storeId)).orderBy(desc(discounts.createdAt)); }
  async getDiscountByCode(storeId: number, code: string) {
    const [d] = await db.select().from(discounts).where(and(eq(discounts.storeId, storeId), eq(discounts.code, code.toUpperCase())));
    return d;
  }
  async createDiscount(storeId: number, data: InsertDiscount) {
    const [d] = await db.insert(discounts).values({ ...data, storeId, code: data.code.toUpperCase() }).returning();
    return d;
  }
  async deleteDiscount(id: number) { await db.delete(discounts).where(eq(discounts.id, id)); }

  async getProducts(storeId: number) { return await db.select().from(products).where(eq(products.storeId, storeId)).orderBy(desc(products.id)); }
  async getProduct(id: number) { const [p] = await db.select().from(products).where(eq(products.id, id)); return p; }
  async createProduct(storeId: number, data: InsertProduct) { const [p] = await db.insert(products).values({ ...data, storeId }).returning(); return p; }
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
      discountCode: sales.discountCode, paymentMethod: sales.paymentMethod,
      loyaltyPointsEarned: sales.loyaltyPointsEarned, loyaltyPointsRedeemed: sales.loyaltyPointsRedeemed,
      status: sales.status, createdAt: sales.createdAt, userId: sales.userId, storeId: sales.storeId,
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
  async updateSaleStatus(id: number, status: string) { await db.update(sales).set({ status }).where(eq(sales.id, id)); }

  async createSale(storeId: number, userId: number, data: {
    customerName?: string; customerId?: number; discountCode?: string;
    paymentMethod?: string; loyaltyPointsToRedeem?: number;
    items: { productId: number; quantity: number }[];
  }) {
    let subtotal = 0;
    const enriched: { product: Product; quantity: number }[] = [];
    for (const item of data.items) {
      const p = await this.getProduct(item.productId);
      if (!p) throw new Error(`Product ${item.productId} not found`);
      subtotal += p.price * item.quantity;
      enriched.push({ product: p, quantity: item.quantity });
    }
    let discountAmount = 0;
    if (data.discountCode) {
      const discount = await this.getDiscountByCode(storeId, data.discountCode);
      if (discount?.active) discountAmount = discount.type === "percentage" ? Math.round(subtotal * discount.value / 100) : Math.min(discount.value, subtotal);
    }
    const loyaltyPointsToRedeem = data.loyaltyPointsToRedeem || 0;
    const loyaltyDiscount = Math.min(loyaltyPointsToRedeem, Math.max(0, subtotal - discountAmount));
    const totalDiscount = discountAmount + loyaltyDiscount;
    const store = await this.getStore(storeId);
    const taxRate = (store?.taxRate ?? 10) / 100;
    const taxBase = subtotal - totalDiscount;
    const taxAmount = Math.round(taxBase * taxRate);
    const totalAmount = taxBase + taxAmount;
    const loyaltyPointsEarned = data.customerId ? Math.floor(totalAmount / 100) : 0;
    const [sale] = await db.insert(sales).values({
      storeId, userId, customerId: data.customerId || null,
      customerName: data.customerName || "Walk-in Customer",
      discountCode: data.discountCode || "", discountAmount: totalDiscount,
      loyaltyPointsRedeemed: loyaltyPointsToRedeem, loyaltyPointsEarned,
      paymentMethod: data.paymentMethod || "cash", totalAmount, taxAmount, status: "completed",
    }).returning();
    for (const { product, quantity } of enriched) {
      await db.insert(saleItems).values({ saleId: sale.id, productId: product.id, productName: product.name, quantity, priceAtSale: product.price });
      await this.updateProduct(product.id, { stockLevel: Math.max(0, product.stockLevel - quantity) });
    }
    if (data.customerId) {
      await this.updateCustomerStats(data.customerId, totalAmount, loyaltyPointsEarned);
      if (loyaltyPointsToRedeem > 0) await this.redeemLoyaltyPoints(data.customerId, loyaltyPointsToRedeem);
    }
    await this.updateShiftSales(storeId, totalAmount);
    await this.createActivity(storeId, { action: "Sale", details: `Sale #${sale.id} — ${data.customerName || "Walk-in"} — $${(totalAmount / 100).toFixed(2)} (${data.paymentMethod || "cash"})` });
    return sale;
  }

  async getReturns(storeId: number) {
    return await db.select().from(returns).where(eq(returns.storeId, storeId)).orderBy(desc(returns.createdAt));
  }
  async createReturn(storeId: number, userId: number, data: { saleId: number; reason: string; items: { productId: number; productName: string; quantity: number; priceAtReturn: number }[] }) {
    const amount = data.items.reduce((a, i) => a + i.priceAtReturn * i.quantity, 0);
    const [ret] = await db.insert(returns).values({ storeId, saleId: data.saleId, userId, reason: data.reason, amount }).returning();
    for (const item of data.items) {
      await db.insert(returnItems).values({ returnId: ret.id, productId: item.productId, productName: item.productName, quantity: item.quantity, priceAtReturn: item.priceAtReturn });
      const product = await this.getProduct(item.productId);
      if (product) await this.updateProduct(item.productId, { stockLevel: product.stockLevel + item.quantity });
    }
    await this.updateSaleStatus(data.saleId, "refunded");
    await this.createActivity(storeId, { action: "Return", details: `Return for Sale #${data.saleId} — $${(amount / 100).toFixed(2)} refunded` });
    return ret;
  }

  async getExpenses(storeId: number) { return await db.select().from(expenses).where(eq(expenses.storeId, storeId)).orderBy(desc(expenses.date)); }
  async createExpense(storeId: number, data: InsertExpense) { const [e] = await db.insert(expenses).values({ ...data, storeId }).returning(); return e; }
  async deleteExpense(id: number) { await db.delete(expenses).where(eq(expenses.id, id)); }

  async getPurchaseOrders(storeId: number) {
    const orders = await db.select().from(purchaseOrders).where(eq(purchaseOrders.storeId, storeId)).orderBy(desc(purchaseOrders.createdAt));
    return Promise.all(orders.map(async o => {
      const items = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.orderId, o.id));
      return { ...o, items };
    }));
  }
  async getPurchaseOrder(id: number) { const [o] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id)); return o; }
  async createPurchaseOrder(storeId: number, data: { supplierId: number; supplierName: string; notes?: string; items: { productId: number; productName: string; quantity: number; costPrice: number }[] }) {
    const totalAmount = data.items.reduce((a, i) => a + i.costPrice * i.quantity, 0);
    const [order] = await db.insert(purchaseOrders).values({ storeId, supplierId: data.supplierId, supplierName: data.supplierName, notes: data.notes || "", totalAmount, status: "pending" }).returning();
    for (const item of data.items) {
      await db.insert(purchaseOrderItems).values({ orderId: order.id, productId: item.productId, productName: item.productName, quantity: item.quantity, costPrice: item.costPrice });
    }
    await this.createActivity(storeId, { action: "Purchase Order", details: `PO #${order.id} created for ${data.supplierName}` });
    return order;
  }
  async updatePurchaseOrderStatus(id: number, status: string) {
    const [o] = await db.update(purchaseOrders).set({ status }).where(eq(purchaseOrders.id, id)).returning();
    return o;
  }
  async receivePurchaseOrder(id: number) {
    const order = await this.getPurchaseOrder(id);
    if (!order) throw new Error("Order not found");
    await this.updatePurchaseOrderStatus(id, "received");
    const items = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.orderId, id));
    for (const item of items) {
      if (item.productId) {
        const product = await this.getProduct(item.productId);
        if (product) await this.updateProduct(item.productId, { stockLevel: product.stockLevel + item.quantity });
      }
    }
    if (order.storeId) await this.createActivity(order.storeId, { action: "Received", details: `PO #${order.id} received — stock updated` });
  }

  async getOpenShift(storeId: number) { const [s] = await db.select().from(shifts).where(and(eq(shifts.storeId, storeId), eq(shifts.status, "open"))); return s; }
  async getShifts(storeId: number) { return await db.select().from(shifts).where(eq(shifts.storeId, storeId)).orderBy(desc(shifts.openedAt)); }
  async openShift(storeId: number, userId: number, userName: string, openingFloat: number) {
    const [s] = await db.insert(shifts).values({ storeId, userId, userName, openingFloat, status: "open" }).returning();
    return s;
  }
  async closeShift(id: number, closingFloat: number, notes: string) {
    const [s] = await db.update(shifts).set({ status: "closed", closingFloat, notes, closedAt: new Date() }).where(eq(shifts.id, id)).returning();
    return s;
  }
  async updateShiftSales(storeId: number, amount: number) {
    const openShift = await this.getOpenShift(storeId);
    if (openShift) {
      await db.update(shifts).set({
        salesTotal: sql`${shifts.salesTotal} + ${amount}`,
        salesCount: sql`${shifts.salesCount} + 1`,
      }).where(eq(shifts.id, openShift.id));
    }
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

  async getActivities(storeId: number, limit = 50) {
    return await db.select().from(activities).where(eq(activities.storeId, storeId)).orderBy(desc(activities.createdAt)).limit(limit);
  }
  async createActivity(storeId: number, data: InsertActivity) { const [a] = await db.insert(activities).values({ ...data, storeId }).returning(); return a; }

  // SUPPORT MESSAGES
  async getSupportMessages(storeId: number) {
    return await db.select().from(supportMessages).where(eq(supportMessages.storeId, storeId)).orderBy(supportMessages.createdAt);
  }
  async createSupportMessage(storeId: number, userId: number | null, message: string, isFromAdmin: boolean) {
    const [m] = await db.insert(supportMessages).values({ storeId, userId, message, isFromAdmin }).returning();
    return m;
  }
  async markSupportRead(storeId: number) {
    await db.update(supportMessages).set({ read: true })
      .where(and(eq(supportMessages.storeId, storeId), eq(supportMessages.isFromAdmin, true)));
  }
  async markAdminSupportRead(storeId: number) {
    await db.update(supportMessages).set({ read: true })
      .where(and(eq(supportMessages.storeId, storeId), eq(supportMessages.isFromAdmin, false)));
  }
  async getAllSupportThreads() {
    const storeIds = await db.selectDistinct({ storeId: supportMessages.storeId }).from(supportMessages);
    const threads = await Promise.all(storeIds.map(async ({ storeId }) => {
      if (!storeId) return null;
      const [store] = await db.select().from(stores).where(eq(stores.id, storeId));
      const [lastMsg] = await db.select().from(supportMessages).where(eq(supportMessages.storeId, storeId)).orderBy(desc(supportMessages.createdAt)).limit(1);
      const [unread] = await db.select({ count: sql<number>`count(*)` }).from(supportMessages)
        .where(and(eq(supportMessages.storeId, storeId), eq(supportMessages.isFromAdmin, false), eq(supportMessages.read, false)));
      return { store, storeId, lastMessage: lastMsg || null, unreadCount: Number(unread?.count || 0) };
    }));
    return threads.filter(Boolean);
  }

  // SUPER ADMIN
  async getAllStoresWithStats() {
    const allStores = await db.select().from(stores).orderBy(desc(stores.createdAt));
    return Promise.all(allStores.map(async (store) => {
      const [userRow] = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.storeId, store.id));
      const [salesRow] = await db.select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${sales.totalAmount}),0)` }).from(sales).where(eq(sales.storeId, store.id));
      const [prodRow] = await db.select({ count: sql<number>`count(*)` }).from(products).where(eq(products.storeId, store.id));
      return {
        ...store,
        userCount: Number(userRow?.count || 0),
        salesCount: Number(salesRow?.count || 0),
        revenue: Number(salesRow?.total || 0),
        productCount: Number(prodRow?.count || 0),
      };
    }));
  }
  async getPlatformStats() {
    const [storeRow] = await db.select({ count: sql<number>`count(*)` }).from(stores);
    const [userRow] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [salesRow] = await db.select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${sales.totalAmount}),0)` }).from(sales).where(eq(sales.status, "completed"));
    return {
      totalStores: Number(storeRow?.count || 0),
      totalUsers: Number(userRow?.count || 0),
      totalSales: Number(salesRow?.count || 0),
      totalRevenue: Number(salesRow?.total || 0),
    };
  }
  async getSuperAdminUser() {
    const [u] = await db.select().from(users).where(eq(users.role, "superadmin"));
    return u;
  }
  async createSuperAdminUser(username: string, password: string, name: string) {
    const [u] = await db.insert(users).values({ storeId: null, username, password, name, role: "superadmin", permissions: [] }).returning();
    return u;
  }
}

export const storage = new DatabaseStorage();
