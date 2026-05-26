import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";

declare module "express-session" {
  interface SessionData {
    userId: number;
    storeId: number;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) return res.status(401).json({ message: "Unauthorized" });
  next();
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  app.use(session({
    secret: process.env.SESSION_SECRET || "hora-secret-key",
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: { secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 },
  }));

  // === AUTH ===
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const { storeName, username, password, name } = api.auth.register.input.parse(req.body);
      const existing = await storage.getUserByUsername(username);
      if (existing) return res.status(400).json({ message: "Username already taken" });
      const store = await storage.createStore({ name: storeName, address: "", phone: "", email: "" });
      const user = await storage.createUser({ storeId: store.id, username, password, name, role: "admin" });
      // Seed demo products for this new store
      await seedStoreProducts(store.id);
      req.session.userId = user.id;
      req.session.storeId = store.id;
      res.status(201).json(user);
    } catch (e: any) {
      res.status(400).json({ message: e.message || "Registration failed" });
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const { username, password } = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) return res.status(401).json({ message: "Invalid credentials" });
      req.session.userId = user.id;
      req.session.storeId = user.storeId!;
      res.json(user);
    } catch (e) {
      res.status(400).json({ message: "Login failed" });
    }
  });

  app.get(api.auth.me.path, requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    if (!user) return res.status(401).json({ message: "Not found" });
    res.json(user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  // === STORE ===
  app.get(api.store.get.path, requireAuth, async (req, res) => {
    const store = await storage.getStore(req.session.storeId!);
    if (!store) return res.status(404).json({ message: "Store not found" });
    res.json(store);
  });

  app.put(api.store.update.path, requireAuth, async (req, res) => {
    const data = api.store.update.input.parse(req.body);
    const store = await storage.updateStore(req.session.storeId!, data);
    res.json(store);
  });

  // === PRODUCTS ===
  app.get(api.products.list.path, requireAuth, async (req, res) => {
    const items = await storage.getProducts(req.session.storeId!);
    res.json(items);
  });

  app.post(api.products.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.products.create.input.parse(req.body);
      const item = await storage.createProduct(req.session.storeId!, input);
      res.status(201).json(item);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: e.errors[0].message });
      res.status(400).json({ message: e.message });
    }
  });

  app.put(api.products.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.products.update.input.parse(req.body);
      const item = await storage.updateProduct(Number(req.params.id), input);
      res.json(item);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: e.errors[0].message });
      res.status(400).json({ message: e.message });
    }
  });

  app.delete(api.products.delete.path, requireAuth, async (req, res) => {
    await storage.deleteProduct(Number(req.params.id));
    res.status(204).send();
  });

  app.patch(api.products.restock.path, requireAuth, async (req, res) => {
    try {
      const { quantity } = api.products.restock.input.parse(req.body);
      const product = await storage.getProduct(Number(req.params.id));
      if (!product) return res.status(404).json({ message: "Product not found" });
      const updated = await storage.updateProduct(product.id, { stockLevel: product.stockLevel + quantity });
      await storage.createActivity(req.session.storeId!, {
        productId: product.id, action: "Restocked", details: `Restocked ${product.name} +${quantity} units`,
      });
      res.json(updated);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // === SALES ===
  app.get(api.sales.list.path, requireAuth, async (req, res) => {
    const result = await storage.getSales(req.session.storeId!);
    res.json(result);
  });

  app.post(api.sales.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.sales.create.input.parse(req.body);
      const sale = await storage.createSale(req.session.storeId!, req.session.userId!, input);
      res.status(201).json(sale);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.get(api.sales.getReceipt.path, requireAuth, async (req, res) => {
    const sale = await storage.getSale(Number(req.params.id));
    if (!sale || sale.storeId !== req.session.storeId) return res.status(404).json({ message: "Sale not found" });
    const items = await storage.getSaleItems(sale.id);
    const store = await storage.getStore(sale.storeId!);
    res.json({ sale, items, store });
  });

  app.post(api.sales.emailReceipt.path, requireAuth, async (req, res) => {
    try {
      const { email } = api.sales.emailReceipt.input.parse(req.body);
      const sale = await storage.getSale(Number(req.params.id));
      if (!sale || sale.storeId !== req.session.storeId) return res.status(404).json({ message: "Sale not found" });

      if (!process.env.RESEND_API_KEY) {
        // Gracefully degrade — let the frontend know the feature needs setup
        return res.json({ ok: false, message: "Email requires RESEND_API_KEY to be configured." });
      }

      const items = await storage.getSaleItems(sale.id);
      const store = await storage.getStore(sale.storeId!);
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);

      const itemRows = items.map(i => `<tr><td>${i.productName}</td><td>${i.quantity}</td><td>$${(i.price / 100).toFixed(2)}</td><td>$${((i.price * i.quantity) / 100).toFixed(2)}</td></tr>`).join("");
      await resend.emails.send({
        from: "Hora <receipts@hora.app>",
        to: email,
        subject: `Receipt #${sale.id} — ${store?.name || "Hora"}`,
        html: `<h2>Receipt #${sale.id}</h2><p>Customer: ${sale.customerName}</p><table border="1"><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>${itemRows}</table><p><strong>Tax: $${(sale.taxAmount / 100).toFixed(2)}</strong></p><p><strong>Total: $${(sale.totalAmount / 100).toFixed(2)}</strong></p>`,
      });
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // === TEAM ===
  app.get(api.team.list.path, requireAuth, async (req, res) => {
    const members = await storage.getTeam(req.session.storeId!);
    res.json(members.map(m => ({ ...m, password: undefined })));
  });

  app.post(api.team.create.path, requireAuth, async (req, res) => {
    try {
      const { name, username, password, role } = api.team.create.input.parse(req.body);
      const existing = await storage.getUserByUsername(username);
      if (existing) return res.status(400).json({ message: "Username already taken" });
      const user = await storage.createUser({ storeId: req.session.storeId!, username, password, name, role });
      res.status(201).json({ ...user, password: undefined });
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: e.errors[0].message });
      res.status(400).json({ message: e.message });
    }
  });

  app.delete(api.team.delete.path, requireAuth, async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.session.userId) return res.status(400).json({ message: "Cannot remove yourself" });
    await storage.deleteUser(id);
    res.status(204).send();
  });

  // === DASHBOARD ===
  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    const items = await storage.getProducts(req.session.storeId!);
    const salesList = await storage.getSales(req.session.storeId!);
    const totalItems = items.length;
    const lowStockCount = items.filter(i => i.stockLevel < 10).length;
    const totalValue = items.reduce((acc, p) => acc + p.price * p.stockLevel, 0);
    const totalRevenue = salesList.reduce((acc: number, s: any) => acc + s.totalAmount, 0);
    res.json({ totalItems, lowStockCount, totalValue, totalRevenue, salesCount: salesList.length });
  });

  app.get(api.dashboard.activities.path, requireAuth, async (req, res) => {
    const acts = await storage.getActivities(req.session.storeId!);
    res.json(acts);
  });

  // === SEED at startup ===
  await seedDemoStore();

  return httpServer;
}

