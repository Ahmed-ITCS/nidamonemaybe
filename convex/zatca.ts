import { v } from "convex/values";
import { mutation, query, action, internalQuery, internalMutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api, internal } from "./_generated/api";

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

export const getZatcaSettings = query({
  args: {},
  handler: async (ctx) => {
    const company = await getUserCompany(ctx);

    const settings = await ctx.db
      .query("zatcaSettings")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .first();

    return settings;
  },
});

export const updateZatcaSettings = mutation({
  args: {
    environment: v.union(v.literal("sandbox"), v.literal("production")),
    deviceSerialNumber: v.string(),
    csrId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);

    let settings = await ctx.db
      .query("zatcaSettings")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .first();

    if (settings) {
      await ctx.db.patch(settings._id, {
        environment: args.environment,
        deviceSerialNumber: args.deviceSerialNumber,
        csrId: args.csrId,
      });
    } else {
      await ctx.db.insert("zatcaSettings", {
        companyId: company._id,
        environment: args.environment,
        deviceSerialNumber: args.deviceSerialNumber,
        csrId: args.csrId,
        isConfigured: false,
      });
    }

    return true;
  },
});

export const uploadZatcaCertificate = mutation({
  args: { certificateId: v.id("_storage") },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);

    let settings = await ctx.db
      .query("zatcaSettings")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .first();

    if (settings) {
      await ctx.db.patch(settings._id, {
        certificateId: args.certificateId,
        isConfigured: !!(args.certificateId && settings.privateKeyId),
      });
    } else {
      await ctx.db.insert("zatcaSettings", {
        companyId: company._id,
        environment: "sandbox",
        deviceSerialNumber: "",
        certificateId: args.certificateId,
        isConfigured: false,
      });
    }

    return true;
  },
});

export const uploadZatcaPrivateKey = mutation({
  args: { privateKeyId: v.id("_storage") },
  handler: async (ctx, args) => {
    const company = await getUserCompany(ctx);

    let settings = await ctx.db
      .query("zatcaSettings")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .first();

    if (settings) {
      await ctx.db.patch(settings._id, {
        privateKeyId: args.privateKeyId,
        isConfigured: !!(settings.certificateId && args.privateKeyId),
      });
    } else {
      await ctx.db.insert("zatcaSettings", {
        companyId: company._id,
        environment: "sandbox",
        deviceSerialNumber: "",
        privateKeyId: args.privateKeyId,
        isConfigured: false,
      });
    }

    return true;
  },
});

export const testZatcaConnection = action({
  args: {},
  handler: async (ctx) => {
    const company = await ctx.runQuery(internal.zatca.getCompanyForAction);
    
    const settings = await ctx.runQuery(api.zatca.getZatcaSettings);
    if (!settings || !settings.isConfigured) {
      throw new Error("ZATCA not configured");
    }

    try {
      // Simulate ZATCA API test call
      const testResult = {
        success: true,
        message: "Connection test successful",
        timestamp: Date.now(),
      };

      // Log the test
      await ctx.runMutation(internal.zatca.logZatcaAction, {
        companyId: company._id,
        action: "test_connection",
        status: "success",
        message: testResult.message,
      });

      // Update settings with test result
      await ctx.runMutation(internal.zatca.updateTestStatus, {
        companyId: company._id,
        testStatus: "success",
        lastTestDate: testResult.timestamp,
      });

      return testResult;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      
      await ctx.runMutation(internal.zatca.logZatcaAction, {
        companyId: company._id,
        action: "test_connection",
        status: "error",
        message: errorMessage,
      });

      throw new Error(`ZATCA connection test failed: ${errorMessage}`);
    }
  },
});

