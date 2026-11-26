'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserRole } from '@/lib/types';
import { useRole } from '@/lib/context/RoleContext';
import { useLanguage } from '@/lib/context/LanguageContext';
import { WaterDropletIcon, ShieldCheckIcon, UserRoleIcon } from './ui/Icons';

export const Navigation: React.FC = () => {
  const pathname = usePathname();
  const { activeRole, setActiveRole } = useRole();
  const { language, setLanguage, supportedLanguages, t } = useLanguage();

  const roleLabels: Record<UserRole, string> = {
    general_public: t('role.general_public'),
    district_collector: t('role.district_collector'),
    bdo: t('role.bdo'),
    gram_pradhan: t('role.gram_pradhan'),
    jal_samiti: t('role.jal_samiti'),
    environmental_analyst: t('role.environmental_analyst'),
    admin: t('role.admin'),
  };

  // Role-based navigation tab visibility for prototype demonstration
  const allNavItems = [
    { key: 'nav.explainer', label: t('nav.explainer', 'Project Brief'), englishTitle: 'Project Brief', href: '/', publicAllowed: true },
    { key: 'nav.overview', label: t('nav.overview', 'Overview'), englishTitle: 'Overview', href: '/overview', publicAllowed: true },
    { key: 'nav.explorer', label: t('nav.explorer', 'Map Explorer'), englishTitle: 'Map Explorer', href: '/explorer', publicAllowed: true },
    { key: 'nav.monitoring', label: t('nav.monitoring', 'Monitoring'), englishTitle: 'Monitoring', href: '/monitoring', publicAllowed: true },
    { key: 'nav.risk', label: t('nav.risk', 'Risk & Scoring'), englishTitle: 'Risk & Scoring', href: '/risk-assessment', publicAllowed: true },
    { key: 'nav.interventions', label: t('nav.interventions', 'Interventions'), englishTitle: 'Interventions', href: '/interventions', publicAllowed: false },
    { key: 'nav.alerts', label: t('nav.alerts', 'Alerts & SMS'), englishTitle: 'Alerts & SMS', href: '/alerts', publicAllowed: false, advisoryOnly: true },
    { key: 'nav.datasources', label: t('nav.datasources', 'Data Sources'), englishTitle: 'Data Sources', href: '/data-sources', publicAllowed: true },
    { key: 'nav.admin', label: t('nav.admin', 'Administration'), englishTitle: 'Administration', href: '/admin', publicAllowed: false, adminOnly: true },
  ];

  const filteredNavItems = allNavItems.filter((item) => {
    if (activeRole === 'admin') return true;
    if (activeRole === 'general_public') return item.publicAllowed;
    if (activeRole === 'gram_pradhan' || activeRole === 'jal_samiti') {
      return item.publicAllowed || item.advisoryOnly;
    }
    if (item.adminOnly) return false;
    return true;
  });

  /**
   * Splits a localized label like "मुख्य पृष्ठ (Overview)" into its native script
   * and bracketed English subtitle so every tab has uniform height, font size,
   * weight, and compact width across all 13 languages without shifting the navbar.
   */
  const splitNativeAndBracket = (rawLabel: string, fallbackEnglish: string) => {
    const match = rawLabel.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (match) {
      return { nativeText: match[1].trim(), bracketText: `(${match[2].trim()})` };
    }
    if (language !== 'en' && rawLabel !== fallbackEnglish) {
      return { nativeText: rawLabel, bracketText: `(${fallbackEnglish})` };
    }
    return { nativeText: rawLabel, bracketText: null };
  };

  return (
    <header
      suppressHydrationWarning
      className="bg-surface border-b border-border sticky top-0 z-50 notranslate"
      translate="no"
    >
      {/* Top Banner: Scientific Safeguard */}
      <div className="bg-primary text-text-inverted text-xs py-1.5">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs min-w-0 flex-1">
            <ShieldCheckIcon className="w-3.5 h-3.5 text-primary-accent shrink-0" />
            <span className="truncate leading-tight font-medium">
              {t('header.pilot')}
            </span>
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2.5 sm:py-3 gap-2 sm:gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded bg-primary text-text-inverted flex items-center justify-center shrink-0">
              <WaterDropletIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-primary-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Link href="/" className="text-base sm:text-lg font-bold text-text-main tracking-tight hover:text-primary transition-colors">
                  AMRUT DRISHTI
                </Link>
                <span className="text-[10px] sm:text-xs font-normal text-text-muted whitespace-nowrap">
                  अमृत दृष्टि v1.0
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-text-muted leading-tight truncate">
                {t('header.tagline', 'Groundwater observations and research forecasts for India')}
              </p>
            </div>
          </div>
        </div>

        {/* Primary Navigation Tabs + Side-by-Side Demo Role (Left) & Language Selector (Right) */}
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 border-t border-border/40 py-1.5">
          <nav className="flex flex-wrap lg:flex-nowrap items-center gap-1 min-w-0">
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href;
              const { nativeText, bracketText } = splitNativeAndBracket(item.label, item.englishTitle);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  suppressHydrationWarning
                  className={`min-h-[36px] px-2.5 py-1 flex flex-col items-center justify-center rounded transition-colors text-center whitespace-nowrap ${
                    isActive
                      ? 'bg-primary text-text-inverted sm:bg-subtle sm:text-primary sm:border-b-2 sm:border-primary font-semibold'
                      : 'bg-subtle/70 text-text-main hover:bg-subtle sm:bg-transparent sm:text-text-muted sm:hover:text-text-main font-medium'
                  }`}
                >
                  <span suppressHydrationWarning className="text-[11px] sm:text-xs leading-tight">
                    {nativeText}
                  </span>
                  <span
                    suppressHydrationWarning
                    className={`text-[10px] leading-tight opacity-80 font-normal ${bracketText ? 'block' : 'hidden'}`}
                  >
                    {bracketText || ''}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Side-by-Side Controls: Demo Role on Left, Language Selector on Right (Uniform across all languages) */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {/* Demo Role Selector */}
            <div className="relative inline-flex items-center gap-1.5 bg-subtle border border-border px-2.5 h-8 rounded text-xs">
              <UserRoleIcon className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="text-xs text-text-muted font-medium whitespace-nowrap">
                Demo Role:
              </span>
              <span className="text-xs font-semibold text-text-main whitespace-nowrap">
                {roleLabels[activeRole]}
              </span>
              <svg className="w-3.5 h-3.5 text-text-main shrink-0 ml-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
              <select
                aria-label="Demo Role"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as UserRole)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              >
                {Object.entries(roleLabels).map(([roleKey, roleName]) => (
                  <option key={roleKey} value={roleKey} className="bg-surface text-text-main font-semibold">
                    {roleName}
                  </option>
                ))}
              </select>
            </div>

            {/* Language Selector */}
            <div className="relative inline-flex items-center gap-1.5 bg-subtle border border-border px-2.5 h-8 rounded text-xs">
              <span className="text-xs text-text-muted font-medium whitespace-nowrap">
                Language Selector:
              </span>
              <span className="text-xs font-semibold text-text-main whitespace-nowrap">
                {(() => {
                  const current = supportedLanguages.find((l) => l.code === language);
                  if (!current || current.code === 'en') return 'English';
                  return `${current.nativeName} (${current.englishName})`;
                })()}
              </span>
              <svg className="w-3.5 h-3.5 text-text-main shrink-0 ml-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
              <select
                id="global-language-selector"
                aria-label="Language Selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              >
                {supportedLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-surface text-text-main font-semibold">
                    {lang.code === 'en' ? 'English' : `${lang.nativeName} (${lang.englishName})`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