async function seedStoreProducts(storeId: number) {
  const existing = await storage.getProducts(storeId);
  if (existing.length > 0) return;
  const items = [
    { name: "Ergonomic Office Chair", sku: "FURN-001", category: "Furniture", stockLevel: 45, price: 19900, supplier: "OfficePro Inc." },
    { name: "Wireless Mechanical Keyboard", sku: "ELEC-002", category: "Electronics", stockLevel: 5, price: 12900, supplier: "TechGizmo" },
    { name: "Noise Cancelling Headphones", sku: "ELEC-003", category: "Electronics", stockLevel: 0, price: 24900, supplier: "AudioTech" },
    { name: "Standing Desk - Motorized", sku: "FURN-004", category: "Furniture", stockLevel: 12, price: 39900, supplier: "OfficePro Inc." },
    { name: "1080p Web Camera", sku: "ELEC-005", category: "Electronics", stockLevel: 100, price: 5900, supplier: "TechGizmo" },
  ];
  for (const item of items) await storage.createProduct(storeId, item);
}

async function seedDemoStore() {
  const existing = await storage.getUserByUsername("admin");
  if (existing) return;
  const store = await storage.createStore({ name: "Demo Store", address: "123 Main St", phone: "+1 555-0100", email: "demo@hora.app" });
  await storage.createUser({ storeId: store.id, username: "admin", password: "admin123", name: "Admin User", role: "admin" });
  await storage.createUser({ storeId: store.id, username: "agent1", password: "agent123", name: "Jane Agent", role: "agent" });
  await seedStoreProducts(store.id);
}
