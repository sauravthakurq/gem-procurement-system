/**
 * GeM Procurement System - TypeScript Types
 */

export interface DashboardStats {
  total_tenders: number;
  active_tenders: number;
  total_vendors: number;
  total_bids: number;
  pending_evaluations: number;
  fraud_alerts: number;
  compliance_issues: number;
  total_procurement_value: number;
  active_reverse_auctions: number;
  agents_active: number;
}

export interface Tender {
  id: string;
  tender_number: string;
  title: string;
  description?: string;
  category?: string;
  estimated_value?: number;
  status: string;
  compliance_score?: number;
  created_at: string;
}

export interface Vendor {
  id: string;
  gem_seller_id: string;
  company_name: string;
  risk_level: string;
  risk_score?: number;
  is_blacklisted: boolean;
  city?: string;
  state?: string;
}

export interface Bid {
  id: string;
  bid_number: string;
  tender_id: string;
  vendor_id?: string;
  bid_amount: number;
  technical_score?: number;
  financial_score?: number;
  overall_score?: number;
  status: string;
  fraud_flags: any[];
}

export interface AuditEntry {
  id: string;
  action: string;
  resource_type: string;
  actor_name?: string;
  timestamp: string;
  details: Record<string, any>;
}

export interface AgentInfo {
  name: string;
  alias: string;
  status: string;
  description: string;
}
