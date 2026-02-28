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

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.use(session({
    secret: process.env.SESSION_SECRET || "hora-secret",
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: { secure: false } // Set to true if using HTTPS
  }));

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Auth
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const store = await storage.createStore({ name: input.storeName });
      const user = await storage.createUser({
        storeId: store.id,
        username: input.username,
        password: input.password, // In a real app, hash this!
        name: input.name,
        role: 'admin'
      });
      req.session.userId = user.id;
      req.session.storeId = store.id;
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ message: "Registration failed" });
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    const input = api.auth.login.input.parse(req.body);
    const user = await storage.getUserByUsername(input.username);
    if (!user || user.password !== input.password) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    req.session.userId = user.id;
    req.session.storeId = user.storeId!;
    res.json(user);
  });

  app.get(api.auth.me.path, requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    res.json(user);
  });

  // Products
  app.get(api.products.list.path, requireAuth, async (req, res) => {
    const items = await storage.getProducts(req.session.storeId!);
    res.json(items);
  });

  app.post(api.products.create.path, requireAuth, async (req, res) => {
    const input = api.products.create.input.parse(req.body);
    const item = await storage.createProduct(req.session.storeId!, input);
    res.status(201).json(item);
  });

  app.put(api.products.update.path, requireAuth, async (req, res) => {
    const id = Number(req.params.id);
    const input = api.products.update.input.parse(req.body);
    const item = await storage.updateProduct(id, input);
    res.json(item);
  });

  app.delete(api.products.delete.path, requireAuth, async (req, res) => {
    await storage.deleteProduct(Number(req.params.id));
    res.status(204).send();
  });

  // Sales & Receipts
  app.post(api.sales.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.sales.create.input.parse(req.body);
      const sale = await storage.createSale(req.session.storeId!, req.session.userId!, input);
      res.status(201).json(sale);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get(api.sales.getReceipt.path, requireAuth, async (req, res) => {
    const sale = await storage.getSale(Number(req.params.id));
    if (!sale || sale.storeId !== req.session.storeId) {
      return res.status(404).json({ message: "Sale not found" });
    }
    const items = await storage.getSaleItems(sale.id);
    const store = await storage.getStore(sale.storeId);
    res.json({
      sale,
      items: items.map(i => ({
        id: i.id,
        productName: i.productName,
        quantity: i.quantity,
        price: i.priceAtSale
      })),
      store
    });
  });

  // Dashboard Stats
  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    const items = await storage.getProducts(req.session.storeId!);
    const totalItems = items.length;
    const lowStockCount = items.filter(i => i.stockLevel < 10).length;
    const totalValue = items.reduce((acc, item) => acc + (item.price * item.stockLevel), 0);
    res.json({ totalItems, lowStockCount, totalValue, pendingOrders: 0 });
  });

  app.get(api.dashboard.activities.path, requireAuth, async (req, res) => {
    const acts = await storage.getActivities(req.session.storeId!);
    res.json(acts);
  });

  return httpServer;
}
