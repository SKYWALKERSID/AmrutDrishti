'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  WaterDropletIcon,
  CloudRainIcon,
  ShieldCheckIcon,
  ActivityChartIcon,
  MapPinIcon,
  FilterIcon,
  InfoIcon,
  CheckCircleIcon,
} from '@/components/ui/Icons';
import { useLanguage } from '@/lib/context/LanguageContext';
import { ALL_INDIAN_STATES, ALL_TARGET_STATES, HISTORICAL_REFERENCE_STATES, TARGET_REGIONS, isTargetState, getTargetStatesAlphabetically } from '@/lib/data/indiaStates';
import { useEffect } from 'react';
import { ACTIVE_TARGET_BLOCKS, mergeWithLiveBlocks, normalizeStateName } from '@/lib/data/allNationwideBlocks';
import { sortBlocksHierarchy } from '@/lib/data/geographicSorting';
import type { BlockData } from '@/lib/types';
import { TermHelp, WhatAmILookingAt } from '@/components/ui/PlainLanguageHelp';

export default function LandingPage() {
  const { t } = useLanguage();

  // State for interactive live preview
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'research' | 'software' | 'platform'>('research');
  const [blocksData, setBlocksData] = useState<BlockData[]>(ACTIVE_TARGET_BLOCKS);

  useEffect(() => {
    async function loadLiveBlocks() {
      try {
        const res = await fetch('/api/geospatial/blocks');
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.blocks) && json.blocks.length > 0) {
            setBlocksData(mergeWithLiveBlocks(json.blocks));
          }
        }
      } catch {
        // keep baseline fixture blocks
      }
    }
    loadLiveBlocks();
  }, []);

  const activePool = blocksData.length > 0 ? blocksData : ACTIVE_TARGET_BLOCKS;

  const filteredPreviewBlocks = sortBlocksHierarchy(
    activePool.filter((block) => {
      const matchesState = selectedState === 'all'
        ? isTargetState(block.state)
        : normalizeStateName(block.state) === selectedState;
      const matchesSeverity = selectedSeverity === 'all' || block.riskSeverity === selectedSeverity;
      return matchesState && matchesSeverity;
    })
  ).slice(0, 8);

  return (
    <div className="space-y-16 sm:space-y-24 py-4 sm:py-8 text-text-main">
      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 1: HERO & MISSION */}
      {/* --------------------------------------------------------------------------- */}
      <section className="relative pt-4 pb-12 border-b border-border space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">

            <h1 className="dbim-heading-1 text-text-main">
              {t('landing.heroTitle')}
            </h1>

            <p className="dbim-paragraph-lead text-text-muted leading-relaxed">
              {t('landing.heroLead')}
            </p>

            <p className="dbim-paragraph text-text-muted leading-relaxed">
              {t('landing.heroBody')}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/explorer"
                className="bg-primary hover:bg-primary-hover text-text-inverted text-sm font-semibold px-6 py-3 rounded transition-colors inline-flex items-center gap-2"
              >
                <span>{t('landing.openExplorer')}</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href="#how-it-works"
                className="bg-surface hover:bg-subtle text-text-main border border-border text-sm font-semibold px-5 py-3 rounded transition-colors"
              >
                {t('landing.workflowLink')}
              </a>
              <Link
                href="/overview"
                className="text-xs font-semibold text-primary hover:underline px-2 py-3"
              >
                {t('landing.openOverview')}
              </Link>
            </div>
          </div>

          {/* Right Column: Authentic DWLR Telemetry Station Image */}
          <div className="lg:col-span-5 space-y-2 border border-border bg-subtle/30 p-2 rounded">
            <div className="relative w-full aspect-[4/3] overflow-hidden rounded">
              <Image
                src="/images/india_groundwater_monitoring_hero.jpg"
                alt="Automated Digital Water Level Recorder (DWLR) piezometer telemetry station in rural agricultural India"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 40vw"
                priority
              />
            </div>
            <p className="text-[11px] text-text-muted leading-normal px-1">
              {t('landing.fieldTelemetryCaption')}
            </p>
          </div>
        </div>

        {/* Where Our Information Comes From: Sky to Underground (Clean DBIM Subheadings & Editorial 2-Column Schematic) */}
        <div className="pt-6 border-t border-border space-y-6">
          <div className="space-y-1">
            <h2 className="dbim-heading-2 text-text-main">
              {t('landing.fromSkyToDeep')}
            </h2>
            <p className="dbim-caption text-text-muted">
              {t('landing.integratedLayers')}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Natural Editorial Descriptions */}
            <div className="lg:col-span-7 space-y-5">
              {/* Stratum 1: Spaceborne & Atmospheric Signals */}
              <div className="space-y-1">
                <h3 className="dbim-heading-3 text-text-main">
                  {t('landing.stratumSky')}
                </h3>
                <p className="dbim-paragraph text-text-muted leading-relaxed">
                  {t('landing.stratumSkyDesc')}
                </p>
              </div>

              {/* Stratum 2: Topsoil & Root Zone */}
              <div className="space-y-1">
                <h3 className="dbim-heading-3 text-text-main">
                  {t('landing.stratumSurface')}
                </h3>
                <p className="dbim-paragraph text-text-muted leading-relaxed">
                  {t('landing.stratumSurfaceDesc')}
                </p>
              </div>

              {/* Stratum 3: Unconfined Weathered Aquifer */}
              <div className="space-y-1">
                <h3 className="dbim-heading-3 text-text-main">
                  {t('landing.stratumAquifer')}
                </h3>
                <p className="dbim-paragraph text-text-muted leading-relaxed">
                  {t('landing.stratumAquiferDesc')}
                </p>
              </div>

              {/* Stratum 4: Semi-Confined Fractured Crystalline Bedrock */}
              <div className="space-y-1">
                <h3 className="dbim-heading-3 text-text-main">
                  {t('landing.stratumBedrock')}
                </h3>
                <p className="dbim-paragraph text-text-muted leading-relaxed">
                  {t('landing.stratumBedrockDesc')}
                </p>
              </div>
            </div>

            {/* Right Column: Informative Hydrogeological Stratum Diagram */}
            <div className="lg:col-span-5 space-y-2 border border-border bg-subtle/30 p-2 rounded">
              <div className="relative w-full aspect-[4/3] overflow-hidden rounded">
                <Image
                  src="/images/hydrogeological_stratum_cross_section.jpg"
                  alt="Hydrogeological cross-section schematic illustrating unconfined and fractured aquifers in India"
                  fill
                  className="object-contain"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  priority
                />
              </div>
              <p className="text-[11px] text-text-muted leading-normal px-1">
                <strong>Figure 1.1:</strong> {t('landing.figure1Caption')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 2: THE PROBLEM */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t('landing.theProblemTag')}
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            {t('landing.theProblemTitle')}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            {t('landing.theProblemDesc')}
          </p>
        </div>

        {/* Open Editorial 4-Column Breakdown (De-boxed) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-y border-border py-4">
          <div className="py-4 lg:py-0 lg:px-6 first:lg:pl-0 space-y-2">
            <span className="text-xs font-bold text-primary">01</span>
            <h3 className="font-bold text-text-main text-sm">{t('landing.prob1Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.prob1Desc')}
            </p>
          </div>

          <div className="py-4 lg:py-0 lg:px-6 space-y-2">
            <span className="text-xs font-bold text-primary">02</span>
            <h3 className="font-bold text-text-main text-sm">{t('landing.prob2Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.prob2Desc')}
            </p>
          </div>

          <div className="py-4 lg:py-0 lg:px-6 space-y-2">
            <span className="text-xs font-bold text-primary">03</span>
            <h3 className="font-bold text-text-main text-sm">{t('landing.prob3Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.prob3Desc')}
            </p>
          </div>

          <div className="py-4 lg:py-0 lg:px-6 last:lg:pr-0 space-y-2">
            <span className="text-xs font-bold text-primary">04</span>
            <h3 className="font-bold text-text-main text-sm">{t('landing.prob4Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.prob4Desc')}
            </p>
          </div>
        </div>

        {/* Informative Spatial Scale Comparison Diagram */}
        <div className="border border-border bg-subtle/30 p-3 rounded space-y-2">
          <div className="relative w-full aspect-[16/9] overflow-hidden rounded">
            <Image
              src="/images/satellite_multiscale_observation_diagram.jpg"
              alt="Scientific schematic comparing spatial observation scales from in-situ point boreholes to 25km IMD grids and 100km GRACE satellite footprints"
              fill
              className="object-contain"
              sizes="(max-width: 1536px) 100vw, 1536px"
            />
          </div>
          <p className="text-[11px] text-text-muted leading-normal px-1">
            <strong>Figure 1.2:</strong> {t('landing.figure2Caption')}
          </p>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 3: THE AMRUT DRISHTI SOLUTION */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t('landing.theSolutionTag')}
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            {t('landing.theSolutionTitle')}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            {t('landing.theSolutionDesc')}
          </p>
        </div>

        {/* Numbered Editorial Sequence (No Cards) */}
        <div className="divide-y divide-border border-y border-border">
          {/* Module 01 */}
          <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
            <div className="md:col-span-1 text-xs font-mono font-bold text-primary">01</div>
            <div className="md:col-span-4 space-y-1">
              <h3 className="text-sm font-bold text-text-main">{t('landing.mod1Title')}</h3>
              <Link href="/monitoring" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                <span>{t('landing.mod1Link')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="md:col-span-7 text-xs text-text-muted leading-relaxed">
              {t('landing.mod1Desc')}
            </div>
          </div>

          {/* Module 02 */}
          <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
            <div className="md:col-span-1 text-xs font-mono font-bold text-primary">02</div>
            <div className="md:col-span-4 space-y-1">
              <h3 className="text-sm font-bold text-text-main">{t('landing.mod2Title')}</h3>
              <Link href="/explorer" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                <span>{t('landing.mod2Link')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="md:col-span-7 text-xs text-text-muted leading-relaxed">
              {t('landing.mod2Desc')}
            </div>
          </div>

          {/* Module 03 */}
          <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
            <div className="md:col-span-1 text-xs font-mono font-bold text-primary">03</div>
            <div className="md:col-span-4 space-y-1">
              <h3 className="text-sm font-bold text-text-main">{t('landing.mod3Title')}</h3>
              <Link href="/monitoring" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                <span>{t('landing.mod3Link')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="md:col-span-7 text-xs text-text-muted leading-relaxed">
              {t('landing.mod3Desc')}
            </div>
          </div>

          {/* Module 04 */}
          <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
            <div className="md:col-span-1 text-xs font-mono font-bold text-primary">04</div>
            <div className="md:col-span-4 space-y-1">
              <h3 className="text-sm font-bold text-text-main">{t('landing.mod4Title')}</h3>
              <Link href="/risk-assessment" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                <span>{t('landing.mod4Link')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="md:col-span-7 text-xs text-text-muted leading-relaxed">
              {t('landing.mod4Desc')}
            </div>
          </div>

          {/* Module 05 */}
          <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
            <div className="md:col-span-1 text-xs font-mono font-bold text-primary">05</div>
            <div className="md:col-span-4 space-y-1">
              <h3 className="text-sm font-bold text-text-main">{t('landing.mod5Title')}</h3>
              <Link href="/monitoring#forecast" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                <span>{t('landing.mod5Link')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="md:col-span-7 text-xs text-text-muted leading-relaxed">
              {t('landing.mod5Desc')}
            </div>
          </div>

          {/* Module 06 */}
          <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
            <div className="md:col-span-1 text-xs font-mono font-bold text-primary">06</div>
            <div className="md:col-span-4 space-y-1">
              <h3 className="text-sm font-bold text-text-main">{t('landing.mod6Title')}</h3>
              <Link href="/interventions" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                <span>{t('landing.mod6Link')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="md:col-span-7 text-xs text-text-muted leading-relaxed">
              {t('landing.mod6Desc')}
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 4: END-TO-END INTELLIGENCE WORKFLOW */}
      {/* --------------------------------------------------------------------------- */}
      <section id="how-it-works" className="space-y-8 scroll-mt-20">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t('landing.workflowTag')}
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            {t('landing.workflowTitle')}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            {t('landing.workflowSubtitle')}
          </p>
        </div>

        {/* Sequential 8-Stage Pipeline (Clean Editorial Grid, Open & Unboxed) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-y border-border py-6">
          {/* Stage 1 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 1</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage1Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage1Desc')}
            </p>
          </div>

          {/* Stage 2 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 2</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage2Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage2Desc')}
            </p>
          </div>

          {/* Stage 3 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 3</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage3Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage3Desc')}
            </p>
          </div>

          {/* Stage 4 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 4</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage4Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage4Desc')}
            </p>
          </div>

          {/* Stage 5 */}
          <div className="space-y-2 border-t sm:border-t-0 pt-4 sm:pt-0 border-border">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 5</span>
              <span className="text-[10px] uppercase font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">{t('landing.stageResearch')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage5Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage5Desc')}
            </p>
          </div>

          {/* Stage 6 */}
          <div className="space-y-2 border-t sm:border-t-0 pt-4 sm:pt-0 border-border">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 6</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage6Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage6Desc')}
            </p>
          </div>

          {/* Stage 7 */}
          <div className="space-y-2 border-t sm:border-t-0 pt-4 sm:pt-0 border-border">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 7</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage7Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage7Desc')}
            </p>
          </div>

          {/* Stage 8 */}
          <div className="space-y-2 border-t sm:border-t-0 pt-4 sm:pt-0 border-border">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-primary">Stage 8</span>
              <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{t('landing.stageOperational')}</span>
            </div>
            <h3 className="font-bold text-xs text-text-main">{t('landing.stage8Title')}</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              {t('landing.stage8Desc')}
            </p>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 5: EXPLORE THE REAL PRODUCT */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t('landing.interactiveDemoTag')}
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            {t('landing.exploreTitle')}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            {t('landing.exploreDesc')}
          </p>
        </div>

        {/* Live Filter Controls & Telemetry Table (Clean DBIM Standard) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-border text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-text-muted font-medium">{t('landing.filterAreas')}</span>

              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="bg-subtle border border-border px-2.5 py-1 text-xs text-text-main focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">{t('overview.allStates', 'All 9 Active Target States')}</option>
                {getTargetStatesAlphabetically().map((st) => (
                  <option key={st.code} value={normalizeStateName(st.name)}>
                    {st.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="bg-subtle border border-border px-2.5 py-1 text-xs text-text-main focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">{t('landing.allTiers')}</option>
                <option value="severe">{t('landing.severeOnly')}</option>
                <option value="watch">{t('landing.watchOnly')}</option>
                <option value="normal">{t('landing.normalOnly')}</option>
              </select>
            </div>

            <span className="text-xs text-text-muted">
              {t('overview.showing', 'Showing')} <strong className="text-text-main font-semibold">{filteredPreviewBlocks.length}</strong> {t('landing.showingPreview')}
            </span>
          </div>

          {/* Block Previews Table (Readable, Clean DBIM Table) */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse dbim-table">
              <thead>
                <tr className="border-b border-border bg-subtle text-text-muted font-bold text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-3 text-left">{t('landing.thBlock')}</th>
                  <th className="py-2.5 px-3 text-left">{t('landing.thDistrictState')}</th>
                  <th className="py-2.5 px-3 text-left">{t('landing.thWaterStress')}</th>
                  <th className="py-2.5 px-3 text-right">{t('landing.thWellDepth')}</th>
                  <th className="py-2.5 px-3 text-right">{t('landing.thRainfallDiff')}</th>
                  <th className="py-2.5 px-3 text-right">{t('landing.thSatelliteStorage')}</th>
                  <th className="py-2.5 px-3 text-right">{t('landing.thExplore')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPreviewBlocks.map((blk) => (
                  <tr key={blk.id} className="hover:bg-subtle/40 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-text-main">{blk.name}</td>
                    <td className="py-2.5 px-3 text-text-muted">{blk.districtName}, {blk.state}</td>
                    <td className="py-2.5 px-3">
                      <span className={`font-semibold ${
                        blk.riskSeverity === 'severe'
                          ? 'text-red-700'
                          : blk.riskSeverity === 'watch'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}>
                        {blk.riskSeverity === 'severe' ? t('severity.severe', 'High Concern') : blk.riskSeverity === 'watch' ? t('severity.watch', 'Needs Checking') : t('overview.lowConcern', 'Low Concern')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {blk.indicators.cgwbWellDepthMbgl !== null ? `${blk.indicators.cgwbWellDepthMbgl} m` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {blk.indicators.rainfallAnomalyMm !== null ? `${blk.indicators.rainfallAnomalyMm > 0 ? '+' : ''}${blk.indicators.rainfallAnomalyMm} mm` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {blk.indicators.graceTwsaCm !== null ? `${blk.indicators.graceTwsaCm} cm` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <Link
                        href={`/explorer?block=${blk.id}`}
                        className="text-primary hover:underline font-semibold"
                      >
                        {t('landing.inspectInGis')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* System Navigation Links (Horizontal Row, No Cards) */}
        <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-y-2 text-xs">
          <span className="font-semibold text-text-muted">{t('landing.directNav')}</span>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/explorer" className="text-primary hover:underline font-semibold flex items-center gap-1">
              <span>{t('nav.explorer', 'GIS Map Explorer')}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/monitoring" className="text-primary hover:underline font-semibold flex items-center gap-1">
              <span>{t('nav.monitoring', 'Groundwater Monitoring')}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/risk-assessment" className="text-primary hover:underline font-semibold flex items-center gap-1">
              <span>{t('nav.risk', 'Risk Assessment & GSS')}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 6: RESEARCH GAPS, SOFTWARE GAPS, AND PLATFORM GAPS */}
      {/* --------------------------------------------------------------------------- */}
      <section id="gaps" className="space-y-8 scroll-mt-20">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t('landing.gapTag')}
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            {t('landing.gapTitle')}
          </h2>
          <p className="text-base text-text-main font-medium">
            {t('landing.gapLead')}
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            {t('landing.gapSublead')}
          </p>
        </div>

        {/* Tab Switcher for the 3 Categories */}
        <div className="flex items-center gap-2 border-b border-border text-xs font-semibold">
          <button
            onClick={() => setActiveTab('research')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'research'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-text-muted hover:text-text-main'
            }`}
          >
            {t('landing.tabResearch')}
          </button>
          <button
            onClick={() => setActiveTab('software')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'software'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-text-muted hover:text-text-main'
            }`}
          >
            {t('landing.tabSoftware')}
          </button>
          <button
            onClick={() => setActiveTab('platform')}
            className={`pb-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'platform'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-text-muted hover:text-text-main'
            }`}
          >
            {t('landing.tabPlatform')}
          </button>
        </div>

        {/* 2-Column Responsive Layout: Gaps Content (Left) & Dynamic Flowchart Diagram (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Category Gap Articles */}
          <div className="lg:col-span-7">
            {/* TAB CONTENT: CATEGORY A - RESEARCH GAPS */}
            {activeTab === 'research' && (
              <div className="space-y-8">
            {/* Gap A1 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 1</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Combining Well Readings with Rainfall and Satellite Water Trends
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Looking at a single well by itself doesn&apos;t tell you the whole story. A well might drop briefly just because a nearby farm pump was turned on, or a big regional drought might be missed if you don&apos;t check rainfall and regional water storage at the same time.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Our Monitoring charts show local CGWB well depth right alongside 30-year IMD rainfall averages and NASA GRACE-FO regional water storage trends so you can tell the difference between a single dry well and a district-wide shortage.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> NASA GRACE-FO satellites measure regional water across ~100 km grids, so they show broad regional trends rather than single-village well depth.
                </p>
              </div>
            </article>

            {/* Gap A2 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 2</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Comparing Blocks Fairly Across Different Soil and Rock Types
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Underground geology varies across India—from deep sandy plains in Punjab and Haryana to hard rocky ground in Madhya Pradesh and hill springs in Meghalaya. A 15-meter deep well in hard rock behaves very differently from a 15-meter well in sandy soil.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Instead of judging blocks by one raw number, we compare each block against its own local 30-year rainfall baseline and multi-year well trend across all 43 monitored blocks.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Before building a deep recharge structure in hard rock, engineers still need to run a local on-site soil and pumping check.
                </p>
              </div>
            </article>

            {/* Gap A3 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 3</span>
                  <span className="font-medium text-amber-700">Status: Research Feature</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Testing Future Well Forecasts Against Simple Seasonal Averages
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Many water forecast tools claim high accuracy without checking whether their predictions are actually better than simply guessing last year&apos;s seasonal water depth.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Our 90-day and 180-day forecast model shows an expected water depth along with a Low–High range (P10–P90), and displays how much it improves (or lags) compared to a simple seasonal baseline.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Forecasts are planning estimates for early warning and must not be used to automatically declare legal drought emergencies without a field check.
                </p>
              </div>
            </article>

            {/* Gap A4 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 4</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Showing Missing Sensor Readings Honestly Without Fake Numbers
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  In the real world, digital well sensors sometimes lose battery power or mobile signal. Many dashboards fill those missing days with zeros or guessed numbers, which creates false alarms.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> We never invent or zero-fill missing sensor days. When readings are missing, our tables and charts clearly mark them as a data gap.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> If a sensor has been offline for more than 6 months, we do not draw a trend line for that period.
                </p>
              </div>
            </article>

            {/* Gap A5 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 5</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Turning Complex Water Data into an Easy 0–100 Score
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Technical groundwater reports are often written in complex scientific language that village panchayat leaders, farmers, and busy district officers cannot easily use.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> We combine well depth, rainfall shortage, satellite water storage, and crop health into a clear 0–100 Water Stress Score grouped into three simple levels: <strong>High Concern</strong>, <strong>Needs Checking</strong>, and <strong>Low Concern</strong>.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> The 0–100 score helps officers decide which blocks to inspect first; a field engineer still verifies the site before funds are approved.
                </p>
              </div>
            </article>
          </div>
        )}

        {/* TAB CONTENT: CATEGORY B - SOFTWARE & ENGINEERING GAPS */}
        {activeTab === 'software' && (
          <div className="space-y-8 max-w-4xl">
            {/* Gap B1 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 1</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Combining Different Government Data Formats into One Clean System
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Different government agencies use different date formats, map coordinates, and spellings for the same district or block name.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Every dataset is cleaned and matched to official Indian block and district codes so well readings, rainfall, and satellite data line up accurately for the same block.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> When a state creates new districts or redraws block boundaries, our block boundary list is updated manually.
                </p>
              </div>
            </article>

            {/* Gap B2 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 2</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Connecting Data Pipelines Directly to Live Maps and Charts
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Many water research projects remain stuck inside academic spreadsheets or code notebooks that local officers and citizens can never open or use.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Our data pipelines feed directly into fast web APIs that power the interactive map, monitoring charts, 0–100 stress scores, and scheme matcher in your browser.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> If the cloud database is unreachable, the app automatically falls back to a verified built-in dataset so pages never break.
                </p>
              </div>
            </article>

            {/* Gap B3 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 3</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Showing Exact Reading Dates Instead of Misleading &quot;Live&quot; Labels
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Many dashboards stamp a green &quot;Live&quot; badge on water readings that were actually recorded months or years ago, confusing officials about how recent the data really is.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Every page and data source card clearly displays the exact date the measurement was taken in the field alongside the date it was imported into the system.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Government portals publish updates on their own schedules (from daily to yearly), so reading dates vary by source.
                </p>
              </div>
            </article>

            {/* Gap B4 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 4</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Blocking Impossible Forecast Numbers When Data Is Incomplete
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Forecast models can produce impossible numbers (like negative water depth) if they are fed faulty sensor readings or run on blocks without enough historical data.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Faulty sensor codes and negative pressure spikes are automatically filtered out, and if a block does not have enough verified sensor history, the page honestly says the forecast is unavailable.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Unusual extreme weather events (such as a record cyclone or cloudburst) can still cause water levels to move outside normal forecast ranges.
                </p>
              </div>
            </article>

            {/* Gap B5 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 5</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Keeping Your Selected Block Synced Across All Pages
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  On many multi-page dashboards, picking a block on the map doesn&apos;t carry over when you switch to charts or scheme planning, forcing you to search for your block all over again.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Clicking a block link on the Overview or Map Explorer carries your block selection (`?block=...`) directly into Monitoring, Risk &amp; Scoring, Interventions, and Alerts.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> You can also switch blocks at any time using the State → District → Block dropdowns on each page.
                </p>
              </div>
            </article>
          </div>
        )}

        {/* TAB CONTENT: CATEGORY C - PLATFORM GAPS */}
        {activeTab === 'platform' && (
          <div className="space-y-8 max-w-4xl">
            {/* Gap C1 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 1</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  All Maps, Wells, and Rain Data in One Place
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Previously, an officer had to open ISRO Bhuvan for maps, IMD for rainfall, and separate CGWB PDF reports for well depths.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Our Map Explorer brings block boundaries, color-coded water stress levels, well depths, rainfall differences, and 90-day forecasts together on a single interactive map.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Active map monitoring currently covers our 43 verified blocks across 9 focus states.
                </p>
              </div>
            </article>

            {/* Gap C2 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 2</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Clear Separation Between Real Well Readings and Future Forecasts
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Mixing up actual physical well measurements with computer forecasts can confuse decision-makers and cause false panic.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Every table and chart clearly labels real measured well depths separately from 90-day and 180-day forecast estimates.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Future forecasts always include a Low–High expected range so users know how much water levels could vary.
                </p>
              </div>
            </article>

            {/* Gap C3 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 3</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Being Honest About Areas Where Well Sensors Are Missing
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Some water portals pretend to have live sensor coverage everywhere in India, even in blocks where no automated digital well sensor has been installed yet.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> We focus strictly on 9 approved states and explicitly display a &quot;Data Gap&quot; or &quot;Forecast Unavailable&quot; message whenever a block lacks verified continuous well sensor readings.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> As state departments install more digital sensors in remote blocks, they can be added directly to the platform.
                </p>
              </div>
            </article>

            {/* Gap C4 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 4</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Connecting Water Problems Directly to Government Schemes
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  Knowing that water is dropping isn&apos;t enough—local officers and panchayat leaders need to know which government scheme can fund the right solution.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Our Interventions workspace matches a block&apos;s water readings directly to schemes like Atal Bhujal Yojana, Jal Jeevan Mission, MGNREGA, and Mission Amrit Sarovar, and pre-fills a project proposal in one click.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Final project budgets and construction plans still require an on-site engineer visit and official approval.
                </p>
              </div>
            </article>

            {/* Gap C5 */}
            <article className="border-t border-border pt-6 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-primary">Problem 5</span>
                  <span className="font-medium text-emerald-700">Status: Working Today</span>
                </div>
                <h3 className="dbim-heading-3 text-text-main">
                  Ready to Connect New Village Rain Gauges and Spring Sensors
                </h3>
              </div>
              <div className="space-y-2.5 text-text-muted">
                <p className="dbim-paragraph leading-relaxed">
                  State water boards are installing new digital well sensors, village rain gauges, and hill-spring monitors every year.
                </p>
                <p className="dbim-paragraph leading-relaxed">
                  <strong>How we solve it:</strong> Our data system is built in modular pieces so new state sensor feeds and hill-spring records can be plugged in without rebuilding the website.
                </p>
                <p className="dbim-paragraph leading-relaxed text-xs">
                  <strong>Important limit to know:</strong> Each new sensor feed goes through automated quality checks before appearing on public maps.
                </p>
              </div>
            </article>
          </div>
        )}
          </div>

          {/* Right Column: Dynamic Architectural Flowchart & Schema Diagram */}
          <div className="lg:col-span-5 sticky top-20">
            <figure className="space-y-3 p-3 bg-surface-alt/40 border border-border rounded">
              {activeTab === 'research' && (
                <>
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded border border-border/80 bg-surface">
                    <Image
                      src="/images/evidence_gap_analysis_infographic.jpg"
                      alt="Combining Well Readings, Rainfall Grids, and Satellite Data"
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 40vw"
                    />
                  </div>
                  <figcaption className="text-xs text-text-muted leading-relaxed">
                    <span className="font-semibold text-text-main">Figure 6.1: Combining Well, Rain &amp; Satellite Data.</span> Bringing together local digital well readings (meters below ground), daily IMD rainfall records, and NASA GRACE-FO regional water storage trends.
                  </figcaption>
                </>
              )}

              {activeTab === 'software' && (
                <>
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded border border-border/80 bg-surface">
                    <Image
                      src="/images/category_b_software_pipeline_flowchart.jpg"
                      alt="Data Cleaning, Block Matching, and Safety Checks Flowchart"
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 40vw"
                    />
                  </div>
                  <figcaption className="text-xs text-text-muted leading-relaxed">
                    <span className="font-semibold text-text-main">Figure 6.2: Data Cleaning &amp; Block Matching Pipeline.</span> How raw government data is checked for errors, matched to official block boundaries, and served safely to the website.
                  </figcaption>
                </>
              )}

              {activeTab === 'platform' && (
                <>
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded border border-border/80 bg-surface">
                    <Image
                      src="/images/category_c_platform_governance_flowchart.jpg"
                      alt="From Water Warning to Local Panchayat & Officer Action"
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 40vw"
                    />
                  </div>
                  <figcaption className="text-xs text-text-muted leading-relaxed">
                    <span className="font-semibold text-text-main">Figure 6.3: From Water Warning to Local Action.</span> How a falling well-water alert moves from monitoring to Gram Panchayat field verification and government scheme approval.
                  </figcaption>
                </>
              )}
            </figure>
          </div>
        </div>

        {/* Primary Scientific References (Unboxed Editorial) */}
        <div className="pt-6 border-t border-border space-y-2 text-xs">
          <p className="font-bold text-text-main">Official Reports &amp; Scientific References Used:</p>
          <ul className="list-disc pl-5 space-y-1 text-text-muted">
            <li>
              Rodell, M., Velicogna, I., &amp; Famiglietti, J. S. (2009). Satellite-based estimates of groundwater depletion in India. <em>Nature</em>, 460(7258), 999-1002.
            </li>
            <li>
              Pai, D. S., Sridhar, L., Rajeevan, M., et al. (2014). Development of a new high spatial resolution (0.25° × 0.25°) daily gridded rainfall data set over India. <em>Mausam</em>, 65(1), 1-18.
            </li>
            <li>
              Central Ground Water Board (2020). <em>Master Plan for Artificial Recharge to Ground Water in India</em>. Ministry of Jal Shakti, Government of India.
            </li>
            <li>
              Central Ground Water Board (2023). <em>National Compilation on Dynamic Ground Water Resources of India, 2023</em>. Department of Water Resources, RD &amp; GR.
            </li>
            <li>
              World Bank (2018). <em>National Groundwater Management Improvement Program (Atal Bhujal Yojana) Project Appraisal Document</em>. Report No: PAD2424.
            </li>
          </ul>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 7: DATA AND TECHNOLOGY */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Data &amp; Technology
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            Where Our Data Comes From, How Often It Updates &amp; Its Limits
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            Good water planning means knowing the difference between a real physical well measurement, a broad regional satellite reading, a 0–100 summary score, and a future forecast estimate.
          </p>
        </div>

        {/* Clean Responsive Table (Unboxed Editorial) */}
        <div className="overflow-x-auto border-t border-b border-border">
          <table className="w-full text-left text-xs border-collapse dbim-table">
            <thead>
              <tr className="border-b border-border bg-subtle text-text-muted font-bold text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4 text-left">Data Source &amp; Agency</th>
                <th className="py-3 px-4 text-left">What It Measures</th>
                <th className="py-3 px-4 text-left">How Often It Updates</th>
                <th className="py-3 px-4 text-left">Area Covered</th>
                <th className="py-3 px-4 text-left">Important Limits to Know</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="py-3 px-4">
                  <div className="font-bold text-text-main">CGWB &amp; State Digital Well Sensors (DWLR)</div>
                  <div className="text-[11px] text-text-muted">Ministry of Jal Shakti &amp; State GWDs</div>
                </td>
                <td className="py-3 px-4 font-mono">Well Water Depth (meters below ground)</td>
                <td className="py-3 px-4">Every 1–6 hours (daily average)</td>
                <td className="py-3 px-4">Single monitoring well</td>
                <td className="py-3 px-4 text-text-muted">
                  Some states have more digital sensors than others; a shallow village well can differ from a deep borewell nearby.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4">
                  <div className="font-bold text-text-main">IMD Daily Rainfall Grids</div>
                  <div className="text-[11px] text-text-muted">India Meteorological Department</div>
                </td>
                <td className="py-3 px-4 font-mono">Daily Rain &amp; 30-Year Difference (mm, %)</td>
                <td className="py-3 px-4">Daily (~1–2 day delay)</td>
                <td className="py-3 px-4">25 km × 25 km weather grid</td>
                <td className="py-3 px-4 text-text-muted">
                  Averages rainfall across a 25 km square, so localized heavy showers on hilly slopes may be smoothed out.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4">
                  <div className="font-bold text-text-main">NASA GRACE-FO Gravity Satellites</div>
                  <div className="text-[11px] text-text-muted">NASA Earth Science / JPL</div>
                </td>
                <td className="py-3 px-4 font-mono">Regional Underground Water Change (cm)</td>
                <td className="py-3 px-4">Monthly (~30–45 day delay)</td>
                <td className="py-3 px-4">100 km × 100 km regional grid</td>
                <td className="py-3 px-4 text-text-muted">
                  Shows whether a large region is gaining or losing underground water; cannot measure a single village well.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4">
                  <div className="font-bold text-text-main">ESA Sentinel-2 Crop &amp; Pond Satellites</div>
                  <div className="text-[11px] text-text-muted">European Space Agency (Copernicus)</div>
                </td>
                <td className="py-3 px-4 font-mono">Crop Greenness (NDVI) &amp; Surface Water</td>
                <td className="py-3 px-4">Every 5 days</td>
                <td className="py-3 px-4">10 m – 20 m field pixels</td>
                <td className="py-3 px-4 text-text-muted">
                  Heavy monsoon clouds can block views; measures surface crop health rather than deep underground water.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4">
                  <div className="font-bold text-text-main">90-Day &amp; 180-Day Well Depth Forecast</div>
                  <div className="text-[11px] text-text-muted">AMRUT DRISHTI Forecast Engine</div>
                </td>
                <td className="py-3 px-4 font-mono">Expected Well Depth &amp; Low–High Range (m)</td>
                <td className="py-3 px-4">90 &amp; 180 days ahead</td>
                <td className="py-3 px-4">Monitored well station / block</td>
                <td className="py-3 px-4 text-text-muted">
                  Early-warning planning estimate; not meant for automatic legal drought declarations without a field check.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 8: GEOGRAPHIC SCOPE */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Where We Operate
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            9 Focus States (43 Monitored Blocks Across 28 Districts)
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            AMRUT DRISHTI currently tracks 43 verified blocks across 28 districts in 9 focus states, covering four major regions of India with very different rainfall and underground rock conditions.
          </p>
        </div>

        {/* Clean DBIM Subheadings & Readable Flowing Paragraphs (Balanced 2-Column Responsive Grid) */}
        <div className="border-t border-border pt-6 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Madhya Pradesh (Central India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Hard-rock plateau region where shallow wells dry up quickly after low monsoon rain. Monitored blocks in Tikamgarh, Chhatarpur, and Gwalior districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Karnataka (South India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Hard-rock farming blocks and river recharge zones. Monitored blocks in Shivamogga and Davanagere districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Telangana (South India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Deccan plateau farming and fast-growing town areas. Monitored blocks in Adilabad, Nizamabad, and Ranga Reddy districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Tamil Nadu (South India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Coastal plains and hard-rock river basins relying on northeast monsoon rain. Monitored blocks in Thoothukudi, Tirunelveli, and Coimbatore districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Rajasthan (North India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Dry desert and semi-arid sandstone blocks with deep, fast-dropping water levels across Jodhpur, Nagaur, Jaipur, and Dausa districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Haryana (North India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Fertile river-plain farming blocks with heavy tube-well pumping for wheat and paddy in Kurukshetra and Kaithal districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Punjab (North India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Intensive tube-well irrigation belt where yearly pumping exceeds natural rainwater refill in Sangrur and Ludhiana districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Meghalaya (Northeast India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Hill-spring and rocky slope blocks that receive heavy monsoon rain but lose water quickly as surface runoff in East Khasi Hills and Ri Bhoi districts.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main flex items-center justify-between">
              <span>Tripura (Northeast India)</span>
              <span className="text-xs font-normal text-text-muted">Well Sensors Active</span>
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Valley blocks with shallow groundwater and seasonal monsoon recharge across Gomati, West Tripura, and Dhalai districts.
            </p>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 9: TRANSPARENT PLATFORM IMPLEMENTATION STATUS */}
      {/* --------------------------------------------------------------------------- */}
      <section id="platform-status" className="space-y-8 scroll-mt-20">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            What Is Live Today vs. Future Plans
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            Honest Platform Readiness Summary
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            We believe in complete honesty about what this platform does today. Below is a clear breakdown of features that are fully working right now, research features with known limits, and items planned for the future.
          </p>
        </div>

        {/* 4-Tier Classification Matrix (Clean Editorial DBIM Grid) */}
        <div className="border-t border-border pt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Tier 1: Implemented & Verified */}
          <div className="space-y-3 border-l-2 border-emerald-600 pl-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Group 1 • Working Today
              </span>
              <h3 className="font-bold text-text-main text-sm">
                Core Features Live in the App
              </h3>
            </div>
            <ul className="text-xs text-text-muted space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                <strong>Well Water Depth Monitoring:</strong> Real CGWB and state digital well sensor histories across 43 blocks, with missing sensor days honestly shown as gaps.
              </li>
              <li>
                <strong>Monsoon Rainfall Tracker:</strong> Daily IMD rainfall comparisons against 30-year averages, dry-spell counts, and 30/60/90-day rainfall outlook.
              </li>
              <li>
                <strong>Interactive Block Map:</strong> Map Explorer covering all 43 monitored blocks across 28 districts in 9 focus states with one-click layer switching.
              </li>
              <li>
                <strong>Data Sources Directory:</strong> Full list of all 16 national satellite, rainfall, map, and state digital well feeds with latest reading dates.
              </li>
              <li>
                <strong>Role Switcher &amp; Safe Demo Alerts:</strong> Switch between Citizen, BDO, Collector, and Panchayat views, and preview local-language SMS/WhatsApp water alerts safely.
              </li>
            </ul>
          </div>

          {/* Tier 2: Implemented with Research / Validation Limitations */}
          <div className="space-y-3 border-l-2 border-amber-600 pl-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Group 2 • Working with Known Limits
              </span>
              <h3 className="font-bold text-text-main text-sm">
                Early-Warning Scores &amp; Forecasts
              </h3>
            </div>
            <ul className="text-xs text-text-muted space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                <strong>90-Day &amp; 180-Day Well Depth Forecasts:</strong> Predicts future well water depth with a Low–High expected range. Helpful for early planning, but not a substitute for an on-site well check.
              </li>
              <li>
                <strong>0–100 Water Stress Score:</strong> Combines well depth, rainfall difference, satellite water storage, and crop greenness to help prioritize block inspections.
              </li>
              <li>
                <strong>Regional Satellite Water Storage (GRACE-FO):</strong> Measures water changes over large ~100 km regions; useful for regional trends but cannot measure a single village well.
              </li>
              <li>
                <strong>Government Scheme Suggestions:</strong> Matches a block&apos;s water readings to national and state water schemes; final budgets require a field engineer survey.
              </li>
            </ul>
          </div>

          {/* Tier 3: In Progress */}
          <div className="space-y-3 border-l-2 border-sky-600 pl-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                Group 3 • In Progress
              </span>
              <h3 className="font-bold text-text-main text-sm">
                Improvements Currently Being Built
              </h3>
            </div>
            <ul className="text-xs text-text-muted space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                <strong>Linking More State Well Sensors to Blocks:</strong> Matching additional state digital well stations directly to village and block boundaries.
              </li>
              <li>
                <strong>Adding Local Rain-Gauge Feeds:</strong> Bringing more block-level rain-gauge readings from the National Water Data Portal into the rainfall tracker.
              </li>
              <li>
                <strong>Local Rock &amp; Soil Refill Rates:</strong> Using local pumping-test data to better estimate how fast hard-rock wells refill after monsoon rains.
              </li>
            </ul>
          </div>

          {/* Tier 4: Planned */}
          <div className="space-y-3 border-l-2 border-slate-500 pl-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                Group 4 • Planned for Future
              </span>
              <h3 className="font-bold text-text-main text-sm">
                Next Steps for Field Deployment
              </h3>
            </div>
            <ul className="text-xs text-text-muted space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                <strong>Direct Link to State Drought Portals:</strong> Connecting AMRUT DRISHTI warnings directly to State Disaster Management Authority dashboards.
              </li>
              <li>
                <strong>Field-Tested Forecast Ranges:</strong> Verifying 90-day forecast accuracy against new seasonal hand-measured well readings across more blocks.
              </li>
              <li>
                <strong>Village Water Committee Mobile Logging:</strong> Letting Gram Panchayat Jal Samiti members upload simple manual well tape readings from their phones.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 10: APPLICATIONS AND POTENTIAL IMPACT */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Who Uses This Platform
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            Built for Citizens, Panchayat Leaders, Officers &amp; Researchers
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            Whether you are checking your block&apos;s well depth or planning district water budgets, AMRUT DRISHTI presents clear evidence in everyday language.
          </p>
        </div>

        {/* Open 2-Column Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-border pt-6">
          <div className="space-y-2">
            <h3 className="font-bold text-text-main text-sm">State &amp; Central Groundwater Departments</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Track which well sensors are active or offline, compare local well depths with NASA satellite storage trends, and review block-by-block water stress across states.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-text-main text-sm">District Collectors &amp; Block Development Officers (BDOs)</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              See which blocks face falling well water and low monsoon rain, and quickly draft proposals for check dams, village ponds, or drinking water protection under matching schemes.
            </p>
          </div>

          <div className="space-y-2 border-t border-border/60 pt-6">
            <h3 className="font-bold text-text-main text-sm">Gram Panchayats &amp; Village Water Committees (Jal Samitis)</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Read local water conditions in simple English or major Indian languages, plan seasonal crop water use, and share easy-to-understand SMS/WhatsApp water advisories.
            </p>
          </div>

          <div className="space-y-2 border-t border-border/60 pt-6">
            <h3 className="font-bold text-text-main text-sm">Water Researchers &amp; Students</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Explore clean 2021–2026 well histories, compare 90-day and 180-day forecast models against seasonal baselines, and check every dataset&apos;s exact source and reading date.
            </p>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 11: SCIENTIFIC TRANSPARENCY */}
      {/* --------------------------------------------------------------------------- */}
      <section className="space-y-6 max-w-4xl border-t border-border pt-8">
        <div className="space-y-1">
          <h2 className="dbim-heading-2 text-text-main">
            Important Safety Rules &amp; Data Honesty
          </h2>
          <p className="dbim-caption text-text-muted">
            Seven simple rules we follow to keep our water information honest and reliable
          </p>
        </div>

        <div className="space-y-5">
          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              1. Forecasts Are Helpful Estimates, Not Guarantees
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Our 90-day and 180-day well depth forecasts show the most likely water depth (P50) along with an optimistic (P10) and cautious (P90) range. They are designed for early planning and must not be used to automatically declare legal emergencies without a field visit.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              2. Good Rainfall Does Not Always Mean Full Wells
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              Even when a block receives normal monsoon rain, water does not always soak deep underground. On steep hills or hard rock, heavy rain often flows away into rivers unless check dams, ponds, or recharge pits slow it down.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              3. Local Pumping and Rock Types Matter
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              How fast a well drops depends on both the underground rock type and how much water farms and towns pump out. Heavy tube-well pumping for crops can cause local wells to drop even in a year with normal rainfall.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              4. We Only Show Blocks with Real Verified Data
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              We only report well depths and forecasts where we have verified government monitoring records matched to official block boundaries. Where data is missing, we clearly mark it as unavailable rather than guessing.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              5. Stress Scores Help Prioritize Field Visits, Not Automatic Bans
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              The 0–100 Water Stress Score is a practical checklist to help officers decide which blocks to inspect first. Any official action—such as funding a check dam or restricting new borewells—always requires an on-site inspection and officer sign-off.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              6. Satellites Measure Large Regions, Wells Measure Local Spots
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              NASA GRACE-FO satellites measure water weight changes across large ~100 km squares. They are great for spotting broad regional water loss, but they cannot replace a physical depth measurement inside your village well.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="dbim-heading-3 text-text-main">
              7. We Never Fill Missing Sensor Days with Fake Numbers
            </h3>
            <p className="dbim-paragraph text-text-muted leading-relaxed">
              When a digital well sensor goes offline for maintenance or loses signal, we leave those dates blank on the chart and label the gap honestly.
            </p>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------------------- */}
      {/* SECTION 12: FINAL CALL TO ACTION */}
      {/* --------------------------------------------------------------------------- */}
      <section className="pt-8 pb-12 border-t border-border text-center space-y-6">
        <div className="max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t('landing.takeNextStep', 'Take the Next Step')}
          </p>
          <h2 className="dbim-heading-2 text-text-main">
            {t('landing.finalTitle')}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            {t('landing.finalSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/explorer"
            className="bg-primary hover:bg-primary-hover text-text-inverted text-sm font-semibold px-6 py-3 rounded transition-colors inline-flex items-center gap-2"
          >
            {t('landing.finalExplorerBtn')}
          </Link>
          <Link
            href="/monitoring"
            className="bg-surface hover:bg-subtle text-text-main border border-border text-sm font-semibold px-5 py-3 rounded transition-colors"
          >
            {t('nav.monitoring', 'View Groundwater Monitoring')}
          </Link>
          <Link
            href="/data-sources"
            className="bg-surface hover:bg-subtle text-text-main border border-border text-sm font-semibold px-5 py-3 rounded transition-colors"
          >
            {t('datasources.title', 'Inspect Data Sources & Methodology')}
          </Link>
          <Link
            href="/overview"
            className="bg-surface hover:bg-subtle text-text-main border border-border text-sm font-semibold px-5 py-3 rounded transition-colors"
          >
            {t('landing.finalOverviewBtn')}
          </Link>
        </div>

        <div className="pt-4 text-xs text-text-muted">
          All data sourced from official public archives. Research models strictly flagged for evaluation.
        </div>
      </section>
    </div>
  );
}
