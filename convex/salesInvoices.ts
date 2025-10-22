import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function getUserCompany(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Not authenticated");
  }

  const company = await ctx.db
    .query("companies")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .first();

  if (!company) {
    throw new Error("No company profile found");
  }

  return company;
}

async function generateInvoiceNumber(ctx: any, companyId: string) {
  const currentYear = new Date().getFullYear();
  
  let counter = await ctx.db
    .query("invoiceCounters")
    .withIndex("by_company_type_year", (q: any) => 
      q.eq("companyId", companyId).eq("type", "sales").eq("year", currentYear)
    )
    .first();

  if (!counter) {
    counter = await ctx.db.insert("invoiceCounters", {
      companyId,
      type: "sales" as const,
      year: currentYear,
      lastNumber: 0,
    });
    counter = await ctx.db.get(counter);
  }

  const newNumber = counter!.lastNumber + 1;
  await ctx.db.patch(counter!._id, { lastNumber: newNumber });

  return `INV-${currentYear}-${String(newNumber).padStart(4, '0')}`;
}

export const createSalesInvoice = mutation({
  args: {
    customerId: v.id("customers"),
    issueDate: v.string(),
    dueDate: v.optional(v.string()),
    items: v.array(v.object({
      description: v.string(),
      quantity: v.number(),
      unitPrice: v.number(),
      taxRate: v.number(),
    })),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);
    
    // Verify customer belongs to company
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.companyId !== company._id) {
      throw new Error("Customer not found or access denied");
    }

    // Calculate totals
    let subtotal = 0;
    let vatAmount = 0;
    
    const processedItems = args.items.map(item => {
      const lineTotal = item.quantity * item.unitPrice;
      const lineTax = lineTotal * (item.taxRate / 100);
      subtotal += lineTotal;
      vatAmount += lineTax;
      
      return {
        ...item,
        lineTotal: lineTotal + lineTax,
      };
    });

    const total = subtotal + vatAmount;
    const invoiceNumber = await generateInvoiceNumber(ctx, company._id);

    // Create invoice
    const invoiceId = await ctx.db.insert("salesInvoices", {
      companyId: company._id,
      customerId: args.customerId,
      invoiceNumber,
      issueDate: args.issueDate,
      dueDate: args.dueDate,
      status: "draft",
      subtotal,
      vatAmount,
      total,
      notes: args.notes,
      zatcaSubmitted: false,
    });

    // Create invoice items
    for (const item of processedItems) {
      await ctx.db.insert("salesInvoiceItems", {
        invoiceId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        lineTotal: item.lineTotal,
      });
    }

    return invoiceId;
  },
});

export const listSalesInvoices = query({
  args: {},
  handler: async (ctx) => {
    const company = await getUserCompany(ctx);

    const invoices = await ctx.db
      .query("salesInvoices")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .order("desc")
      .collect();

    // Get customer info for each invoice
    const invoicesWithCustomers = await Promise.all(
      invoices.map(async (invoice) => {
        const customer = await ctx.db.get(invoice.customerId);
        return {
          ...invoice,
          customerName: customer?.name || "Unknown Customer",
        };
      })
    );

    return invoicesWithCustomers;
  },
});

export const getSalesInvoice = query({
  args: { invoiceId: v.id("salesInvoices") },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);
    
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || invoice.companyId !== company._id) {
      throw new Error("Invoice not found or access denied");
    }

    const customer = await ctx.db.get(invoice.customerId);
    const items = await ctx.db
      .query("salesInvoiceItems")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", args.invoiceId))
      .collect();

    return {
      ...invoice,
      customer,
      items,
    };
  },
});

export const updateSalesInvoiceStatus = mutation({
  args: {
    invoiceId: v.id("salesInvoices"),
    status: v.union(v.literal("draft"), v.literal("sent"), v.literal("paid"), v.literal("overdue")),
  },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);
    
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || invoice.companyId !== company._id) {
      throw new Error("Invoice not found or access denied");
    }

    await ctx.db.patch(args.invoiceId, { status: args.status });
    return args.invoiceId;
  },
});

export const deleteSalesInvoice = mutation({
  args: { invoiceId: v.id("salesInvoices") },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);
    
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || invoice.companyId !== company._id) {
      throw new Error("Invoice not found or access denied");
    }

    // Delete invoice items first
    const items = await ctx.db
      .query("salesInvoiceItems")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", args.invoiceId))
      .collect();

    for (const item of items) {
      await ctx.db.delete(item._id);
    }

    // Delete invoice
    await ctx.db.delete(args.invoiceId);
    return args.invoiceId;
  },
});
