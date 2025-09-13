import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSupplierSchema, insertShortageSchema, insertOrderSchema, insertOrderItemSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Suppliers routes
  app.get("/api/suppliers", async (req, res) => {
    try {
      const suppliers = await storage.getSuppliers();
      res.json(suppliers);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات الموردين" });
    }
  });

  app.get("/api/suppliers/with-shortages", async (req, res) => {
    try {
      const suppliers = await storage.getSuppliersWithShortages();
      res.json(suppliers);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات الموردين مع النواقص" });
    }
  });

  app.get("/api/suppliers/:id", async (req, res) => {
    try {
      const supplier = await storage.getSupplier(req.params.id);
      if (!supplier) {
        return res.status(404).json({ message: "المورد غير موجود" });
      }
      res.json(supplier);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات المورد" });
    }
  });

  app.post("/api/suppliers", async (req, res) => {
    try {
      const validatedData = insertSupplierSchema.parse(req.body);
      const supplier = await storage.createSupplier(validatedData);
      res.status(201).json(supplier);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات المورد غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في إضافة المورد" });
    }
  });

  app.put("/api/suppliers/:id", async (req, res) => {
    try {
      const validatedData = insertSupplierSchema.partial().parse(req.body);
      const supplier = await storage.updateSupplier(req.params.id, validatedData);
      if (!supplier) {
        return res.status(404).json({ message: "المورد غير موجود" });
      }
      res.json(supplier);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات المورد غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في تحديث المورد" });
    }
  });

  app.delete("/api/suppliers/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteSupplier(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "المورد غير موجود" });
      }
      res.json({ message: "تم حذف المورد بنجاح" });
    } catch (error) {
      res.status(500).json({ message: "فشل في حذف المورد" });
    }
  });

  // Shortages routes
  app.get("/api/shortages", async (req, res) => {
    try {
      const shortages = await storage.getShortages();
      res.json(shortages);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات النواقص" });
    }
  });

  app.get("/api/shortages/:id", async (req, res) => {
    try {
      const shortage = await storage.getShortage(req.params.id);
      if (!shortage) {
        return res.status(404).json({ message: "النقص غير موجود" });
      }
      res.json(shortage);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات النقص" });
    }
  });

  app.post("/api/shortages", async (req, res) => {
    try {
      const validatedData = insertShortageSchema.parse(req.body);
      const shortage = await storage.createShortage(validatedData);
      res.status(201).json(shortage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات النقص غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في إضافة النقص" });
    }
  });

  app.put("/api/shortages/:id", async (req, res) => {
    try {
      const validatedData = insertShortageSchema.partial().parse(req.body);
      const shortage = await storage.updateShortage(req.params.id, validatedData);
      if (!shortage) {
        return res.status(404).json({ message: "النقص غير موجود" });
      }
      res.json(shortage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات النقص غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في تحديث النقص" });
    }
  });

  app.delete("/api/shortages/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteShortage(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "النقص غير موجود" });
      }
      res.json({ message: "تم حذف النقص بنجاح" });
    } catch (error) {
      res.status(500).json({ message: "فشل في حذف النقص" });
    }
  });

  // WhatsApp integration
  app.post("/api/send-whatsapp/:supplierId", async (req, res) => {
    try {
      const supplier = await storage.getSupplier(req.params.supplierId);
      if (!supplier) {
        return res.status(404).json({ message: "المورد غير موجود" });
      }

      const shortages = await storage.getShortagesBySupplier(req.params.supplierId);
      if (shortages.length === 0) {
        return res.status(400).json({ message: "لا توجد نواقص لهذا المورد لإرسالها" });
      }

      // Normalize WhatsApp number (remove all non-digits and ensure it starts with country code)
      const normalizedNumber = supplier.whatsappNumber.replace(/[^0-9]/g, '');
      if (normalizedNumber.length < 10) {
        return res.status(400).json({ message: "رقم الواتساب غير صحيح" });
      }

      // Create order
      const order = await storage.createOrder({
        supplierId: supplier.id,
        status: "sent",
        totalItems: shortages.length
      });

      // Create order items and generate WhatsApp message
      let message = `مرحباً ${supplier.name}،\n\nنحتاج إلى الطلبات التالية:\n\n`;
      
      for (const shortage of shortages) {
        await storage.createOrderItem({
          orderId: order.id,
          shortageId: shortage.id,
          productName: shortage.productName,
          quantity: shortage.quantity
        });

        message += `• ${shortage.productName} - الكمية: ${shortage.quantity}\n`;
        if (shortage.notes) {
          message += `  ملاحظة: ${shortage.notes}\n`;
        }
      }

      message += `\nإجمالي المنتجات: ${shortages.length}\nرقم الطلب: ${order.id}\n\nشكراً لكم`;

      // Generate WhatsApp URL with proper encoding
      const encodedMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${normalizedNumber}?text=${encodedMessage}`;

      // Mark order as sent
      await storage.updateOrder(order.id, { status: "sent" });

      // Remove shortages after creating order
      for (const shortage of shortages) {
        await storage.deleteShortage(shortage.id);
      }

      res.json({ 
        message: "تم إنشاء الطلب بنجاح",
        whatsappUrl,
        order
      });
    } catch (error) {
      console.error('WhatsApp send error:', error);
      res.status(500).json({ message: "فشل في إرسال الطلب" });
    }
  });

  // Orders routes
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات الطلبات" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "الطلب غير موجود" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "فشل في جلب بيانات الطلب" });
    }
  });

  app.put("/api/orders/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      const order = await storage.updateOrder(req.params.id, { status });
      if (!order) {
        return res.status(404).json({ message: "الطلب غير موجود" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "فشل في تحديث حالة الطلب" });
    }
  });

  app.delete("/api/orders/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteOrder(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "الطلب غير موجود" });
      }
      res.json({ message: "تم حذف الطلب بنجاح" });
    } catch (error) {
      res.status(500).json({ message: "فشل في حذف الطلب" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
