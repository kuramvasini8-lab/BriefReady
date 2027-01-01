import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  FileText,
  HelpCircle,
  LayoutDashboard,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  ShieldCheck,
  PlusCircle,
  GitPullRequest,
  History,
  UserCheck,
} from 'lucide-react';
import Logo from './Logo';

const ICON_MAP = {
  overview: LayoutDashboard,
  confirmed: CheckCircle2,
  unclear: AlertTriangle,
  missing: FileSearch,
  evidence: MessageSquareQuote,
  firewall: ShieldCheck,
  risks: ShieldAlert,
  questions: HelpCircle,
  brief: FileText,
  deliverables: ClipboardCheck,
  'scope-changes': GitPullRequest,
  approval: UserCheck,
  history: History,
};

export default function Sidebar({
  activeTab,
  onSelectTab,
  counts,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const navItems = [
    { id: 'overview', label: 'Overview', badge: null },
    { id: 'confirmed', label: 'Confirmed', badge: counts.confirmed, tone: 'emerald' },
    { id: 'unclear', label: 'Unclear', badge: counts.unclear, tone: 'amber' },
    { id: 'missing', label: 'Missing', badge: counts.missing, tone: 'rose' },
    { id: 'evidence', label: 'Original Evidence', badge: null },
    { id: 'firewall', label: 'Assumption Firewall', badge: null },
    { id: 'risks', label: 'Scope Risk Radar', badge: counts.highRisks || null, tone: 'rose' },
    { id: 'questions', label: 'Client Questions', badge: counts.questions, tone: 'indigo' },
    { id: 'brief', label: 'Project Brief', badge: null },
    { id: 'deliverables', label: 'Deliverables', badge: counts.deliverablesProgress, tone: 'slate' },
    { id: 'scope-changes', label: 'Scope Changes', badge: counts.scopeChanges || null, tone: 'amber' },
    { id: 'approval', label: 'Approval', badge: counts.approvalBadge || null, tone: counts.approvalStatus === 'Approved' ? 'emerald' : 'indigo' },
    { id: 'history', label: 'History', badge: counts.versionsCount > 1 ? `v${counts.versionsCount}` : null, tone: 'slate' },
  ];

  const badgeToneClass = (tone) => {
    switch (tone) {
      case 'emerald':
        return 'bg-emerald-100 text-emerald-700';
      case 'amber':
        return 'bg-amber-100 text-amber-800';
      case 'rose':
        return 'bg-rose-100 text-rose-700';
      case 'indigo':
        return 'bg-indigo-100 text-indigo-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const handleSelect = (id) => {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const content = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <Link to="/" className="focus:outline-none">
          <Logo compact={collapsed && !isMobileDrawer} />
        </Link>
        {!isMobileDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 lg:inline-flex"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-4">
        {navItems.map((item) => {
          const Icon = ICON_MAP[item.id];
          const isActive = activeTab === item.id;
          const isCompact = collapsed && !isMobileDrawer;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={isCompact ? item.label : undefined}
              className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/70'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              } ${isCompact ? 'justify-center' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
                }`}
              />
              {!isCompact && (
                <>
                  <span className="truncate flex-1">{item.label}</span>
                  {item.badge !== null && item.badge !== undefined && item.badge !== '' && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${badgeToneClass(
                        item.tone
                      )}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <Link
          to="/analyze"
          className={`flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 ${
            collapsed && !isMobileDrawer ? 'px-2' : ''
          }`}
        >
          <PlusCircle className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobileDrawer) && <span>New Analysis</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 transition-all duration-200 md:block ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{content(false)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Close sidebar"
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-elevated">
            {content(true)}
          </aside>
        </div>
      )}
    </>
  );
}