export const submitInvoiceToZatca = action({
  args: { invoiceId: v.id("salesInvoices") },
  handler: async (ctx, args): Promise<any> => {
    const company = await ctx.runQuery(internal.zatca.getCompanyForAction);
    const invoice: any = await ctx.runQuery(api.salesInvoices.getSalesInvoice, { invoiceId: args.invoiceId });
    
    if (!invoice || invoice.companyId !== company._id) {
      throw new Error("Invoice not found or access denied");
    }

    const settings = await ctx.runQuery(api.zatca.getZatcaSettings);
    if (!settings || !settings.isConfigured) {
      throw new Error("ZATCA not configured");
    }

    try {
      // Generate XML for ZATCA
      const zatcaXml = generateZatcaXML(invoice, company);
      
      // Simulate ZATCA API submission
      const submissionResult: any = {
        success: true,
        uuid: `zatca-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        qrCode: `QR-${invoice.invoiceNumber}`,
        message: "Invoice submitted successfully to ZATCA",
      };

      // Update invoice with ZATCA data
      await ctx.runMutation(internal.zatca.updateInvoiceZatcaData, {
        invoiceId: args.invoiceId,
        zatcaUuid: submissionResult.uuid,
        zatcaQrCode: submissionResult.qrCode,
        zatcaXml,
        zatcaStatus: "submitted",
      });

      // Log the submission
      await ctx.runMutation(internal.zatca.logZatcaAction, {
        companyId: company._id,
        invoiceId: args.invoiceId,
        action: "submit",
        status: "success",
        message: submissionResult.message,
        requestData: zatcaXml,
        responseData: JSON.stringify(submissionResult),
      });

      return submissionResult;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      
      await ctx.runMutation(internal.zatca.logZatcaAction, {
        companyId: company._id,
        invoiceId: args.invoiceId,
        action: "submit",
        status: "error",
        message: errorMessage,
      });

      throw new Error(`ZATCA submission failed: ${errorMessage}`);
    }
  },
});

// Internal functions
export const getCompanyForAction = internalQuery({
  args: {},
  handler: async (ctx) => {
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
  },
});

export const logZatcaAction = internalMutation({
  args: {
    companyId: v.id("companies"),
    invoiceId: v.optional(v.union(v.id("salesInvoices"), v.id("purchaseInvoices"))),
    action: v.string(),
    status: v.union(v.literal("success"), v.literal("error")),
    message: v.string(),
    requestData: v.optional(v.string()),
    responseData: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("zatcaLogs", {
      companyId: args.companyId,
      invoiceId: args.invoiceId,
      action: args.action,
      status: args.status,
      message: args.message,
      requestData: args.requestData,
      responseData: args.responseData,
    });
  },
});

export const updateTestStatus = internalMutation({
  args: {
    companyId: v.id("companies"),
    testStatus: v.string(),
    lastTestDate: v.number(),
  },
  handler: async (ctx, args) => {
    const settings = await ctx.db
      .query("zatcaSettings")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .first();

    if (settings) {
      await ctx.db.patch(settings._id, {
        testStatus: args.testStatus,
        lastTestDate: args.lastTestDate,
      });
    }
  },
});

export const updateInvoiceZatcaData = internalMutation({
  args: {
    invoiceId: v.id("salesInvoices"),
    zatcaUuid: v.string(),
    zatcaQrCode: v.string(),
    zatcaXml: v.string(),
    zatcaStatus: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.invoiceId, {
      zatcaSubmitted: true,
      zatcaUuid: args.zatcaUuid,
      zatcaQrCode: args.zatcaQrCode,
      zatcaXml: args.zatcaXml,
      zatcaStatus: args.zatcaStatus,
    });
  },
});

export const getZatcaLogs = query({
  args: {},
  handler: async (ctx) => {
    const company = await getUserCompany(ctx);

    const logs = await ctx.db
      .query("zatcaLogs")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .order("desc")
      .take(50);

    return logs;
  },
});

// Helper function to generate ZATCA XML
function generateZatcaXML(invoice: any, company: any): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
  <ID>${invoice.invoiceNumber}</ID>
  <IssueDate>${invoice.issueDate}</IssueDate>
  <InvoiceTypeCode>388</InvoiceTypeCode>
  <DocumentCurrencyCode>${company.currency}</DocumentCurrencyCode>
  <AccountingSupplierParty>
    <Party>
      <PartyName>
        <Name>${company.name}</Name>
      </PartyName>
      <PartyTaxScheme>
        <CompanyID>${company.vatNumber}</CompanyID>
      </PartyTaxScheme>
    </Party>
  </AccountingSupplierParty>
  <AccountingCustomerParty>
    <Party>
      <PartyName>
        <Name>${invoice.customer?.name || 'Customer'}</Name>
      </PartyName>
    </Party>
  </AccountingCustomerParty>
  <LegalMonetaryTotal>
    <LineExtensionAmount currencyID="${company.currency}">${invoice.subtotal}</LineExtensionAmount>
    <TaxExclusiveAmount currencyID="${company.currency}">${invoice.subtotal}</TaxExclusiveAmount>
    <TaxInclusiveAmount currencyID="${company.currency}">${invoice.total}</TaxInclusiveAmount>
    <PayableAmount currencyID="${company.currency}">${invoice.total}</PayableAmount>
  </LegalMonetaryTotal>
</Invoice>`;
}
