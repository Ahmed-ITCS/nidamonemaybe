import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Company profiles linked to users
  companies: defineTable({
    userId: v.id("users"),
    name: v.string(),
    crNumber: v.string(), // Commercial Registration Number
    vatNumber: v.string(),
    address: v.string(),
    city: v.string(),
    country: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    logoId: v.optional(v.id("_storage")),
    currency: v.string(), // Default: SAR
    vatRate: v.number(), // Default: 15%
    isActive: v.boolean(),
  }).index("by_user", ["userId"]),

  // Customers
  customers: defineTable({
    companyId: v.id("companies"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    vatNumber: v.optional(v.string()),
    isActive: v.boolean(),
  }).index("by_company", ["companyId"]),

  // Suppliers
  suppliers: defineTable({
    companyId: v.id("companies"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    vatNumber: v.optional(v.string()),
    isActive: v.boolean(),
  }).index("by_company", ["companyId"]),

  // Sales Invoices
  salesInvoices: defineTable({
    companyId: v.id("companies"),
    customerId: v.id("customers"),
    invoiceNumber: v.string(),
    issueDate: v.string(),
    dueDate: v.optional(v.string()),
    status: v.union(v.literal("draft"), v.literal("sent"), v.literal("paid"), v.literal("overdue")),
    subtotal: v.number(),
    vatAmount: v.number(),
    total: v.number(),
    notes: v.optional(v.string()),
    // ZATCA fields
    zatcaSubmitted: v.boolean(),
    zatcaUuid: v.optional(v.string()),
    zatcaQrCode: v.optional(v.string()),
    zatcaXml: v.optional(v.string()),
    zatcaStatus: v.optional(v.string()),
  })
    .index("by_company", ["companyId"])
    .index("by_customer", ["customerId"])
    .index("by_invoice_number", ["companyId", "invoiceNumber"]),

  // Sales Invoice Items
  salesInvoiceItems: defineTable({
    invoiceId: v.id("salesInvoices"),
    description: v.string(),
    quantity: v.number(),
    unitPrice: v.number(),
    taxRate: v.number(), // Percentage
    lineTotal: v.number(),
  }).index("by_invoice", ["invoiceId"]),

  // Purchase Invoices
  purchaseInvoices: defineTable({
    companyId: v.id("companies"),
    supplierId: v.id("suppliers"),
    invoiceNumber: v.string(),
    supplierInvoiceNumber: v.optional(v.string()),
    issueDate: v.string(),
    dueDate: v.optional(v.string()),
    status: v.union(v.literal("received"), v.literal("approved"), v.literal("paid")),
    subtotal: v.number(),
    vatAmount: v.number(),
    total: v.number(),
    notes: v.optional(v.string()),
    // Optional ZATCA submission
    zatcaSubmitted: v.boolean(),
    zatcaUuid: v.optional(v.string()),
    zatcaStatus: v.optional(v.string()),
  })
    .index("by_company", ["companyId"])
    .index("by_supplier", ["supplierId"]),

  // Purchase Invoice Items
  purchaseInvoiceItems: defineTable({
    invoiceId: v.id("purchaseInvoices"),
    description: v.string(),
    quantity: v.number(),
    unitPrice: v.number(),
    taxRate: v.number(),
    lineTotal: v.number(),
  }).index("by_invoice", ["invoiceId"]),

  // ZATCA Settings
  zatcaSettings: defineTable({
    companyId: v.id("companies"),
    environment: v.union(v.literal("sandbox"), v.literal("production")),
    certificateId: v.optional(v.id("_storage")),
    privateKeyId: v.optional(v.id("_storage")),
    csrId: v.optional(v.string()),
    deviceSerialNumber: v.string(),
    isConfigured: v.boolean(),
    lastTestDate: v.optional(v.number()),
    testStatus: v.optional(v.string()),
  }).index("by_company", ["companyId"]),

  // ZATCA Logs
  zatcaLogs: defineTable({
    companyId: v.id("companies"),
    invoiceId: v.optional(v.union(v.id("salesInvoices"), v.id("purchaseInvoices"))),
    action: v.string(), // "submit", "test_connection", "generate_xml"
    status: v.union(v.literal("success"), v.literal("error")),
    message: v.string(),
    requestData: v.optional(v.string()),
    responseData: v.optional(v.string()),
  })
    .index("by_company", ["companyId"])
    .index("by_invoice", ["invoiceId"]),

  // Invoice Counters for auto-numbering
  invoiceCounters: defineTable({
    companyId: v.id("companies"),
    type: v.union(v.literal("sales"), v.literal("purchase")),
    year: v.number(),
    lastNumber: v.number(),
  }).index("by_company_type_year", ["companyId", "type", "year"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
