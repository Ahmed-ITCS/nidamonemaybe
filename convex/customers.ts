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

export const createCustomer = mutation({
  args: {
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    vatNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);

    const customerId = await ctx.db.insert("customers", {
      companyId: company._id,
      name: args.name,
      email: args.email,
      phone: args.phone,
      address: args.address,
      vatNumber: args.vatNumber,
      isActive: true,
    });

    return customerId;
  },
});

export const listCustomers = query({
  args: {},
  handler: async (ctx) => {
    const company = await getUserCompany(ctx);

    const customers = await ctx.db
      .query("customers")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    return customers;
  },
});

export const updateCustomer = mutation({
  args: {
    customerId: v.id("customers"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    vatNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);
    
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.companyId !== company._id) {
      throw new Error("Customer not found or access denied");
    }

    await ctx.db.patch(args.customerId, {
      name: args.name,
      email: args.email,
      phone: args.phone,
      address: args.address,
      vatNumber: args.vatNumber,
    });

    return args.customerId;
  },
});

export const deleteCustomer = mutation({
  args: { customerId: v.id("customers") },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);
    
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.companyId !== company._id) {
      throw new Error("Customer not found or access denied");
    }

    await ctx.db.patch(args.customerId, { isActive: false });
    return args.customerId;
  },
});
