"use client";
import React from 'react';

const docStyles = {
  page: {
    background: "#fff",
    width: "100%",
    maxWidth: "860px",
    margin: "0 auto",
    padding: "3rem 3.5rem",
    boxShadow: "none",
    fontFamily: "'Times New Roman', 'Georgia', serif",
    color: "#111",
    lineHeight: "1.75",
    fontSize: "1.05rem",
    position: "relative" as const,
  },
  header: {
    textAlign: "center" as const,
    marginBottom: "2rem",
    paddingBottom: "1.25rem",
    borderBottom: "3px double #000",
  },
  govTitle: {
    fontSize: "1.5rem",
    fontWeight: "bold" as const,
    margin: "0 0 0.25rem 0",
    textTransform: "uppercase" as const,
    letterSpacing: "2px",
  },
  ministry: {
    fontSize: "1.15rem",
    fontWeight: "bold" as const,
    margin: "0 0 0.25rem 0",
  },
  dept: {
    fontSize: "1rem",
    margin: "0 0 1rem 0",
    color: "#222",
  },
  nitTitle: {
    fontSize: "1.2rem",
    fontWeight: "bold" as const,
    textDecoration: "underline" as const,
    letterSpacing: "1px",
  },
  sectionTitle: {
    fontSize: "1.1rem",
    fontWeight: "bold" as const,
    marginTop: "2rem",
    marginBottom: "0.6rem",
    textTransform: "uppercase" as const,
    borderBottom: "1px solid #ccc",
    paddingBottom: "0.3rem",
  },
  cell: {
    border: "1px solid #222",
    padding: "9px 12px",
    verticalAlign: "top" as const,
  },
  cellBold: {
    border: "1px solid #222",
    padding: "9px 12px",
    fontWeight: "bold" as const,
    background: "#f9f9f9",
    verticalAlign: "top" as const,
  },
  snCell: {
    border: "1px solid #222",
    padding: "9px 12px",
    fontWeight: "bold" as const,
    textAlign: "center" as const,
    width: "5%",
    background: "#f9f9f9",
    verticalAlign: "top" as const,
  },
  para: {
    textIndent: "40px",
    marginBottom: "1rem",
    textAlign: "justify" as const,
  },
  listItem: {
    marginBottom: "0.6rem",
    textAlign: "justify" as const,
  },
};

interface TenderDocumentProps {
  userInput: string;
}

