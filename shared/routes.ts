import { z } from "zod";
import { insertProductSchema, products, activities, sales, stores, users, customers, discounts } from "./schema";

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  unauthorized: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  auth: {
    login: {
      method: "POST" as const, path: "/api/login" as const,
      input: z.object({ username: z.string(), password: z.string() }),
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized },
    },
    register: {
      method: "POST" as const, path: "/api/register" as const,
      input: z.object({ storeName: z.string(), username: z.string(), password: z.string(), name: z.string() }),
      responses: { 201: z.custom<typeof users.$inferSelect>() },
    },
    me: {
      method: "GET" as const, path: "/api/me" as const,
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized },
    },
    logout: {
      method: "POST" as const, path: "/api/logout" as const,
      responses: { 200: z.object({ ok: z.boolean() }) },
    },
  },
  products: {
    list: {
      method: "GET" as const, path: "/api/products" as const,
      responses: { 200: z.array(z.custom<typeof products.$inferSelect>()) },
    },
    create: {
      method: "POST" as const, path: "/api/products" as const,
      input: insertProductSchema,
      responses: { 201: z.custom<typeof products.$inferSelect>() },
    },
    update: {
      method: "PUT" as const, path: "/api/products/:id" as const,
      input: insertProductSchema.partial(),
      responses: { 200: z.custom<typeof products.$inferSelect>() },
    },
    delete: {
      method: "DELETE" as const, path: "/api/products/:id" as const,
      responses: { 204: z.void() },
    },
    restock: {
      method: "PATCH" as const, path: "/api/products/:id/restock" as const,
      input: z.object({ quantity: z.number().min(1) }),
      responses: { 200: z.custom<typeof products.$inferSelect>() },
    },
    bulkImport: {
      method: "POST" as const, path: "/api/products/import" as const,
      input: z.object({ products: z.array(insertProductSchema) }),
      responses: { 200: z.object({ imported: z.number(), failed: z.number() }) },
    },
  },
  customers: {
    list: {
      method: "GET" as const, path: "/api/customers" as const,
      responses: { 200: z.array(z.custom<typeof customers.$inferSelect>()) },
    },
    create: {
      method: "POST" as const, path: "/api/customers" as const,
      input: z.object({ name: z.string().min(1), email: z.string().optional(), phone: z.string().optional() }),
      responses: { 201: z.custom<typeof customers.$inferSelect>() },
    },
    delete: {
      method: "DELETE" as const, path: "/api/customers/:id" as const,
      responses: { 204: z.void() },
    },
  },
  discounts: {
    list: {
      method: "GET" as const, path: "/api/discounts" as const,
      responses: { 200: z.array(z.custom<typeof discounts.$inferSelect>()) },
    },
    create: {
      method: "POST" as const, path: "/api/discounts" as const,
      input: z.object({ code: z.string().min(1), type: z.enum(["percentage", "fixed"]), value: z.number().min(1), active: z.boolean().optional() }),
      responses: { 201: z.custom<typeof discounts.$inferSelect>() },
    },
    validate: {
      method: "GET" as const, path: "/api/discounts/validate" as const,
      responses: { 200: z.object({ valid: z.boolean(), discount: z.custom<typeof discounts.$inferSelect>().nullable() }) },
    },
    delete: {
      method: "DELETE" as const, path: "/api/discounts/:id" as const,
      responses: { 204: z.void() },
    },
  },
  sales: {
    list: {
      method: "GET" as const, path: "/api/sales" as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: "POST" as const, path: "/api/sales" as const,
      input: z.object({
        customerName: z.string().optional(),
        customerId: z.number().optional(),
        discountCode: z.string().optional(),
        items: z.array(z.object({ productId: z.number(), quantity: z.number().min(1) })).min(1),
      }),
      responses: { 201: z.custom<typeof sales.$inferSelect>() },
    },
    getReceipt: {
      method: "GET" as const, path: "/api/sales/:id/receipt" as const,
      responses: {
        200: z.object({
          sale: z.custom<typeof sales.$inferSelect>(),
          items: z.array(z.object({ id: z.number(), productName: z.string(), quantity: z.number(), price: z.number() })),
          store: z.custom<typeof stores.$inferSelect>(),
        }),
      },
    },
    emailReceipt: {
      method: "POST" as const, path: "/api/sales/:id/email-receipt" as const,
      input: z.object({ email: z.string().email() }),
      responses: { 200: z.object({ ok: z.boolean(), message: z.string().optional() }) },
    },
  },
  team: {
    list: { method: "GET" as const, path: "/api/team" as const, responses: { 200: z.array(z.any()) } },
    create: {
      method: "POST" as const, path: "/api/team" as const,
      input: z.object({ name: z.string().min(1), username: z.string().min(1), password: z.string().min(4), role: z.enum(["admin", "agent"]) }),
      responses: { 201: z.any() },
    },
    delete: { method: "DELETE" as const, path: "/api/team/:id" as const, responses: { 204: z.void() } },
  },
  dashboard: {
    stats: {
      method: "GET" as const, path: "/api/dashboard/stats" as const,
      responses: {
        200: z.object({ totalItems: z.number(), lowStockCount: z.number(), totalValue: z.number(), totalRevenue: z.number(), salesCount: z.number() }),
      },
    },
    activities: {
      method: "GET" as const, path: "/api/dashboard/activities" as const,
      responses: { 200: z.array(z.any()) },
    },
  },
  reports: {
    topSelling: {
      method: "GET" as const, path: "/api/reports/top-selling" as const,
      responses: { 200: z.array(z.object({ productName: z.string(), totalQty: z.number(), totalRevenue: z.number() })) },
    },
  },
  store: {
    get: { method: "GET" as const, path: "/api/store" as const, responses: { 200: z.any() } },
    update: {
      method: "PUT" as const, path: "/api/store" as const,
      input: z.object({ name: z.string().optional(), address: z.string().optional(), phone: z.string().optional(), email: z.string().optional() }),
      responses: { 200: z.any() },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) url = url.replace(`:${key}`, String(value));
    });
  }
  return url;
}
