-- ============================================
-- GeM Procurement System - Database Schema
-- PostgreSQL 16 | Append-only audit log
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- ENUM TYPES
-- ============================================

CREATE TYPE tender_status AS ENUM (
    'draft', 'published', 'bidding_open', 'bidding_closed',
    'evaluation', 'awarded', 'cancelled', 'completed'
);

CREATE TYPE bid_status AS ENUM (
    'submitted', 'under_review', 'evaluated', 'shortlisted',
    'accepted', 'rejected', 'withdrawn'
);

CREATE TYPE vendor_risk_level AS ENUM (
    'low', 'medium', 'high', 'critical', 'blacklisted'
);

CREATE TYPE agent_type AS ENUM (
    'tender_drafter', 'vendor_scanner', 'bid_evaluator',
    'fraud_detector', 'fair_price_ai', 'compliance_auditor',
    'ra_monitor', 'audit_engine'
);

CREATE TYPE audit_action AS ENUM (
    'create', 'update', 'evaluate', 'approve', 'reject',
    'flag', 'escalate', 'complete', 'cancel', 'system_check'
);

CREATE TYPE user_role AS ENUM (
    'procurement_officer', 'approving_authority', 'admin',
    'auditor', 'viewer'
);

-- ============================================
-- USERS TABLE
-- ============================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'viewer',
    department VARCHAR(200),
    designation VARCHAR(200),
    phone VARCHAR(20),
    telegram_chat_id BIGINT,
    whatsapp_number VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TENDERS TABLE
-- ============================================

CREATE TABLE tenders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tender_number VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    category VARCHAR(200),
    sub_category VARCHAR(200),
    estimated_value DECIMAL(15, 2),
    currency VARCHAR(3) DEFAULT 'INR',
    quantity INTEGER,
    unit VARCHAR(50),
    specifications JSONB DEFAULT '{}',
    terms_conditions TEXT,
    delivery_location VARCHAR(500),
    delivery_days INTEGER,
    bid_start_date TIMESTAMPTZ,
    bid_end_date TIMESTAMPTZ,
    status tender_status DEFAULT 'draft',
    created_by UUID REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    ai_draft_data JSONB DEFAULT '{}',
    compliance_score DECIMAL(5, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- VENDORS TABLE
-- ============================================

CREATE TABLE vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    gem_seller_id VARCHAR(100) UNIQUE NOT NULL,
    company_name VARCHAR(500) NOT NULL,
    contact_person VARCHAR(200),
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),
    gstin VARCHAR(20),
    pan_number VARCHAR(20),
    msme_registration VARCHAR(50),
    msme_category VARCHAR(50),
    turnover_last_3_years JSONB DEFAULT '[]',
    registration_date DATE,
    categories JSONB DEFAULT '[]',
    risk_level vendor_risk_level DEFAULT 'medium',
    risk_score DECIMAL(5, 2),
    background_check JSONB DEFAULT '{}',
    is_blacklisted BOOLEAN DEFAULT FALSE,
    blacklist_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- BIDS TABLE
-- ============================================

