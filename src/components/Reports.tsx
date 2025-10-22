import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function Reports() {
  const stats = useQuery(api.dashboard.getDashboardStats);
  const [reportType, setReportType] = useState("sales");
  const [dateRange, setDateRange] = useState("monthly");

  if (!stats) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-SA', {
      style: 'currency',
      currency: stats.currency,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Reports</h2>
        <div className="flex space-x-4">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="sales">Sales Report</option>
            <option value="purchases">Purchase Report</option>
            <option value="vat">VAT Report</option>
          </select>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
          <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
            Export CSV
          </button>
          <button className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors">
            Export PDF
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Sales</h3>
          <p className="text-3xl font-bold text-green-600">
            {formatCurrency(stats.totalSales)}
          </p>
          <p className="text-sm text-gray-500 mt-1">All time</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Purchases</h3>
          <p className="text-3xl font-bold text-blue-600">
            {formatCurrency(stats.totalPurchases)}
          </p>
          <p className="text-sm text-gray-500 mt-1">All time</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">VAT Summary</h3>
          <p className="text-3xl font-bold text-purple-600">
            {formatCurrency(stats.totalVAT)}
          </p>
          <p className="text-sm text-gray-500 mt-1">Net VAT payable</p>
        </div>
      </div>

      {/* Report Content */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">
            {reportType === "sales" && "Sales Report"}
            {reportType === "purchases" && "Purchase Report"}
            {reportType === "vat" && "VAT Report"}
          </h3>
        </div>

        <div className="p-6">
          {reportType === "sales" && <SalesReport stats={stats} />}
          {reportType === "purchases" && <PurchaseReport stats={stats} />}
          {reportType === "vat" && <VATReport stats={stats} />}
        </div>
      </div>
    </div>
  );
}

function SalesReport({ stats }: { stats: any }) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-SA', {
      style: 'currency',
      currency: stats.currency,
    }).format(amount);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="font-medium text-gray-900">Monthly Sales</h4>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(stats.monthlySales)}
          </p>
        </div>
        <div>
          <h4 className="font-medium text-gray-900">Total Sales</h4>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(stats.totalSales)}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <h4 className="font-medium text-gray-900 mb-3">Recent Sales Invoices</h4>
        <div className="space-y-2">
          {stats.recentSalesInvoices.map((invoice: any) => (
            <div key={invoice._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <div>
                <p className="font-medium">{invoice.invoiceNumber}</p>
                <p className="text-sm text-gray-600">{invoice.customerName}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatCurrency(invoice.total)}</p>
                <p className="text-sm text-gray-600">{new Date(invoice.issueDate).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PurchaseReport({ stats }: { stats: any }) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-SA', {
      style: 'currency',
      currency: stats.currency,
    }).format(amount);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="font-medium text-gray-900">Monthly Purchases</h4>
          <p className="text-2xl font-bold text-blue-600">
            {formatCurrency(stats.monthlyPurchases)}
          </p>
        </div>
        <div>
          <h4 className="font-medium text-gray-900">Total Purchases</h4>
          <p className="text-2xl font-bold text-blue-600">
            {formatCurrency(stats.totalPurchases)}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <h4 className="font-medium text-gray-900 mb-3">Recent Purchase Invoices</h4>
        <div className="space-y-2">
          {stats.recentPurchaseInvoices.map((invoice: any) => (
            <div key={invoice._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <div>
                <p className="font-medium">{invoice.invoiceNumber}</p>
                <p className="text-sm text-gray-600">{invoice.supplierName}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatCurrency(invoice.total)}</p>
                <p className="text-sm text-gray-600">{new Date(invoice.issueDate).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function VATReport({ stats }: { stats: any }) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-SA', {
      style: 'currency',
      currency: stats.currency,
    }).format(amount);
  };

  // Calculate VAT breakdown
  const salesVAT = stats.totalSales * 0.15 / 1.15; // Assuming 15% VAT included in sales
  const purchaseVAT = stats.totalPurchases * 0.15 / 1.15; // Assuming 15% VAT included in purchases
  const netVAT = salesVAT - purchaseVAT;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-green-50 p-4 rounded-lg">
          <h4 className="font-medium text-green-900">VAT on Sales</h4>
          <p className="text-xl font-bold text-green-600">
            {formatCurrency(salesVAT)}
          </p>
          <p className="text-sm text-green-700">Output VAT</p>
        </div>

        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-medium text-blue-900">VAT on Purchases</h4>
          <p className="text-xl font-bold text-blue-600">
            {formatCurrency(purchaseVAT)}
          </p>
          <p className="text-sm text-blue-700">Input VAT</p>
        </div>

        <div className="bg-purple-50 p-4 rounded-lg">
          <h4 className="font-medium text-purple-900">Net VAT</h4>
          <p className="text-xl font-bold text-purple-600">
            {formatCurrency(netVAT)}
          </p>
          <p className="text-sm text-purple-700">
            {netVAT >= 0 ? "Payable" : "Refundable"}
          </p>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-medium text-yellow-900 mb-2">VAT Summary</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Total Sales (including VAT):</span>
            <span className="font-medium">{formatCurrency(stats.totalSales)}</span>
          </div>
          <div className="flex justify-between">
            <span>VAT on Sales (15%):</span>
            <span className="font-medium">{formatCurrency(salesVAT)}</span>
          </div>
          <div className="flex justify-between">
            <span>Total Purchases (including VAT):</span>
            <span className="font-medium">{formatCurrency(stats.totalPurchases)}</span>
          </div>
          <div className="flex justify-between">
            <span>VAT on Purchases (15%):</span>
            <span className="font-medium">{formatCurrency(purchaseVAT)}</span>
          </div>
          <hr className="border-yellow-300" />
          <div className="flex justify-between font-bold">
            <span>Net VAT {netVAT >= 0 ? "Payable" : "Refundable"}:</span>
            <span>{formatCurrency(Math.abs(netVAT))}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
