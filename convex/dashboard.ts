import { query } from "./_generated/server";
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

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    const company = await getUserCompany(ctx);

    // Get current month dates
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0];
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0];

    // Get all sales invoices
    const salesInvoices = await ctx.db
      .query("salesInvoices")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .collect();

    // Get all purchase invoices
    const purchaseInvoices = await ctx.db
      .query("purchaseInvoices")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .collect();

    // Calculate totals
    const totalSales = salesInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalPurchases = purchaseInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalVAT = salesInvoices.reduce((sum, inv) => sum + inv.vatAmount, 0) - 
                    purchaseInvoices.reduce((sum, inv) => sum + inv.vatAmount, 0);

    // Monthly totals
    const monthlySales = salesInvoices
      .filter(inv => inv.issueDate >= firstDayOfMonth && inv.issueDate <= lastDayOfMonth)
      .reduce((sum, inv) => sum + inv.total, 0);

    const monthlyPurchases = purchaseInvoices
      .filter(inv => inv.issueDate >= firstDayOfMonth && inv.issueDate <= lastDayOfMonth)
      .reduce((sum, inv) => sum + inv.total, 0);

    // Recent invoices (last 5)
    const recentSalesInvoices = salesInvoices
      .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime())
      .slice(0, 5);

    const recentPurchaseInvoices = purchaseInvoices
      .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime())
      .slice(0, 5);

    // Get customer and supplier names for recent invoices
    const recentSalesWithCustomers = await Promise.all(
      recentSalesInvoices.map(async (invoice) => {
        const customer = await ctx.db.get(invoice.customerId);
        return {
          ...invoice,
          customerName: customer?.name || "Unknown Customer",
        };
      })
    );

    const recentPurchasesWithSuppliers = await Promise.all(
      recentPurchaseInvoices.map(async (invoice) => {
        const supplier = await ctx.db.get(invoice.supplierId);
        return {
          ...invoice,
          supplierName: supplier?.name || "Unknown Supplier",
        };
      })
    );

    return {
      totalSales,
      totalPurchases,
      totalVAT,
      monthlySales,
      monthlyPurchases,
      recentSalesInvoices: recentSalesWithCustomers,
      recentPurchaseInvoices: recentPurchasesWithSuppliers,
      currency: company.currency,
    };
  },
});
