import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Products
  app.get(api.products.list.path, async (req, res) => {
    const items = await storage.getProducts();
    res.json(items);
  });

  app.get(api.products.get.path, async (req, res) => {
    const item = await storage.getProduct(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Product not found" });
    res.json(item);
  });

  app.post(api.products.create.path, async (req, res) => {
    try {
      const input = api.products.create.input.parse(req.body);
      const item = await storage.createProduct(input);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.products.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.products.update.input.parse(req.body);
      
      const existing = await storage.getProduct(id);
      if (!existing) return res.status(404).json({ message: "Product not found" });

      const item = await storage.updateProduct(id, input);
      res.status(200).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.products.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getProduct(id);
    if (!existing) return res.status(404).json({ message: "Product not found" });

    await storage.deleteProduct(id);
    res.status(204).send();
  });

  // Dashboard Stats
  app.get(api.dashboard.stats.path, async (req, res) => {
    const items = await storage.getProducts();
    const totalItems = items.length;
    const lowStockCount = items.filter(i => i.status === 'Low Stock' || i.stockLevel < 10).length;
    const totalValue = items.reduce((acc, item) => acc + (item.price * item.stockLevel), 0);
    // Mock pending orders count
    const pendingOrders = 12;

    res.json({
      totalItems,
      lowStockCount,
      totalValue,
      pendingOrders
    });
  });

  // Activities
  app.get(api.dashboard.activities.path, async (req, res) => {
    const recentActivities = await storage.getActivities();
    res.json(recentActivities);
  });

  // Seed DB if empty
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existing = await storage.getProducts();
  if (existing.length === 0) {
    await storage.createProduct({
      name: "Ergonomic Office Chair",
      sku: "FURN-001",
      category: "Furniture",
      stockLevel: 45,
      price: 19900, // $199.00
      supplier: "OfficePro Inc.",
      status: "In Stock"
    });
    await storage.createProduct({
      name: "Wireless Mechanical Keyboard",
      sku: "ELEC-002",
      category: "Electronics",
      stockLevel: 5,
      price: 12900, // $129.00
      supplier: "TechGizmo",
      status: "Low Stock"
    });
    await storage.createProduct({
      name: "Noise Cancelling Headphones",
      sku: "ELEC-003",
      category: "Electronics",
      stockLevel: 0,
      price: 24900, // $249.00
      supplier: "AudioTech",
      status: "Out of Stock"
    });
    await storage.createProduct({
      name: "Standing Desk - Motorized",
      sku: "FURN-004",
      category: "Furniture",
      stockLevel: 12,
      price: 39900, // $399.00
      supplier: "OfficePro Inc.",
      status: "In Stock"
    });
    await storage.createProduct({
      name: "1080p Web Camera",
      sku: "ELEC-005",
      category: "Electronics",
      stockLevel: 100,
      price: 5900, // $59.00
      supplier: "TechGizmo",
      status: "In Stock"
    });
  }
}