CREATE TABLE bids (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bid_number VARCHAR(100) UNIQUE NOT NULL,
    tender_id UUID REFERENCES tenders(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES vendors(id),
    bid_amount DECIMAL(15, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    technical_score DECIMAL(5, 2),
    financial_score DECIMAL(5, 2),
    overall_score DECIMAL(5, 2),
    unit_price DECIMAL(15, 2),
    delivery_days INTEGER,
    warranty_months INTEGER,
    documents JSONB DEFAULT '[]',
    evaluation_data JSONB DEFAULT '{}',
    fraud_flags JSONB DEFAULT '[]',
    price_analysis JSONB DEFAULT '{}',
    status bid_status DEFAULT 'submitted',
    evaluated_by UUID REFERENCES users(id),
    evaluated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- REVERSE AUCTIONS TABLE
-- ============================================

CREATE TABLE reverse_auctions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auction_number VARCHAR(100) UNIQUE NOT NULL,
    tender_id UUID REFERENCES tenders(id),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    reserve_price DECIMAL(15, 2),
    current_lowest_bid DECIMAL(15, 2),
    bid_decrement_min DECIMAL(15, 2),
    total_rounds INTEGER DEFAULT 0,
    participating_vendors JSONB DEFAULT '[]',
    bid_history JSONB DEFAULT '[]',
    anomalies_detected JSONB DEFAULT '[]',
    status VARCHAR(50) DEFAULT 'scheduled',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AGENT DECISIONS TABLE
-- ============================================

CREATE TABLE agent_decisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_type agent_type NOT NULL,
    reference_id UUID NOT NULL,
    reference_type VARCHAR(50) NOT NULL,
    decision_data JSONB NOT NULL DEFAULT '{}',
    confidence_score DECIMAL(5, 2),
    ai_model_used VARCHAR(100),
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    processing_time_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- IMMUTABLE AUDIT LOG (Append-Only)
-- ============================================
-- This table has NO UPDATE or DELETE permissions.
-- Every government decision is permanently recorded.

CREATE TABLE audit_log (
    id BIGSERIAL PRIMARY KEY,
    event_id UUID DEFAULT uuid_generate_v4() UNIQUE NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    actor_id UUID REFERENCES users(id),
    actor_name VARCHAR(200),
    actor_role user_role,
    action audit_action NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID NOT NULL,
    agent_type agent_type,
    details JSONB NOT NULL DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    checksum VARCHAR(64) NOT NULL,
    previous_checksum VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Prevent any UPDATE or DELETE on audit_log
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log is immutable. UPDATE and DELETE operations are not allowed.';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_no_update
    BEFORE UPDATE ON audit_log
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

CREATE TRIGGER audit_log_no_delete
    BEFORE DELETE ON audit_log
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    channel VARCHAR(20) NOT NULL DEFAULT 'dashboard',
    title VARCHAR(500) NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    read_at TIMESTAMPTZ
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_tenders_status ON tenders(status);
CREATE INDEX idx_tenders_created_by ON tenders(created_by);
CREATE INDEX idx_tenders_created_at ON tenders(created_at DESC);

CREATE INDEX idx_bids_tender_id ON bids(tender_id);
CREATE INDEX idx_bids_vendor_id ON bids(vendor_id);
CREATE INDEX idx_bids_status ON bids(status);

CREATE INDEX idx_vendors_risk_level ON vendors(risk_level);
CREATE INDEX idx_vendors_gem_seller_id ON vendors(gem_seller_id);

CREATE INDEX idx_audit_log_timestamp ON audit_log(timestamp DESC);
CREATE INDEX idx_audit_log_actor ON audit_log(actor_id);
CREATE INDEX idx_audit_log_resource ON audit_log(resource_type, resource_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);
CREATE INDEX idx_audit_log_agent ON audit_log(agent_type);

CREATE INDEX idx_agent_decisions_agent ON agent_decisions(agent_type);
CREATE INDEX idx_agent_decisions_ref ON agent_decisions(reference_id);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

-- ============================================
-- REVIEW QUEUE TABLE (Manual Review for AI-flagged items)
-- ============================================
-- No silent rejections. Every item AI can't process confidently comes here.

CREATE TABLE review_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID NOT NULL,
    document_filename VARCHAR(500) NOT NULL,
    document_path VARCHAR(1000) NOT NULL,
    document_type VARCHAR(100),
    ai_extracted_text TEXT,
    ai_structured_data JSONB DEFAULT '{}',
    ai_confidence FLOAT,
    ai_reasoning TEXT,
    ai_quality_issues JSONB DEFAULT '[]',
    ai_model_used VARCHAR(100),
    source_agent agent_type,
    status VARCHAR(30) DEFAULT 'pending',
    priority VARCHAR(20) DEFAULT 'normal',
    reviewed_by UUID REFERENCES users(id),
    review_decision VARCHAR(50),
    review_notes TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_review_queue_status ON review_queue(status);
CREATE INDEX idx_review_queue_priority ON review_queue(priority DESC, created_at DESC);
CREATE INDEX idx_review_queue_resource ON review_queue(resource_type, resource_id);

-- ============================================
-- DEFAULT ADMIN USER (change password immediately)
-- ============================================

INSERT INTO users (employee_id, full_name, email, password_hash, role, department, designation)
VALUES (
    'ADMIN001',
    'System Administrator',
    'admin@gem-procurement.gov.in',
    '$2b$12$LJ3m4ys3Yz5KXYqYQe5Yj.mNwGA/Fm.G/z5KXYqYQe5Yj.mNwGA',
    'admin',
    'IT Department',
    'System Administrator'
);
