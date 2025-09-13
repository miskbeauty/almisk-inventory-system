import { type Supplier, type InsertSupplier, type Shortage, type InsertShortage, type Order, type InsertOrder, type OrderItem, type InsertOrderItem, type SupplierWithShortages, type OrderWithDetails, suppliers, shortages, orders, orderItems } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Suppliers
  getSuppliers(): Promise<Supplier[]>;
  getSupplier(id: string): Promise<Supplier | undefined>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: string, supplier: Partial<InsertSupplier>): Promise<Supplier | undefined>;
  deleteSupplier(id: string): Promise<boolean>;
  getSuppliersWithShortages(): Promise<SupplierWithShortages[]>;

  // Shortages
  getShortages(): Promise<Shortage[]>;
  getShortage(id: string): Promise<Shortage | undefined>;
  createShortage(shortage: InsertShortage): Promise<Shortage>;
  updateShortage(id: string, shortage: Partial<InsertShortage>): Promise<Shortage | undefined>;
  deleteShortage(id: string): Promise<boolean>;
  getShortagesBySupplier(supplierId: string): Promise<Shortage[]>;

  // Orders
  getOrders(): Promise<OrderWithDetails[]>;
  getOrder(id: string): Promise<OrderWithDetails | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: string): Promise<boolean>;

  // Order Items
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  getOrderItems(orderId: string): Promise<OrderItem[]>;
}

export class MemStorage implements IStorage {
  private suppliers: Map<string, Supplier>;
  private shortages: Map<string, Shortage>;
  private orders: Map<string, Order>;
  private orderItems: Map<string, OrderItem>;

  constructor() {
    this.suppliers = new Map();
    this.shortages = new Map();
    this.orders = new Map();
    this.orderItems = new Map();
  }

  // Suppliers
  async getSuppliers(): Promise<Supplier[]> {
    return Array.from(this.suppliers.values());
  }

  async getSupplier(id: string): Promise<Supplier | undefined> {
    return this.suppliers.get(id);
  }

  async createSupplier(insertSupplier: InsertSupplier): Promise<Supplier> {
    const id = randomUUID();
    const supplier: Supplier = { 
      ...insertSupplier, 
      id,
      createdAt: new Date(),
      address: insertSupplier.address || null,
      notes: insertSupplier.notes || null
    };
    this.suppliers.set(id, supplier);
    return supplier;
  }

  async updateSupplier(id: string, updateSupplier: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const existing = this.suppliers.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updateSupplier };
    this.suppliers.set(id, updated);
    return updated;
  }

  async deleteSupplier(id: string): Promise<boolean> {
    // Delete associated shortages first
    const shortagesArray = Array.from(this.shortages.entries());
    for (const [shortageId, shortage] of shortagesArray) {
      if (shortage.supplierId === id) {
        this.shortages.delete(shortageId);
      }
    }
    
    // Delete associated orders and order items
    const ordersArray = Array.from(this.orders.entries());
    for (const [orderId, order] of ordersArray) {
      if (order.supplierId === id) {
        // Delete order items first
        const orderItemsArray = Array.from(this.orderItems.entries());
        for (const [itemId, item] of orderItemsArray) {
          if (item.orderId === orderId) {
            this.orderItems.delete(itemId);
          }
        }
        // Then delete the order
        this.orders.delete(orderId);
      }
    }
    
    return this.suppliers.delete(id);
  }

  async getSuppliersWithShortages(): Promise<SupplierWithShortages[]> {
    const suppliers = await this.getSuppliers();
    return Promise.all(suppliers.map(async supplier => {
      const shortages = await this.getShortagesBySupplier(supplier.id);
      return {
        ...supplier,
        shortages,
        shortageCount: shortages.length
      };
    }));
  }

  // Shortages
  async getShortages(): Promise<Shortage[]> {
    return Array.from(this.shortages.values());
  }

  async getShortage(id: string): Promise<Shortage | undefined> {
    return this.shortages.get(id);
  }

  async createShortage(insertShortage: InsertShortage): Promise<Shortage> {
    const id = randomUUID();
    const shortage: Shortage = { 
      ...insertShortage, 
      id,
      createdAt: new Date(),
      notes: insertShortage.notes || null
    };
    this.shortages.set(id, shortage);
    return shortage;
  }

  async updateShortage(id: string, updateShortage: Partial<InsertShortage>): Promise<Shortage | undefined> {
    const existing = this.shortages.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updateShortage };
    this.shortages.set(id, updated);
    return updated;
  }

  async deleteShortage(id: string): Promise<boolean> {
    return this.shortages.delete(id);
  }

  async getShortagesBySupplier(supplierId: string): Promise<Shortage[]> {
    return Array.from(this.shortages.values()).filter(shortage => shortage.supplierId === supplierId);
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const orders = Array.from(this.orders.values());
    return Promise.all(orders.map(async order => {
      const supplier = await this.getSupplier(order.supplierId);
      const items = await this.getOrderItems(order.id);
      // Handle case where supplier might be deleted
      if (!supplier) {
        return {
          ...order,
          supplier: {
            id: order.supplierId,
            name: "مورد محذوف",
            whatsappNumber: "",
            address: null,
            notes: null,
            createdAt: new Date()
          },
          items
        };
      }
      return {
        ...order,
        supplier,
        items
      };
    }));
  }

  async getOrder(id: string): Promise<OrderWithDetails | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;

    const supplier = await this.getSupplier(order.supplierId);
    const items = await this.getOrderItems(order.id);
    
    return {
      ...order,
      supplier: supplier!,
      items
    };
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const order: Order = { 
      ...insertOrder, 
      id,
      createdAt: new Date(),
      sentAt: null,
      status: insertOrder.status || "pending"
    };
    this.orders.set(id, order);
    return order;
  }

  async updateOrder(id: string, updateOrder: Partial<InsertOrder>): Promise<Order | undefined> {
    const existing = this.orders.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updateOrder };
    if (updateOrder.status === 'sent' && !updated.sentAt) {
      updated.sentAt = new Date();
    }
    this.orders.set(id, updated);
    return updated;
  }

  async deleteOrder(id: string): Promise<boolean> {
    // Delete associated order items first
    const orderItemsArray = Array.from(this.orderItems.entries());
    for (const [itemId, item] of orderItemsArray) {
      if (item.orderId === id) {
        this.orderItems.delete(itemId);
      }
    }
    return this.orders.delete(id);
  }

  // Order Items
  async createOrderItem(insertOrderItem: InsertOrderItem): Promise<OrderItem> {
    const id = randomUUID();
    const orderItem: OrderItem = { ...insertOrderItem, id };
    this.orderItems.set(id, orderItem);
    return orderItem;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }
}

