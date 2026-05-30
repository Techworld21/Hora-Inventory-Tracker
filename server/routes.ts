import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";

declare module "express-session" {
  interface SessionData { userId: number; storeId: number; }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) return res.status(401).json({ message: "Unauthorized" });
  next();
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  app.use(session({
    secret: process.env.SESSION_SECRET || "hora-secret-key",
    resave: false, saveUninitialized: false,
    store: storage.sessionStore,
    cookie: { secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 },
  }));

  // AUTH
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const { storeName, username, password, name } = api.auth.register.input.parse(req.body);
      if (await storage.getUserByUsername(username)) return res.status(400).json({ message: "Username already taken" });
      const store = await storage.createStore({ name: storeName, address: "", phone: "", email: "", taxRate: 10 });
      const user = await storage.createUser({ storeId: store.id, username, password, name, role: "admin" });
      await seedStoreProducts(store.id);
      req.session.userId = user.id; req.session.storeId = store.id;
      res.status(201).json(user);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const { username, password } = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) return res.status(401).json({ message: "Invalid credentials" });
      req.session.userId = user.id;
      req.session.storeId = user.storeId || 0;
      res.json(user);
    } catch { res.status(400).json({ message: "Login failed" }); }
  });

  app.get(api.auth.me.path, requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    if (!user) return res.status(401).json({ message: "Not found" });
    res.json(user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { username, storeName, newPassword } = z.object({ username: z.string().min(1), storeName: z.string().min(1), newPassword: z.string().min(4) }).parse(req.body);
      const user = await storage.getUserByUsername(username);
      if (!user || !user.storeId) return res.status(404).json({ message: "User not found" });
      const store = await storage.getStore(user.storeId);
      if (!store || store.name.toLowerCase() !== storeName.toLowerCase()) return res.status(400).json({ message: "Store name does not match" });
      await storage.updateUserPassword(user.id, newPassword);
      res.json({ ok: true });
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // STORE
  app.get(api.store.get.path, requireAuth, async (req, res) => {
    const store = await storage.getStore(req.session.storeId!);
    if (!store) return res.status(404).json({ message: "Not found" });
    res.json(store);
  });
  app.put(api.store.update.path, requireAuth, async (req, res) => {
    const data = z.object({ name: z.string().optional(), address: z.string().optional(), phone: z.string().optional(), email: z.string().optional(), taxRate: z.number().min(0).max(100).optional() }).parse(req.body);
    res.json(await storage.updateStore(req.session.storeId!, data));
  });

  // PRODUCTS
  app.get(api.products.list.path, requireAuth, async (req, res) => {
    res.json(await storage.getProducts(req.session.storeId!));
  });
  app.post(api.products.bulkImport.path, requireAuth, async (req, res) => {
    try {
      const { products: items } = api.products.bulkImport.input.parse(req.body);
      let imported = 0, failed = 0;
      for (const item of items) { try { await storage.createProduct(req.session.storeId!, item); imported++; } catch { failed++; } }
      res.json({ imported, failed });
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.post(api.products.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.products.create.input.parse(req.body);
      const item = await storage.createProduct(req.session.storeId!, input);
      await storage.createActivity(req.session.storeId!, { productId: item.id, action: "Added", details: `Added product: ${item.name}` });
      res.status(201).json(item);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.put(api.products.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.products.update.input.parse(req.body);
      const item = await storage.updateProduct(Number(req.params.id), input);
      await storage.createActivity(req.session.storeId!, { productId: item.id, action: "Updated", details: `Updated product: ${item.name}` });
      res.json(item);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.delete(api.products.delete.path, requireAuth, async (req, res) => {
    await storage.deleteProduct(Number(req.params.id)); res.status(204).send();
  });
  app.patch(api.products.restock.path, requireAuth, async (req, res) => {
    try {
      const { quantity } = api.products.restock.input.parse(req.body);
      const product = await storage.getProduct(Number(req.params.id));
      if (!product) return res.status(404).json({ message: "Not found" });
      const updated = await storage.updateProduct(product.id, { stockLevel: product.stockLevel + quantity });
      await storage.createActivity(req.session.storeId!, { productId: product.id, action: "Restocked", details: `Restocked ${product.name} +${quantity} units` });
      res.json(updated);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // CUSTOMERS
  app.get(api.customers.list.path, requireAuth, async (req, res) => { res.json(await storage.getCustomers(req.session.storeId!)); });
  app.post(api.customers.create.path, requireAuth, async (req, res) => {
    try { res.status(201).json(await storage.createCustomer(req.session.storeId!, api.customers.create.input.parse(req.body))); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.delete(api.customers.delete.path, requireAuth, async (req, res) => {
    await storage.deleteCustomer(Number(req.params.id)); res.status(204).send();
  });

  // SUPPLIERS
  const supplierInput = z.object({ name: z.string().min(1), email: z.string().optional(), phone: z.string().optional(), address: z.string().optional(), notes: z.string().optional() });
  app.get("/api/suppliers", requireAuth, async (req, res) => { res.json(await storage.getSuppliers(req.session.storeId!)); });
  app.post("/api/suppliers", requireAuth, async (req, res) => {
    try { res.status(201).json(await storage.createSupplier(req.session.storeId!, supplierInput.parse(req.body))); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.put("/api/suppliers/:id", requireAuth, async (req, res) => {
    try { res.json(await storage.updateSupplier(Number(req.params.id), supplierInput.parse(req.body))); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.delete("/api/suppliers/:id", requireAuth, async (req, res) => {
    await storage.deleteSupplier(Number(req.params.id)); res.status(204).send();
  });

  // DISCOUNTS
  app.get(api.discounts.validate.path, requireAuth, async (req, res) => {
    const code = String(req.query.code || "");
    const discount = await storage.getDiscountByCode(req.session.storeId!, code);
    res.json({ valid: !!(discount?.active), discount: discount || null });
  });
  app.get(api.discounts.list.path, requireAuth, async (req, res) => { res.json(await storage.getDiscounts(req.session.storeId!)); });
  app.post(api.discounts.create.path, requireAuth, async (req, res) => {
    try { res.status(201).json(await storage.createDiscount(req.session.storeId!, { ...api.discounts.create.input.parse(req.body), active: true })); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.delete(api.discounts.delete.path, requireAuth, async (req, res) => {
    await storage.deleteDiscount(Number(req.params.id)); res.status(204).send();
  });

  // SALES
  app.get(api.sales.list.path, requireAuth, async (req, res) => { res.json(await storage.getSales(req.session.storeId!)); });
  app.post(api.sales.create.path, requireAuth, async (req, res) => {
    try {
      const input = z.object({
        customerName: z.string().optional(), customerId: z.number().optional(),
        discountCode: z.string().optional(), paymentMethod: z.string().optional(),
        loyaltyPointsToRedeem: z.number().min(0).optional(),
        items: z.array(z.object({ productId: z.number(), quantity: z.number().min(1) })).min(1),
      }).parse(req.body);
      res.status(201).json(await storage.createSale(req.session.storeId!, req.session.userId!, input));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.get(api.sales.getReceipt.path, requireAuth, async (req, res) => {
    const sale = await storage.getSale(Number(req.params.id));
    if (!sale || sale.storeId !== req.session.storeId) return res.status(404).json({ message: "Not found" });
    const items = await storage.getSaleItems(sale.id);
    const store = await storage.getStore(sale.storeId!);
    res.json({ sale, items, store });
  });
  app.post(api.sales.emailReceipt.path, requireAuth, async (req, res) => {
    try {
      const { email } = api.sales.emailReceipt.input.parse(req.body);
      const sale = await storage.getSale(Number(req.params.id));
      if (!sale || sale.storeId !== req.session.storeId) return res.status(404).json({ message: "Not found" });
      if (!process.env.RESEND_API_KEY) return res.json({ ok: false, message: "Email requires RESEND_API_KEY in environment secrets." });
      const items = await storage.getSaleItems(sale.id);
      const store = await storage.getStore(sale.storeId!);
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);
      const rows = items.map(i => `<tr><td>${i.productName}</td><td>${i.quantity}</td><td>$${((i.price * i.quantity) / 100).toFixed(2)}</td></tr>`).join("");
      await resend.emails.send({
        from: "Hora <receipts@hora.app>", to: email,
        subject: `Receipt #${sale.id} — ${store?.name}`,
        html: `<h2>Receipt #${sale.id}</h2><p>Customer: ${sale.customerName}</p><table border="1">${rows}</table><p>Discount: $${(sale.discountAmount / 100).toFixed(2)}</p><p><strong>Total: $${(sale.totalAmount / 100).toFixed(2)}</strong></p>`,
      });
      res.json({ ok: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.post("/api/sales/:id/return", requireAuth, async (req, res) => {
    try {
      const data = z.object({
        reason: z.string().min(1),
        items: z.array(z.object({ productId: z.number(), productName: z.string(), quantity: z.number().min(1), priceAtReturn: z.number() })).min(1),
      }).parse(req.body);
      res.status(201).json(await storage.createReturn(req.session.storeId!, req.session.userId!, { saleId: Number(req.params.id), ...data }));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.get("/api/returns", requireAuth, async (req, res) => { res.json(await storage.getReturns(req.session.storeId!)); });

  // EXPENSES
  app.get("/api/expenses", requireAuth, async (req, res) => { res.json(await storage.getExpenses(req.session.storeId!)); });
  app.post("/api/expenses", requireAuth, async (req, res) => {
    try {
      const data = z.object({ description: z.string().min(1), amount: z.number().min(0.01), category: z.string().min(1), date: z.string().optional() }).parse(req.body);
      res.status(201).json(await storage.createExpense(req.session.storeId!, { description: data.description, category: data.category, amount: Math.round(data.amount * 100), date: data.date ? new Date(data.date) : new Date() }));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.delete("/api/expenses/:id", requireAuth, async (req, res) => {
    await storage.deleteExpense(Number(req.params.id)); res.status(204).send();
  });

  // PURCHASE ORDERS
  app.get("/api/purchase-orders", requireAuth, async (req, res) => { res.json(await storage.getPurchaseOrders(req.session.storeId!)); });
  app.post("/api/purchase-orders", requireAuth, async (req, res) => {
    try {
      const data = z.object({
        supplierId: z.number(), supplierName: z.string(), notes: z.string().optional(),
        items: z.array(z.object({ productId: z.number(), productName: z.string(), quantity: z.number().min(1), costPrice: z.number().min(0) })).min(1),
      }).parse(req.body);
      const order = await storage.createPurchaseOrder(req.session.storeId!, {
        ...data, items: data.items.map(i => ({ ...i, costPrice: Math.round(i.costPrice * 100) })),
      });
      res.status(201).json(order);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.patch("/api/purchase-orders/:id/receive", requireAuth, async (req, res) => {
    try { await storage.receivePurchaseOrder(Number(req.params.id)); res.json({ ok: true }); }
    catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.patch("/api/purchase-orders/:id/cancel", requireAuth, async (req, res) => {
    res.json(await storage.updatePurchaseOrderStatus(Number(req.params.id), "cancelled"));
  });

  // SHIFTS
  app.get("/api/shifts/current", requireAuth, async (req, res) => {
    res.json(await storage.getOpenShift(req.session.storeId!) || null);
  });
  app.get("/api/shifts", requireAuth, async (req, res) => { res.json(await storage.getShifts(req.session.storeId!)); });
  app.post("/api/shifts/open", requireAuth, async (req, res) => {
    try {
      const existing = await storage.getOpenShift(req.session.storeId!);
      if (existing) return res.status(400).json({ message: "A shift is already open" });
      const { openingFloat } = z.object({ openingFloat: z.number().min(0) }).parse(req.body);
      const user = await storage.getUser(req.session.userId!);
      res.status(201).json(await storage.openShift(req.session.storeId!, req.session.userId!, user?.name || "Unknown", Math.round(openingFloat * 100)));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.post("/api/shifts/close", requireAuth, async (req, res) => {
    try {
      const { closingFloat, notes } = z.object({ closingFloat: z.number().min(0), notes: z.string().optional() }).parse(req.body);
      const shift = await storage.getOpenShift(req.session.storeId!);
      if (!shift) return res.status(400).json({ message: "No open shift found" });
      res.json(await storage.closeShift(shift.id, Math.round(closingFloat * 100), notes || ""));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // TEAM
  app.get(api.team.list.path, requireAuth, async (req, res) => {
    const members = await storage.getTeam(req.session.storeId!);
    res.json(members.map(m => ({ ...m, password: undefined })));
  });
  app.post(api.team.create.path, requireAuth, async (req, res) => {
    try {
      const { name, username, password, role } = api.team.create.input.parse(req.body);
      if (await storage.getUserByUsername(username)) return res.status(400).json({ message: "Username already taken" });
      const user = await storage.createUser({ storeId: req.session.storeId!, username, password, name, role });
      res.status(201).json({ ...user, password: undefined });
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.patch("/api/team/:id/permissions", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { permissions } = z.object({ permissions: z.array(z.string()) }).parse(req.body);
      const member = await storage.getUser(id);
      if (!member || member.storeId !== req.session.storeId) return res.status(404).json({ message: "Not found" });
      if (member.role === "admin") return res.status(400).json({ message: "Cannot restrict admin permissions" });
      await storage.updateUserPermissions(id, permissions);
      res.json({ ok: true });
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.delete(api.team.delete.path, requireAuth, async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.session.userId) return res.status(400).json({ message: "Cannot remove yourself" });
    await storage.deleteUser(id); res.status(204).send();
  });

  // REPORTS
  app.get(api.reports.topSelling.path, requireAuth, async (req, res) => { res.json(await storage.getTopSelling(req.session.storeId!)); });

  // AUDIT LOG
  app.get("/api/audit-log", requireAuth, async (req, res) => { res.json(await storage.getActivities(req.session.storeId!, 200)); });

  // SUPPORT MESSAGES (store users)
  app.get("/api/support", requireAuth, async (req, res) => {
    const storeId = req.session.storeId;
    if (!storeId) return res.json([]);
    res.json(await storage.getSupportMessages(storeId));
  });
  app.post("/api/support", requireAuth, async (req, res) => {
    try {
      const storeId = req.session.storeId;
      if (!storeId) return res.status(400).json({ message: "No store" });
      const { message } = z.object({ message: z.string().min(1) }).parse(req.body);
      res.status(201).json(await storage.createSupportMessage(storeId, req.session.userId!, message, false));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.post("/api/support/read", requireAuth, async (req, res) => {
    if (req.session.storeId) await storage.markSupportRead(req.session.storeId);
    res.json({ ok: true });
  });

  // SUPER ADMIN
  async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
    if (!req.session?.userId) return res.status(401).json({ message: "Unauthorized" });
    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== "superadmin") return res.status(403).json({ message: "Forbidden" });
    next();
  }
  app.get("/api/super-admin/setup-status", async (_req, res) => {
    const admin = await storage.getSuperAdminUser();
    res.json({ exists: !!admin });
  });
  app.post("/api/super-admin/setup", async (req, res) => {
    try {
      const existing = await storage.getSuperAdminUser();
      if (existing) return res.status(400).json({ message: "Super admin already exists" });
      const { username, password, name } = z.object({ username: z.string().min(3), password: z.string().min(6), name: z.string().min(1) }).parse(req.body);
      if (await storage.getUserByUsername(username)) return res.status(400).json({ message: "Username already taken" });
      const user = await storage.createSuperAdminUser(username, password, name);
      req.session.userId = user.id; req.session.storeId = 0;
      res.status(201).json(user);
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });
  app.get("/api/super-admin/platform-stats", requireSuperAdmin, async (_req, res) => {
    res.json(await storage.getPlatformStats());
  });
  app.get("/api/super-admin/stores", requireSuperAdmin, async (_req, res) => {
    res.json(await storage.getAllStoresWithStats());
  });
  app.get("/api/super-admin/support", requireSuperAdmin, async (_req, res) => {
    res.json(await storage.getAllSupportThreads());
  });
  app.get("/api/super-admin/support/:storeId/messages", requireSuperAdmin, async (req, res) => {
    const storeId = Number(req.params.storeId);
    const msgs = await storage.getSupportMessages(storeId);
    await (storage as any).markAdminSupportRead(storeId);
    res.json(msgs);
  });
  app.post("/api/super-admin/support/:storeId/reply", requireSuperAdmin, async (req, res) => {
    try {
      const { message } = z.object({ message: z.string().min(1) }).parse(req.body);
      res.status(201).json(await storage.createSupportMessage(Number(req.params.storeId), null, message, true));
    } catch (e: any) { res.status(400).json({ message: e.message }); }
  });

  // DASHBOARD
  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    const [items, salesList, expenseList] = await Promise.all([
      storage.getProducts(req.session.storeId!),
      storage.getSales(req.session.storeId!),
      storage.getExpenses(req.session.storeId!),
    ]);
    res.json({
      totalItems: items.length,
      lowStockCount: items.filter(i => i.stockLevel < 10).length,
      totalValue: items.reduce((a, p) => a + p.price * p.stockLevel, 0),
      totalRevenue: salesList.reduce((a: number, s: any) => a + s.totalAmount, 0),
      totalExpenses: expenseList.reduce((a: number, e: any) => a + e.amount, 0),
      salesCount: salesList.length,
    });
  });
  app.get(api.dashboard.activities.path, requireAuth, async (req, res) => { res.json(await storage.getActivities(req.session.storeId!)); });

  await seedDemoStore();
  return httpServer;
}

async function seedStoreProducts(storeId: number) {
  const existing = await storage.getProducts(storeId);
  if (existing.length > 0) return;
  const items = [
    { name: "Ergonomic Office Chair", sku: "FURN-001", barcode: "100000001", imageUrl: "", category: "Furniture", variant: "", stockLevel: 45, price: 19900, supplier: "OfficePro Inc." },
    { name: "Wireless Mechanical Keyboard", sku: "ELEC-002", barcode: "100000002", imageUrl: "", category: "Electronics", variant: "", stockLevel: 5, price: 12900, supplier: "TechGizmo" },
    { name: "Noise Cancelling Headphones", sku: "ELEC-003", barcode: "100000003", imageUrl: "", category: "Electronics", variant: "", stockLevel: 0, price: 24900, supplier: "AudioTech" },
    { name: "Standing Desk - Motorized", sku: "FURN-004", barcode: "100000004", imageUrl: "", category: "Furniture", variant: "", stockLevel: 12, price: 39900, supplier: "OfficePro Inc." },
    { name: "1080p Web Camera", sku: "ELEC-005", barcode: "100000005", imageUrl: "", category: "Electronics", variant: "", stockLevel: 100, price: 5900, supplier: "TechGizmo" },
  ];
  for (const item of items) await storage.createProduct(storeId, item);
  await storage.createDiscount(storeId, { code: "SAVE10", type: "percentage", value: 10, active: true });
}

async function seedDemoStore() {
  const existing = await storage.getUserByUsername("admin");
  if (existing) return;
  const store = await storage.createStore({ name: "Demo Store", address: "123 Main St", phone: "+1 555-0100", email: "demo@hora.app", taxRate: 10 });
  await storage.createUser({ storeId: store.id, username: "admin", password: "admin123", name: "Admin User", role: "admin" });
  await storage.createUser({ storeId: store.id, username: "agent1", password: "agent123", name: "Jane Agent", role: "agent" });
  await seedStoreProducts(store.id);
  await storage.createCustomer(store.id, { name: "Alice Johnson", email: "alice@example.com", phone: "+1 555-0201" });
  await storage.createCustomer(store.id, { name: "Bob Martinez", email: "bob@example.com", phone: "+1 555-0202" });
  await storage.createSupplier(store.id, { name: "OfficePro Inc.", email: "orders@officepro.com", phone: "+1 555-0300", address: "456 Business Ave", notes: "Net 30 payment terms" });
  await storage.createSupplier(store.id, { name: "TechGizmo", email: "supply@techgizmo.com", phone: "+1 555-0301", address: "789 Tech Blvd", notes: "Preferred supplier for electronics" });
}