export default function TenderDocument({ userInput }: TenderDocumentProps) {
  const today = new Date();
  const dateStr = today.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const bidEndDate = new Date(Date.now() + 21 * 86400000).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const refNo = `GEM/2026/B/${Math.floor(100000 + Math.random() * 900000)}`;
  const docHash = `sha256:${Array.from({length: 16}, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;

  const briefDesc = userInput.length > 5 ? userInput : "Specialized Hardware, Equipment & Associated Services";
  const shortDesc = briefDesc.length > 120 ? briefDesc.substring(0, 120) + "..." : briefDesc;

  return (
    <div id="tender-document-to-download" style={docStyles.page}>
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * { visibility: hidden !important; }
          #tender-document-to-download, #tender-document-to-download * { visibility: visible !important; }
          #tender-document-to-download {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            height: auto !important;
            margin: 0 !important;
            padding: 20mm !important;
            box-shadow: none !important;
            background: white !important;
            z-index: 9999999 !important;
            visibility: visible !important;
          }
          .no-print { display: none !important; }
        }
      `}} />
      {/* Watermark */}
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%) rotate(-30deg)",
        fontSize: "5rem", fontWeight: "bold", color: "rgba(0,0,0,0.03)",
        textTransform: "uppercase", letterSpacing: "8px",
        pointerEvents: "none", whiteSpace: "nowrap", userSelect: "none",
      }}>
        GeM AI DRAFT
      </div>

      {/* Header */}
      <div style={docStyles.header}>
        <div style={{ marginBottom: "12px" }}>
          <img src="/ashoka.png" alt="Ashoka Emblem" style={{ height: "80px", width: "auto", display: "block", margin: "0 auto" }} />
        </div>
        <h1 style={docStyles.govTitle}>भारत सरकार / Government of India</h1>
        <h2 style={docStyles.ministry}>Ministry of Commerce &amp; Industry</h2>
        <p style={docStyles.dept}>Department of Commerce — Directorate General of Supplies &amp; Disposals (DGS&amp;D)</p>
        <div style={docStyles.nitTitle}>NOTICE INVITING TENDER (NIT)</div>
        <div style={{ fontSize: "0.85rem", color: "#555", marginTop: "0.5rem" }}>
          (Through Government e-Marketplace Portal)
        </div>
      </div>

      {/* Reference & Date */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.5rem" }}>
        <div>
          <div><strong>Tender Reference No:</strong> {refNo}</div>
          <div><strong>Tender Type:</strong> Open Tender (Two-Bid System)</div>
          <div><strong>Form of Contract:</strong> Item Rate / Lump Sum</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div><strong>Date of Issue:</strong> {dateStr}</div>
          <div><strong>Mode:</strong> e-Procurement</div>
          <div><strong>Category:</strong> GeM Bid / RA</div>
        </div>
      </div>

      {/* Preamble */}
      <p style={docStyles.para}>
        For and on behalf of the President of India, the competent authority of the undersigned organization hereby
        invites electronic bids (e-Bids) through the Government e-Marketplace (GeM) portal from eligible and qualified
        bidders for the <strong>"{shortDesc}"</strong> as per the technical specifications, terms, conditions,
        and schedule of requirements detailed hereinafter.
      </p>

      {/* Critical Dates Table */}
      <h3 style={docStyles.sectionTitle}>Schedule of Critical Dates</h3>
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "1.5rem" }}>
        <thead>
          <tr style={{ background: "#f5f5f5" }}>
            <th style={docStyles.snCell}>S.No</th>
            <th style={{...docStyles.cellBold, width: "45%"}}>Particulars</th>
            <th style={docStyles.cellBold}>Date / Value</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={docStyles.snCell}>1</td>
            <td style={docStyles.cell}>Brief Description of Goods/Services</td>
            <td style={docStyles.cell}>{shortDesc}</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>2</td>
            <td style={docStyles.cell}>Estimated Tender Value</td>
            <td style={docStyles.cell}>₹ 4,50,00,000.00 (Rupees Four Crore Fifty Lakhs Only)</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>3</td>
            <td style={docStyles.cell}>Earnest Money Deposit (EMD)</td>
            <td style={docStyles.cell}>₹ 9,00,000.00 — 2% of Estimated Value<br/><em style={{fontSize: "0.85rem", color: "#666"}}>(Exempted for MSME/Startups registered under DPIIT)</em></td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>4</td>
            <td style={docStyles.cell}>Tender Document Download Start</td>
            <td style={docStyles.cell}>{dateStr}, 10:00 Hrs IST</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>5</td>
            <td style={docStyles.cell}>Bid Submission Start Date</td>
            <td style={docStyles.cell}>{dateStr}, 14:00 Hrs IST</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>6</td>
            <td style={docStyles.cell}>Bid Submission End Date</td>
            <td style={docStyles.cell}>{bidEndDate}, 15:00 Hrs IST</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>7</td>
            <td style={docStyles.cell}>Technical Bid Opening Date</td>
            <td style={docStyles.cell}>{bidEndDate}, 16:00 Hrs IST</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>8</td>
            <td style={docStyles.cell}>Bid Validity Period</td>
            <td style={docStyles.cell}>180 Days from Bid Opening Date</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>9</td>
            <td style={docStyles.cell}>Delivery / Completion Period</td>
            <td style={docStyles.cell}>90 Days from date of Purchase Order</td>
          </tr>
          <tr>
            <td style={docStyles.snCell}>10</td>
            <td style={docStyles.cell}>Warranty Period</td>
            <td style={docStyles.cell}>3 Years Comprehensive On-Site Warranty</td>
          </tr>
        </tbody>
      </table>

      {/* Scope */}
      <h3 style={docStyles.sectionTitle}>Section I — Scope of Work &amp; Technical Requirements</h3>
      <p style={docStyles.para}>
        The successful bidder shall be responsible for the complete supply, delivery, unloading, installation,
        testing, and commissioning of the required items at the designated consignee locations as per the
        specifications below. All items shall be brand new, unused, and of the latest make/model available
        in the market.
      </p>
      <div style={{ background: "#fafaf5", border: "1px solid #ddd", padding: "1.25rem 1.5rem", borderRadius: "4px", marginBottom: "1.5rem" }}>
        <strong style={{ display: "block", marginBottom: "0.5rem", color: "#333" }}>User Specified Requirements:</strong>
        <div style={{ whiteSpace: "pre-wrap", color: "#222" }}>{userInput || "No specific requirements provided. Generic specifications will apply."}</div>
      </div>
      <p style={{ marginBottom: "1.5rem", textAlign: "justify" as const }}>
        The vendor shall ensure compliance with all applicable BIS/ISO standards. All goods must be delivered with
        proper documentation including warranty cards, user manuals, installation guides, and original invoices.
        Transit insurance and freight charges shall be borne by the supplier.
      </p>

      {/* Eligibility */}
      <h3 style={docStyles.sectionTitle}>Section II — Eligibility &amp; Qualification Criteria</h3>
      <p style={{ marginBottom: "0.5rem" }}>Bidders must satisfy <strong>all</strong> of the following mandatory criteria:</p>
      <ol style={{ paddingLeft: "25px", marginBottom: "1.5rem" }}>
        <li style={docStyles.listItem}>The bidder must be a registered entity (Company/Firm/LLP/Proprietorship) with valid GST registration and PAN.</li>
        <li style={docStyles.listItem}>The bidder must be an Original Equipment Manufacturer (OEM), or its duly authorized dealer with a valid authorization letter specific to this tender.</li>
        <li style={docStyles.listItem}>Average Annual Financial Turnover during the last three (3) financial years (ending 31st March 2025) must not be less than 30% of the estimated cost of the tender.</li>
        <li style={docStyles.listItem}>The bidder must have experience of successfully completing at least 3 similar works in the last 5 years for any Central/State Government, PSU, or Autonomous Body.</li>
        <li style={docStyles.listItem}>The bidder must not be blacklisted, debarred, or suspended by any Ministry/Department of Government of India or any State Government as on the date of bid submission.</li>
        <li style={docStyles.listItem}>Compliance with <strong>Public Procurement (Preference to Make in India) Order, 2017</strong> (revised) is mandatory. Minimum 50% local content is required for Class-I Local Supplier preference.</li>
      </ol>

      {/* Payment Terms */}
      <h3 style={docStyles.sectionTitle}>Section III — Payment Terms</h3>
      <ol style={{ paddingLeft: "25px", marginBottom: "1.5rem" }}>
        <li style={docStyles.listItem}>100% payment shall be released within 30 days of successful delivery, installation, and acceptance by the consignee, supported by original invoice, delivery challan, installation report, and consignee receipt certificate (CRC).</li>
        <li style={docStyles.listItem}>TDS shall be deducted as per the applicable provisions of the Income Tax Act.</li>
        <li style={docStyles.listItem}>No advance payment shall be made under any circumstances.</li>
      </ol>

      {/* LD & Penalty */}
      <h3 style={docStyles.sectionTitle}>Section IV — Liquidated Damages &amp; Penalty</h3>
      <p style={docStyles.para}>
        In the event of failure to deliver the stores within the stipulated delivery period, Liquidated Damages (LD) shall be levied at the rate
        of <strong>0.5% per week</strong> or part thereof of the value of the delayed stores, subject to a maximum deduction of <strong>10% of the total contract value</strong>.
        If the delay exceeds 10 weeks beyond the stipulated delivery period, the contract may be cancelled at the risk and cost of the supplier.
      </p>

      {/* Dispute */}
      <h3 style={docStyles.sectionTitle}>Section V — Dispute Resolution &amp; Jurisdiction</h3>
      <p style={docStyles.para}>
        All disputes arising out of or in connection with the present contract shall be attempted to be settled amicably through mutual discussions.
        Failing which, the matter shall be referred to the sole Arbitrator appointed by the Secretary of the Department, whose decision shall be final
        and binding on both parties. The courts at New Delhi shall have exclusive jurisdiction.
      </p>

      {/* General Terms */}
      <h3 style={docStyles.sectionTitle}>Section VI — General Terms &amp; Conditions</h3>
      <ol style={{ paddingLeft: "25px", marginBottom: "1.5rem" }}>
        <li style={docStyles.listItem}>The Purchaser reserves the right to accept or reject any/all bids without assigning any reason.</li>
        <li style={docStyles.listItem}>Conditional bids shall be summarily rejected.</li>
        <li style={docStyles.listItem}>Rates quoted shall be inclusive of all taxes, packing, forwarding, freight, insurance, and all incidental charges up to the consignee's premises.</li>
        <li style={docStyles.listItem}>All correspondence must be in English or Hindi and addressed to the Tender Inviting Authority.</li>
        <li style={docStyles.listItem}>The bidder shall comply with all labour laws, environmental regulations, and safety norms as applicable.</li>
        <li style={docStyles.listItem}>Force Majeure clause shall be applicable as per GFR 2017 guidelines.</li>
      </ol>

      {/* Annexure */}
      <h3 style={docStyles.sectionTitle}>Annexure-I: Compliance Checklist</h3>
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "2rem" }}>
        <thead>
          <tr style={{ background: "#f5f5f5" }}>
            <th style={docStyles.snCell}>S.No</th>
            <th style={{...docStyles.cellBold, width: "55%"}}>Compliance Requirement</th>
            <th style={{...docStyles.cellBold, textAlign: "center" as const}}>Status</th>
          </tr>
        </thead>
        <tbody>
          {[
            "Valid GST Registration Certificate",
            "PAN Card of the Bidding Entity",
            "OEM Authorization Letter (if applicable)",
            "Audited Financial Statements (Last 3 FY)",
            "Work Experience Certificates / Purchase Orders",
            "EMD Document / MSME Certificate for Exemption",
            "Self-Declaration: Non-Blacklisting",
            "Make in India Declaration (Local Content %)",
            "Technical Compliance Statement (Annexure-II)",
            "Integrity Pact (Signed & Stamped)",
          ].map((item, idx) => (
            <tr key={idx}>
              <td style={docStyles.snCell}>{idx + 1}</td>
              <td style={docStyles.cell}>{item}</td>
              <td style={{...docStyles.cell, textAlign: "center" as const, fontFamily: "sans-serif"}}>☐ Yes / ☐ No</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Signature Block */}
      <div style={{ marginTop: "4rem", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: "0.85rem", color: "#888", marginBottom: "0.25rem" }}>Place: New Delhi</div>
          <div style={{ fontSize: "0.85rem", color: "#888" }}>Date: {dateStr}</div>
        </div>
        <div style={{ textAlign: "center", width: "280px" }}>
          <div style={{ borderBottom: "1px dashed #000", height: "50px", marginBottom: "6px" }}></div>
          <div style={{ fontWeight: "bold", fontSize: "1rem" }}>Authorized Signatory</div>
          <div style={{ fontSize: "0.9rem" }}>For &amp; On Behalf of</div>
          <div style={{ fontSize: "0.9rem" }}>Competent Authority, GeM Procurement Division</div>
          <div style={{ fontSize: "0.85rem", color: "#555" }}>Government of India</div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop: "2px solid #000", marginTop: "3rem", paddingTop: "1rem", textAlign: "center" }}>
        <div style={{ fontSize: "0.8rem", color: "#777", marginBottom: "0.5rem", fontStyle: "italic" }}>
          This is a system-generated document drafted by GeM AI Intelligence Suite. Subject to verification by the Competent Authority before official issuance.
        </div>
        <div style={{ fontSize: "0.75rem", color: "#999", fontFamily: "'Courier New', monospace" }}>
          Document Hash: {docHash} • Generated: {today.toISOString()}
        </div>
      </div>
    </div>
  );
}