export class DatabaseStorage implements IStorage {
  // Suppliers
  async getSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers).orderBy(desc(suppliers.createdAt));
  }

  async getSupplier(id: string): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier || undefined;
  }

  async createSupplier(insertSupplier: InsertSupplier): Promise<Supplier> {
    const [supplier] = await db
      .insert(suppliers)
      .values(insertSupplier)
      .returning();
    return supplier;
  }

  async updateSupplier(id: string, updateSupplier: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const [supplier] = await db
      .update(suppliers)
      .set(updateSupplier)
      .where(eq(suppliers.id, id))
      .returning();
    return supplier || undefined;
  }

  async deleteSupplier(id: string): Promise<boolean> {
    // Delete associated shortages first (cascade should handle this but let's be explicit)
    await db.delete(shortages).where(eq(shortages.supplierId, id));
    
    // Delete associated order items first
    const supplierOrders = await db.select({ id: orders.id }).from(orders).where(eq(orders.supplierId, id));
    for (const order of supplierOrders) {
      await db.delete(orderItems).where(eq(orderItems.orderId, order.id));
    }
    
    // Delete associated orders
    await db.delete(orders).where(eq(orders.supplierId, id));
    
    // Finally delete the supplier
    const result = await db.delete(suppliers).where(eq(suppliers.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getSuppliersWithShortages(): Promise<SupplierWithShortages[]> {
    const allSuppliers = await this.getSuppliers();
    return Promise.all(allSuppliers.map(async supplier => {
      const supplierShortages = await this.getShortagesBySupplier(supplier.id);
      return {
        ...supplier,
        shortages: supplierShortages,
        shortageCount: supplierShortages.length
      };
    }));
  }

  // Shortages
  async getShortages(): Promise<Shortage[]> {
    return await db.select().from(shortages).orderBy(desc(shortages.createdAt));
  }

  async getShortage(id: string): Promise<Shortage | undefined> {
    const [shortage] = await db.select().from(shortages).where(eq(shortages.id, id));
    return shortage || undefined;
  }

  async createShortage(insertShortage: InsertShortage): Promise<Shortage> {
    const [shortage] = await db
      .insert(shortages)
      .values(insertShortage)
      .returning();
    return shortage;
  }

  async updateShortage(id: string, updateShortage: Partial<InsertShortage>): Promise<Shortage | undefined> {
    const [shortage] = await db
      .update(shortages)
      .set(updateShortage)
      .where(eq(shortages.id, id))
      .returning();
    return shortage || undefined;
  }

  async deleteShortage(id: string): Promise<boolean> {
    const result = await db.delete(shortages).where(eq(shortages.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getShortagesBySupplier(supplierId: string): Promise<Shortage[]> {
    return await db.select().from(shortages).where(eq(shortages.supplierId, supplierId)).orderBy(desc(shortages.createdAt));
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    return Promise.all(allOrders.map(async order => {
      const supplier = await this.getSupplier(order.supplierId);
      const items = await this.getOrderItems(order.id);
      
      // Handle case where supplier might be deleted
      if (!supplier) {
        return {
          ...order,
          supplier: {
            id: order.supplierId,
            name: "مورد محذوف",
            whatsappNumber: "",
            address: null,
            notes: null,
            createdAt: new Date()
          },
          items
        };
      }
      return {
        ...order,
        supplier,
        items
      };
    }));
  }

  async getOrder(id: string): Promise<OrderWithDetails | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;

    const supplier = await this.getSupplier(order.supplierId);
    const items = await this.getOrderItems(order.id);
    
    return {
      ...order,
      supplier: supplier!,
      items
    };
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db
      .insert(orders)
      .values(insertOrder)
      .returning();
    return order;
  }

  async updateOrder(id: string, updateOrder: Partial<InsertOrder>): Promise<Order | undefined> {
    const updateData: any = { ...updateOrder };
    if (updateOrder.status === 'sent') {
      updateData.sentAt = new Date();
    }
    
    const [order] = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, id))
      .returning();
    return order || undefined;
  }

  async deleteOrder(id: string): Promise<boolean> {
    // Delete associated order items first
    await db.delete(orderItems).where(eq(orderItems.orderId, id));
    
    const result = await db.delete(orders).where(eq(orders.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Order Items
  async createOrderItem(insertOrderItem: InsertOrderItem): Promise<OrderItem> {
    const [orderItem] = await db
      .insert(orderItems)
      .values(insertOrderItem)
      .returning();
    return orderItem;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }
}

export const storage = new DatabaseStorage();
