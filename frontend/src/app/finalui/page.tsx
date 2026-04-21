"use client";
import React from 'react';
import dynamic from 'next/dynamic';
import { DashboardLayout } from '@/components/Sidebar';
import { ShieldCheck, Activity } from 'lucide-react';

const ThreeVisualization = dynamic(() => import('@/components/ThreeVisualization'), { 
  ssr: false,
  loading: () => (
    <div style={{ 
      width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#020617', color: '#64748b', fontFamily: 'monospace', fontSize: '0.9rem'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ 
          width: 48, height: 48, border: '3px solid #1e293b', borderTopColor: '#3b82f6', 
          borderRadius: '50%', margin: '0 auto 1rem', 
          animation: 'spin 1s linear infinite' 
        }} />
        Initializing 3D Engine...
      </div>
    </div>
  )
});

export default function LiveSimulationPage() {
  return (
    <DashboardLayout>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { to { transform: rotate(360deg); } }
      `}} />



      <div style={{ 
        height: "calc(100vh - 2rem)", 
        width: "100%", 
        borderRadius: "16px", 
        overflow: "hidden", 
        border: "1px solid rgba(0,0,0,0.08)",
        boxShadow: "0 10px 40px rgba(0,0,0,0.12)",
        position: "relative",
        background: "#020617"
      }}>
        <ThreeVisualization />
      </div>
    </DashboardLayout>
  );
}
