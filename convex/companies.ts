import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function getLoggedInUser(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Not authenticated");
  }
  return userId;
}

export const createCompany = mutation({
  args: {
    name: v.string(),
    crNumber: v.string(),
    vatNumber: v.string(),
    address: v.string(),
    city: v.string(),
    country: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getLoggedInUser(ctx);
    
    // Check if user already has a company
    const existingCompany = await ctx.db
      .query("companies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    
    if (existingCompany) {
      throw new Error("User already has a company profile");
    }

    const companyId = await ctx.db.insert("companies", {
      userId,
      name: args.name,
      crNumber: args.crNumber,
      vatNumber: args.vatNumber,
      address: args.address,
      city: args.city,
      country: args.country,
      phone: args.phone,
      email: args.email,
      currency: "SAR",
      vatRate: 15,
      isActive: true,
    });

    return companyId;
  },
});

export const getUserCompany = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const company = await ctx.db
      .query("companies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return company;
  },
});

export const updateCompany = mutation({
  args: {
    companyId: v.id("companies"),
    name: v.string(),
    crNumber: v.string(),
    vatNumber: v.string(),
    address: v.string(),
    city: v.string(),
    country: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    currency: v.string(),
    vatRate: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getLoggedInUser(ctx);
    
    const company = await ctx.db.get(args.companyId);
    if (!company || company.userId !== userId) {
      throw new Error("Company not found or access denied");
    }

    await ctx.db.patch(args.companyId, {
      name: args.name,
      crNumber: args.crNumber,
      vatNumber: args.vatNumber,
      address: args.address,
      city: args.city,
      country: args.country,
      phone: args.phone,
      email: args.email,
      currency: args.currency,
      vatRate: args.vatRate,
    });

    return args.companyId;
  },
});

export const uploadLogo = mutation({
  args: { companyId: v.id("companies"), logoId: v.id("_storage") },
  handler: async (ctx, args) => {
    const userId = await getLoggedInUser(ctx);
    
    const company = await ctx.db.get(args.companyId);
    if (!company || company.userId !== userId) {
      throw new Error("Company not found or access denied");
    }

    await ctx.db.patch(args.companyId, {
      logoId: args.logoId,
    });

    return args.companyId;
  },
});

export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    await getLoggedInUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});
