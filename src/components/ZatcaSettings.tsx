import { useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function ZatcaSettings() {
  const settings = useQuery(api.zatca.getZatcaSettings);
  const logs = useQuery(api.zatca.getZatcaLogs);
  const [activeTab, setActiveTab] = useState("settings");

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">ZATCA E-Invoicing</h2>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab("settings")}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === "settings"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Settings
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === "logs"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Logs
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "settings" && <ZatcaSettingsTab settings={settings} />}
      {activeTab === "logs" && <ZatcaLogsTab logs={logs || []} />}
    </div>
  );
}

function ZatcaSettingsTab({ settings }: { settings: any }) {
  const [formData, setFormData] = useState({
    environment: settings?.environment || "sandbox",
    deviceSerialNumber: settings?.deviceSerialNumber || "",
    csrId: settings?.csrId || "",
  });

  const updateSettings = useMutation(api.zatca.updateZatcaSettings);
  const uploadCertificate = useMutation(api.zatca.uploadZatcaCertificate);
  const uploadPrivateKey = useMutation(api.zatca.uploadZatcaPrivateKey);
  const generateUploadUrl = useMutation(api.companies.generateUploadUrl);
  const testConnection = useAction(api.zatca.testZatcaConnection);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await updateSettings(formData);
      toast.success("ZATCA settings updated successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update settings");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (file: File, type: "certificate" | "privateKey") => {
    try {
      const uploadUrl = await generateUploadUrl();
      
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!result.ok) {
        throw new Error("Upload failed");
      }

      const { storageId } = await result.json();

      if (type === "certificate") {
        await uploadCertificate({ certificateId: storageId });
        toast.success("Certificate uploaded successfully!");
      } else {
        await uploadPrivateKey({ privateKeyId: storageId });
        toast.success("Private key uploaded successfully!");
      }
    } catch (error) {
      toast.error(`Failed to upload ${type}`);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const result = await testConnection();
      toast.success("ZATCA connection test successful!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Connection test failed");
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Configuration Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Configuration Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center">
            <div
              className={`w-3 h-3 rounded-full mr-2 ${
                settings?.isConfigured ? "bg-green-500" : "bg-red-500"
              }`}
            />
            <span className="text-sm">
              {settings?.isConfigured ? "Configured" : "Not Configured"}
            </span>
          </div>
          <div className="flex items-center">
            <div
              className={`w-3 h-3 rounded-full mr-2 ${
                settings?.certificateId ? "bg-green-500" : "bg-red-500"
              }`}
            />
            <span className="text-sm">
              {settings?.certificateId ? "Certificate Uploaded" : "No Certificate"}
            </span>
          </div>
          <div className="flex items-center">
            <div
              className={`w-3 h-3 rounded-full mr-2 ${
                settings?.privateKeyId ? "bg-green-500" : "bg-red-500"
              }`}
            />
            <span className="text-sm">
              {settings?.privateKeyId ? "Private Key Uploaded" : "No Private Key"}
            </span>
          </div>
        </div>
        {settings?.lastTestDate && (
          <p className="text-sm text-gray-600 mt-2">
            Last test: {new Date(settings.lastTestDate).toLocaleString()} - {settings.testStatus}
          </p>
        )}
      </div>

      {/* Settings Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">ZATCA Configuration</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Environment
            </label>
            <select
              value={formData.environment}
              onChange={(e) =>
                setFormData({ ...formData, environment: e.target.value as any })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="sandbox">Sandbox</option>
              <option value="production">Production</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Device Serial Number
            </label>
            <input
              type="text"
              value={formData.deviceSerialNumber}
              onChange={(e) =>
                setFormData({ ...formData, deviceSerialNumber: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter device serial number"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              CSR ID (Optional)
            </label>
            <input
              type="text"
              value={formData.csrId}
              onChange={(e) =>
                setFormData({ ...formData, csrId: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Certificate Signing Request ID"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Settings"}
          </button>
        </form>
      </div>

      {/* File Uploads */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Certificates & Keys</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Certificate File
            </label>
            <input
              type="file"
              accept=".pem,.crt,.cer"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file, "certificate");
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Private Key File
            </label>
            <input
              type="file"
              accept=".pem,.key"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file, "privateKey");
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Test Connection */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Connection Test</h3>
        <p className="text-sm text-gray-600 mb-4">
          Test your ZATCA configuration to ensure it's working properly.
        </p>
        <button
          onClick={handleTestConnection}
          disabled={isTesting || !settings?.isConfigured}
          className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50"
        >
          {isTesting ? "Testing..." : "Test Connection"}
        </button>
      </div>
    </div>
  );
}

function ZatcaLogsTab({ logs }: { logs: any[] }) {
  if (!logs) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Date
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Action
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Message
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {logs.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                No logs found.
              </td>
            </tr>
          ) : (
            logs.map((log) => (
              <tr key={log._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(log._creationTime).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {log.action}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      log.status === "success"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {log.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {log.message}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
