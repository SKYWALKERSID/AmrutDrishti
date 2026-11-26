'use client';

import React, { useState, useEffect } from 'react';
import { DATA_SOURCES } from "@/lib/data/dataSources";
import { useLanguage } from '@/lib/context/LanguageContext';
import { WhatAmILookingAt } from '@/components/ui/PlainLanguageHelp';

export default function DataSourcesPage() {
  const { t } = useLanguage();
  const healthy = DATA_SOURCES.filter((source) => source.status === "healthy").length;
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [liveBlocksCount, setLiveBlocksCount] = useState<number>(0);
  const [lastCheckTime, setLastCheckTime] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'core' | 'states'>('all');

  useEffect(() => {
    setLastCheckTime(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
    fetch('/api/geospatial/blocks')
      .then((res) => res.json())
      .then((data) => {
        if (data.source === 'live_database') {
          setIsLiveConnected(true);
          setLiveBlocksCount(data.blocks?.length || 0);
        }
      })
      .catch(() => {});
  }, []);

  const coreSources = DATA_SOURCES.filter((s) => !s.id.startsWith('src_nwdp_telemetry_'));
  const stateTelemetrySources = DATA_SOURCES.filter((s) => s.id.startsWith('src_nwdp_telemetry_'));

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {t('datasources.provenanceTitle', 'Where This Data Comes From & Its Limits')}
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-1.5">
          <h1 className="dbim-heading-1 text-text-main flex items-center gap-2 flex-wrap">
            {t('datasources.title', 'Data Sources & Evidence Registry')}
          </h1>
          <div className="text-xs text-text-muted flex items-center gap-2">
            <span>{t('datasources.pageChecked', 'Page checked:')} <strong className="text-text-main font-semibold">{lastCheckTime || t('datasources.checking', 'checking…')}</strong></span>
            <span aria-hidden="true">•</span>
            <span className={isLiveConnected ? "text-emerald-700 font-semibold" : "text-text-main font-semibold"}>
              {isLiveConnected ? t('datasources.dbConnected', 'Database connected') : t('datasources.dbNotConnected', 'Using verified reference dataset')}
            </span>
          </div>
        </div>
        <p className="mt-1.5 max-w-3xl text-xs sm:text-sm leading-relaxed text-text-muted">
          {t('datasources.subtitle', "See where our well, rainfall, and satellite numbers come from, how often each source updates, and what area each reading covers.")}
        </p>

        {/* Compact Coverage Strip + Collapsible Scope Details */}
        <div className="mt-4 p-3 bg-emerald-50/70 border border-emerald-300 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <strong>Covered States (9 Focus States):</strong> Karnataka, Telangana, Tamil Nadu, Madhya Pradesh, Rajasthan, Haryana, Punjab, Meghalaya, and Tripura.
          </div>
          <details className="text-[11px] text-emerald-800">
            <summary className="cursor-pointer font-semibold underline hover:text-emerald-950 select-none">
              Scope &amp; Update Rules
            </summary>
            <div className="mt-2 pt-2 border-t border-emerald-200 space-y-1">
              <p><strong>Excluded States:</strong> Assam, Sikkim, Uttar Pradesh, and Arunachal Pradesh are excluded from active navigation and summaries.</p>
              <p><strong>Update Schedules:</strong> Well sensors update every 1–6 hours, rainfall updates daily, crop satellites every 5 days, gravity satellites monthly, and CGWB block assessments annually.</p>
            </div>
          </details>
        </div>
      </div>

      {/* Simple 3-Number Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border p-4">
          <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Total Data Sources</p>
          <p className="mt-1 text-2xl font-bold text-text-main">{DATA_SOURCES.length}</p>
          <p className="text-[11px] text-text-muted mt-0.5">{coreSources.length} National / Satellite + {stateTelemetrySources.length} State Well Networks</p>
        </div>
        <div className="bg-surface border border-border p-4">
          <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Active &amp; Verified Sources</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{healthy} of {DATA_SOURCES.length}</p>
          <p className="text-[11px] text-text-muted mt-0.5">Official Government &amp; Space Agency Open Feeds</p>
        </div>
        <div className="bg-surface border border-border p-4">
          <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Database Status</p>
          <p className={`mt-1 text-2xl font-bold ${isLiveConnected ? 'text-emerald-700' : 'text-primary'}`}>
            {isLiveConnected ? `Connected (${liveBlocksCount} blocks)` : 'Verified Local Dataset'}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">Last checked: {lastCheckTime || 'Active'}</p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
              activeFilter === 'all'
                ? 'bg-primary text-text-inverted border-primary'
                : 'bg-surface text-text-main border-border hover:bg-subtle'
            }`}
          >
            All Sources ({DATA_SOURCES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('core')}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
              activeFilter === 'core'
                ? 'bg-primary text-text-inverted border-primary'
                : 'bg-surface text-text-main border-border hover:bg-subtle'
            }`}
          >
            Satellites, Rainfall &amp; National Maps ({coreSources.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('states')}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
              activeFilter === 'states'
                ? 'bg-primary text-text-inverted border-primary'
                : 'bg-surface text-text-main border-border hover:bg-subtle'
            }`}
          >
            State Digital Well Networks ({stateTelemetrySources.length})
          </button>
        </div>
        <span className="text-[11px] text-text-muted">
          Showing {activeFilter === 'all' ? DATA_SOURCES.length : activeFilter === 'core' ? coreSources.length : stateTelemetrySources.length} data sources
        </span>
      </div>

      {/* SECTION 1: Satellites, Rainfall & National Maps (Clean 2-Column Cards) */}
      {(activeFilter === 'all' || activeFilter === 'core') && (
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-bold text-text-main uppercase tracking-wider">
              1. Satellites, Weather &amp; National Groundwater Reports ({coreSources.length})
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Core national datasets used to calculate rainfall differences, crop health, regional groundwater storage, and block boundaries.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coreSources.map((source) => (
              <article key={source.id} className="bg-surface border border-border p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-text-main leading-snug">{source.name}</h3>
                      <p className="text-[11px] text-text-muted mt-0.5">{source.provider}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                      Active
                    </span>
                  </div>

                  {/* 3 Key Facts in Plain English (No Duplicate Dates) */}
                  <div className="grid grid-cols-3 gap-2 text-xs bg-subtle/40 p-2.5 border border-border/60">
                    <div>
                      <span className="text-[10px] text-text-muted block">Area Covered</span>
                      <span className="font-semibold text-text-main text-[11px]">{source.spatialResolution}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-text-muted block">Update Schedule</span>
                      <span className="font-semibold text-text-main text-[11px]">{source.temporalCadence}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-text-muted block">Latest Reading</span>
                      <span className="font-semibold text-text-main text-[11px] font-mono">{source.latestObservationDate}</span>
                    </div>
                  </div>

                  {/* Plain English Summary */}
                  <p className="text-xs text-text-muted leading-relaxed">
                    {source.provenanceDetails}
                  </p>
                </div>

                {/* Collapsible Technical Metadata */}
                <details className="text-[11px] text-text-muted pt-2 border-t border-border/50">
                  <summary className="cursor-pointer font-semibold text-text-main hover:text-primary select-none">
                    Technical Details &amp; License
                  </summary>
                  <div className="mt-2 space-y-1 bg-subtle/30 p-2 border border-border/50">
                    <div><strong>Last Imported:</strong> {source.lastSuccessfulIngestion}</div>
                    <div><strong>Missing Data Rate:</strong> {source.missingDataRatePct}%</div>
                    <div><strong>License:</strong> {source.licenseTerms}</div>
                  </div>
                </details>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 2: 9-State Digital Well Sensor Feeds (Single Scannable Table instead of 9 Repetitive Blocks) */}
      {(activeFilter === 'all' || activeFilter === 'states') && (
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-bold text-text-main uppercase tracking-wider">
              2. State Digital Well Sensor Networks — 9 Focus States ({stateTelemetrySources.length})
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Automated Digital Water Level Recorder (DWLR) well feeds from state groundwater departments via the National Water Informatics Centre (NWIC).
            </p>
          </div>

          <div className="bg-surface border border-border overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-subtle/60 text-text-muted font-bold text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-3">State &amp; Data Feed</th>
                  <th className="py-2.5 px-3">Department / Agency</th>
                  <th className="py-2.5 px-3">Update Schedule</th>
                  <th className="py-2.5 px-3 text-right">Latest Reading</th>
                  <th className="py-2.5 px-3 text-right">Missing Data</th>
                  <th className="py-2.5 px-3">Quality Checks &amp; Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stateTelemetrySources.map((source) => (
                  <tr key={source.id} className="hover:bg-subtle/30 transition-colors align-top">
                    <td className="py-2.5 px-3 font-bold text-text-main">
                      {source.name}
                    </td>
                    <td className="py-2.5 px-3 text-text-muted">
                      {source.provider}
                    </td>
                    <td className="py-2.5 px-3 text-text-main">
                      {source.temporalCadence}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-text-main whitespace-nowrap">
                      {source.latestObservationDate}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-text-muted whitespace-nowrap">
                      {source.missingDataRatePct}%
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-text-muted max-w-md">
                      {source.provenanceDetails}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 5-Question Plain-Language Guide Card (Placed at bottom before Footer) */}
      <div className="pt-4 border-t border-border">
        <WhatAmILookingAt
          title={t('datasources.guideTitle', "💡 How do I understand AMRUT DRISHTI's Data Sources & Limitations?")}
          what={t('datasources.guideWhat', "This page lists every official government and space agency dataset used by AMRUT DRISHTI, grouped into national satellite/weather feeds and state digital well networks.")}
          meaning={t('datasources.guideMeaning', "No single sensor covers everything. We combine physical well readings (CGWB & state departments), daily rainfall grids (IMD), crop greenness images (ESA Sentinel-2), and regional groundwater gravity satellites (NASA GRACE-FO).")}
          whyCare={t('datasources.guideWhyCare', "Knowing how often each source updates (daily vs monthly) and how much area it covers (a single well vs a 100 km regional grid) helps officers make fair decisions.")}
          recentAndReliable={t('datasources.guideRecent', "Every source shows its latest reading date and missing data percentage from official open-access feeds.")}
          nextSteps={t('datasources.guideNext', "Use the filter buttons at the top to switch between National Satellite Feeds and State Digital Well Networks.")}
          initiallyOpen={false}
        />
      </div>
    </div>
  );
}
