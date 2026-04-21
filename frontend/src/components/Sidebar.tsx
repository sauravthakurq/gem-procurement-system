"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, Search, Settings, ShieldCheck, Scale, FileCheck2, Activity, Users, FilePlus2, Terminal, Bot } from 'lucide-react';

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'GeM AI', href: '/chat', icon: Bot },
    { name: 'Upload Tender', href: '/tenders', icon: FilePlus2 },
    { name: 'Vendor Intelligence', href: '/vendors', icon: Users },
    { name: 'Bid Evaluation', href: '/bids', icon: FileCheck2 },
    { name: 'Compliance Audit', href: '/audit', icon: Scale },
    { name: 'Live RA Monitor', href: '/review', icon: Activity },
    { name: 'History Report', href: '/history', icon: Terminal },
    { name: 'Settings', href: '/settings', icon: Settings },
    { name: 'Evaluation Report', href: '/draft-report', icon: FileText },
    { name: 'Live AI Simulation', href: '/finalui', icon: ShieldCheck },
  ];

  return (
    <aside className="glass-panel" style={{ width: '240px', height: '100vh', position: 'sticky', top: 0, padding: '1.5rem 1rem', display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-subtle)', borderRadius: '0 24px 24px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '2rem', paddingLeft: '0.5rem' }}>
        <div style={{ padding: '6px', background: 'var(--text-main)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <img src="/logo.png" alt="GeM Logo" style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
        </div>
        <h1 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, letterSpacing: '-0.03em', color: 'var(--text-main)' }}>GeM AI</h1>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, overflowY: 'auto' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '0.75rem', paddingLeft: '0.75rem' }}>Menu</div>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link 
              key={item.href} 
              href={item.href} 
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.7rem 0.85rem',
                borderRadius: '12px',
                background: isActive ? 'rgba(0,0,0,0.04)' : 'transparent',
                color: isActive ? 'var(--text-main)' : 'var(--text-muted)',
                fontWeight: isActive ? 600 : 500,
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                border: '1px solid transparent'
              }}
              onMouseEnter={(e) => {
                if(!isActive) {
                  e.currentTarget.style.background = 'rgba(0,0,0,0.02)';
                }
              }}
              onMouseLeave={(e) => {
                 if(!isActive) {
                  e.currentTarget.style.background = 'transparent';
                 }
              }}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '1.25rem', background: 'linear-gradient(145deg, rgba(255,255,255,0.8), rgba(240,240,240,0.5))', borderRadius: '16px', border: '1px solid var(--border-subtle)', marginTop: 'auto' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>GeM Procurement OS</div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Version 2.0.1 Stable</div>
      </div>
    </aside>
  );
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '2rem 2.5rem', overflowY: 'auto' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
