import { z } from "zod";
import { insertProductSchema, products, activities, sales, stores, users } from "./schema";

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  unauthorized: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  auth: {
    login: {
      method: "POST" as const,
      path: "/api/login" as const,
      input: z.object({ username: z.string(), password: z.string() }),
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized },
    },
    register: {
      method: "POST" as const,
      path: "/api/register" as const,
      input: z.object({ storeName: z.string(), username: z.string(), password: z.string(), name: z.string() }),
      responses: { 201: z.custom<typeof users.$inferSelect>(), 400: errorSchemas.validation },
    },
    me: {
      method: "GET" as const,
      path: "/api/me" as const,
      responses: { 200: z.custom<typeof users.$inferSelect>(), 401: errorSchemas.unauthorized },
    },
    logout: {
      method: "POST" as const,
      path: "/api/logout" as const,
      responses: { 200: z.object({ ok: z.boolean() }) },
    },
  },
  products: {
    list: {
      method: "GET" as const,
      path: "/api/products" as const,
      responses: { 200: z.array(z.custom<typeof products.$inferSelect>()) },
    },
    create: {
      method: "POST" as const,
      path: "/api/products" as const,
      input: insertProductSchema,
      responses: { 201: z.custom<typeof products.$inferSelect>(), 400: errorSchemas.validation },
    },
    update: {
      method: "PUT" as const,
      path: "/api/products/:id" as const,
      input: insertProductSchema.partial(),
      responses: { 200: z.custom<typeof products.$inferSelect>(), 404: errorSchemas.notFound },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/products/:id" as const,
      responses: { 204: z.void(), 404: errorSchemas.notFound },
    },
    restock: {
      method: "PATCH" as const,
      path: "/api/products/:id/restock" as const,
      input: z.object({ quantity: z.number().min(1) }),
      responses: { 200: z.custom<typeof products.$inferSelect>() },
    },
  },
  sales: {
    list: {
      method: "GET" as const,
      path: "/api/sales" as const,
      responses: { 200: z.array(z.custom<typeof sales.$inferSelect & { itemCount: number }>()) },
    },
    create: {
      method: "POST" as const,
      path: "/api/sales" as const,
      input: z.object({
        customerName: z.string().optional(),
        items: z.array(z.object({ productId: z.number(), quantity: z.number().min(1) })).min(1),
      }),
      responses: { 201: z.custom<typeof sales.$inferSelect>(), 400: errorSchemas.validation },
    },
    getReceipt: {
      method: "GET" as const,
      path: "/api/sales/:id/receipt" as const,
      responses: {
        200: z.object({
          sale: z.custom<typeof sales.$inferSelect>(),
          items: z.array(z.object({ id: z.number(), productName: z.string(), quantity: z.number(), price: z.number() })),
          store: z.custom<typeof stores.$inferSelect>(),
        }),
        404: errorSchemas.notFound,
      },
    },
    emailReceipt: {
      method: "POST" as const,
      path: "/api/sales/:id/email-receipt" as const,
      input: z.object({ email: z.string().email() }),
      responses: { 200: z.object({ ok: z.boolean() }) },
    },
  },
  team: {
    list: {
      method: "GET" as const,
      path: "/api/team" as const,
      responses: { 200: z.array(z.custom<typeof users.$inferSelect>()) },
    },
    create: {
      method: "POST" as const,
      path: "/api/team" as const,
      input: z.object({ name: z.string().min(1), username: z.string().min(1), password: z.string().min(4), role: z.enum(["admin", "agent"]) }),
      responses: { 201: z.custom<typeof users.$inferSelect>(), 400: errorSchemas.validation },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/team/:id" as const,
      responses: { 204: z.void() },
    },
  },
  dashboard: {
    stats: {
      method: "GET" as const,
      path: "/api/dashboard/stats" as const,
      responses: {
        200: z.object({ totalItems: z.number(), lowStockCount: z.number(), totalValue: z.number(), totalRevenue: z.number(), salesCount: z.number() }),
      },
    },
    activities: {
      method: "GET" as const,
      path: "/api/dashboard/activities" as const,
      responses: { 200: z.array(z.custom<typeof activities.$inferSelect>()) },
    },
  },
  store: {
    get: {
      method: "GET" as const,
      path: "/api/store" as const,
      responses: { 200: z.custom<typeof stores.$inferSelect>() },
    },
    update: {
      method: "PUT" as const,
      path: "/api/store" as const,
      input: z.object({ name: z.string().optional(), address: z.string().optional(), phone: z.string().optional(), email: z.string().optional() }),
      responses: { 200: z.custom<typeof stores.$inferSelect>() },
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
