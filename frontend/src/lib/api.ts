/**
 * GeM Procurement System - API Client
 * Typed fetch wrapper for backend communication.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface APIResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
  timestamp: string;
}

export interface PaginatedData<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
}

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<APIResponse<T>> {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API Error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// Dashboard
export const getDashboardStats = () => fetchAPI("/dashboard/stats");
export const getRecentActivity = (limit = 10) =>
  fetchAPI(`/dashboard/recent-activity?limit=${limit}`);

// Tenders
export const getTenders = (page = 1, status?: string) => {
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  return fetchAPI(`/tenders/?${params}`);
};
export const createTender = (data: any) =>
  fetchAPI("/tenders/", { method: "POST", body: JSON.stringify(data) });
export const draftTender = (data: any) =>
  fetchAPI("/tenders/draft", { method: "POST", body: JSON.stringify(data) });

// Vendors
export const getVendors = (page = 1, riskLevel?: string) => {
  const params = new URLSearchParams({ page: String(page) });
  if (riskLevel) params.set("risk_level", riskLevel);
  return fetchAPI(`/vendors/?${params}`);
};
export const scanVendor = (vendorId: string) =>
  fetchAPI("/vendors/scan", {
    method: "POST",
    body: JSON.stringify({ vendor_id: vendorId, check_types: ["financial", "legal", "compliance"] }),
  });

// Bids
export const getBids = (page = 1, tenderId?: string) => {
  const params = new URLSearchParams({ page: String(page) });
  if (tenderId) params.set("tender_id", tenderId);
  return fetchAPI(`/bids/?${params}`);
};
export const evaluateBid = (bidId: string) =>
  fetchAPI("/bids/evaluate", {
    method: "POST",
    body: JSON.stringify({ bid_id: bidId, include_fraud_check: true, include_price_analysis: true }),
  });

// Agents
export const getAgentStatus = () => fetchAPI("/agents/status");
export const invokeAgent = (agentName: string, payload: any) =>
  fetchAPI("/agents/invoke", {
    method: "POST",
    body: JSON.stringify({ agent_name: agentName, action: "execute", payload }),
  });

// Audit
export const getAuditLogs = (page = 1) => fetchAPI(`/audit/?page=${page}`);
export const verifyAuditChain = () => fetchAPI("/audit/verify");
