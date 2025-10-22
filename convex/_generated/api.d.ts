/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as auth from "../auth.js";
import type * as companies from "../companies.js";
import type * as customers from "../customers.js";
import type * as dashboard from "../dashboard.js";
import type * as http from "../http.js";
import type * as purchaseInvoices from "../purchaseInvoices.js";
import type * as router from "../router.js";
import type * as salesInvoices from "../salesInvoices.js";
import type * as suppliers from "../suppliers.js";
import type * as zatca from "../zatca.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  companies: typeof companies;
  customers: typeof customers;
  dashboard: typeof dashboard;
  http: typeof http;
  purchaseInvoices: typeof purchaseInvoices;
  router: typeof router;
  salesInvoices: typeof salesInvoices;
  suppliers: typeof suppliers;
  zatca: typeof zatca;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
