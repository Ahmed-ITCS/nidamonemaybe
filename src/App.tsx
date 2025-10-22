import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { Dashboard } from "./components/Dashboard";
import { CompanySetup } from "./components/CompanySetup";
import { Sidebar } from "./components/Sidebar";
import { SalesInvoices } from "./components/SalesInvoices";
import { PurchaseInvoices } from "./components/PurchaseInvoices";
import { Customers } from "./components/Customers";
import { Suppliers } from "./components/Suppliers";
import { ZatcaSettings } from "./components/ZatcaSettings";
import { Reports } from "./components/Reports";
import { Settings } from "./components/Settings";
import { useState } from "react";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Authenticated>
        <AuthenticatedApp />
      </Authenticated>
      <Unauthenticated>
        <UnauthenticatedApp />
      </Unauthenticated>
      <Toaster />
    </div>
  );
}

function AuthenticatedApp() {
  const company = useQuery(api.companies.getUserCompany);
  const [currentPage, setCurrentPage] = useState("dashboard");

  if (company === undefined) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!company) {
    return <CompanySetup />;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm border-b">
          <div className="flex justify-between items-center px-6 py-4">
            <h1 className="text-2xl font-semibold text-gray-900">
              {getPageTitle(currentPage)}
            </h1>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">{company.name}</span>
              <SignOutButton />
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          <PageContent currentPage={currentPage} />
        </main>
      </div>
    </div>
  );
}

function UnauthenticatedApp() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <h2 className="text-xl font-semibold text-blue-600">NidamOne</h2>
      </header>
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Professional Accounting Software
            </h1>
            <p className="text-xl text-gray-600">
              Complete invoicing, ZATCA compliance, and financial reporting
            </p>
          </div>
          <SignInForm />
        </div>
      </main>
    </div>
  );
}

function getPageTitle(page: string): string {
  const titles: Record<string, string> = {
    dashboard: "Dashboard",
    sales: "Sales Invoices",
    purchases: "Purchase Invoices",
    customers: "Customers",
    suppliers: "Suppliers",
    zatca: "ZATCA E-Invoicing",
    reports: "Reports",
    settings: "Settings",
  };
  return titles[page] || "Dashboard";
}

function PageContent({ currentPage }: { currentPage: string }) {
  switch (currentPage) {
    case "dashboard":
      return <Dashboard />;
    case "sales":
      return <SalesInvoices />;
    case "purchases":
      return <PurchaseInvoices />;
    case "customers":
      return <Customers />;
    case "suppliers":
      return <Suppliers />;
    case "zatca":
      return <ZatcaSettings />;
    case "reports":
      return <Reports />;
    case "settings":
      return <Settings />;
    default:
      return <Dashboard />;
  }
}
