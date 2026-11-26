'use client';

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { RiskSeverity, BlockData } from '@/lib/types';
import { useRole } from '@/lib/context/RoleContext';
import { canMutateDemoWorkflows, demoRestrictionNotice } from '@/lib/demo/demoPolicy';
import { calculateDescriptiveGss, evaluateGroundwaterIntelligence } from '@/lib/services/scientificEngine';
import { ShieldCheckIcon, ActivityChartIcon, FilterIcon, InfoIcon, CheckCircleIcon } from '@/components/ui/Icons';
import { useLanguage } from '@/lib/context/LanguageContext';
import { ACTIVE_TARGET_BLOCKS, ACTIVE_TARGET_DISTRICTS, mergeWithLiveBlocks, normalizeStateName } from '@/lib/data/allNationwideBlocks';
import { ALL_INDIAN_STATES, ALL_TARGET_STATES, HISTORICAL_REFERENCE_STATES, EXPANSION_INDIAN_STATES, TARGET_REGIONS, isTargetState, getTargetStatesAlphabetically } from '@/lib/data/indiaStates';
import { sortDistrictsAlphabetically, sortBlocksByName, sortBlocksHierarchy } from '@/lib/data/geographicSorting';
import type { BlockForecastResponse, ForecastPoint } from '@/app/api/forecast/route';
import { TermHelp, WhatAmILookingAt } from '@/components/ui/PlainLanguageHelp';

function RiskAssessmentContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const urlBlockParam = searchParams.get('block');
  const { activeRole } = useRole();
  const targetStatesAtoZ = useMemo(() => getTargetStatesAlphabetically(), []);
  const initialFirstState = targetStatesAtoZ[0]?.name || 'Haryana';
  const initialDistricts = useMemo(() => {
    return sortDistrictsAlphabetically(
      ACTIVE_TARGET_DISTRICTS.filter(d => normalizeStateName(d.state) === initialFirstState)
    );
  }, [initialFirstState]);
  const initialFirstDistrict = initialDistricts[0];
  const initialBlocks = useMemo(() => {
    return sortBlocksByName(
      ACTIVE_TARGET_BLOCKS.filter(b => normalizeStateName(b.state) === initialFirstState && b.districtId === initialFirstDistrict?.id)
    );
  }, [initialFirstState, initialFirstDistrict]);
  const initialFirstBlock = initialBlocks[0];

  const [selectedState, setSelectedState] = useState<string>(initialFirstState);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(initialFirstDistrict?.id || 'all');
  const [blocksData, setBlocksData] = useState<BlockData[]>(ACTIVE_TARGET_BLOCKS);
  const [selectedBlockId, setSelectedBlockId] = useState<string>(urlBlockParam || initialFirstBlock?.id || '');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [forecastData, setForecastData] = useState<BlockForecastResponse | null>(null);
  const [isForecastLoading, setIsForecastLoading] = useState<boolean>(true);

  // Forward-Looking Station Forecast Pipeline State (/api/station-forecast)
  const [telemetryStationsList, setTelemetryStationsList] = useState<Array<{
    stationId: string;
    state: string;
    district: string;
    stationName: string;
    latestDate: string;
    horizonDays: number[] | number;
  }>>([]);
  const [selectedStationId, setSelectedStationId] = useState<string>('');
  const [stationForecast90, setStationForecast90] = useState<any | null>(null);
  const [stationForecast180, setStationForecast180] = useState<any | null>(null);
  const [isStationForecastLoading, setIsStationForecastLoading] = useState<boolean>(false);
  const [stationForecastError, setStationForecastError] = useState<string | null>(null);
  const [showHistoricalBenchmark, setShowHistoricalBenchmark] = useState<boolean>(false);

  // Rainfall Intelligence & Forecasting Pipeline State (/api/rainfall)
  const [rainfallData, setRainfallData] = useState<any | null>(null);
  const [isRainfallLoading, setIsRainfallLoading] = useState<boolean>(false);

  const [overrideReason, setOverrideReason] = useState<string>('');
  const [overrideSeverity, setOverrideSeverity] = useState<RiskSeverity>('severe');
  const [overrideApplied, setOverrideApplied] = useState<boolean>(false);
  const [isLive, setIsLive] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetch('/api/geospatial/blocks')
      .then(res => res.json())
      .then(data => {
        if (!active) return;
        if (data.blocks && data.blocks.length > 0) {
          const merged = mergeWithLiveBlocks(data.blocks);
          setBlocksData(merged);
          setIsLive(data.source === 'live_database');
          if (urlBlockParam && merged.some((b: any) => b.id === urlBlockParam)) {
            setSelectedBlockId(urlBlockParam);
            const target = merged.find((b: any) => b.id === urlBlockParam);
            if (target) {
              setSelectedState(target.state);
              setSelectedDistrictId(target.districtId);
            }
          } else if (!selectedBlockId) {
            setSelectedState(initialFirstState);
            if (initialFirstDistrict) setSelectedDistrictId(initialFirstDistrict.id);
            if (initialFirstBlock) setSelectedBlockId(initialFirstBlock.id);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [urlBlockParam]);

  // Load Telemetry Stations List once
  useEffect(() => {
    let active = true;
    fetch('/api/station-forecast?stations=true')
      .then(res => res.json())
      .then(data => {
        if (!active) return;
        if (data.status === 'available' && Array.isArray(data.stations)) {
          setTelemetryStationsList(data.stations);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Filter stations compatible with currently selected geography
  const compatibleStations = useMemo(() => {
    if (!telemetryStationsList.length) return [];
    const block = blocksData.find(b => b.id === selectedBlockId);
    const targetState = block ? normalizeStateName(block.state) : (selectedState !== 'all' ? selectedState : null);
    const targetDistrict = block?.districtName || null;

    if (!targetState) {
      return telemetryStationsList;
    }

    // 1. Try exact district match within state
    if (targetDistrict) {
      const distMatch = telemetryStationsList.filter(s =>
        normalizeStateName(s.state).toLowerCase() === targetState.toLowerCase() &&
        s.district.trim().toLowerCase() === targetDistrict.trim().toLowerCase()
      );
      if (distMatch.length > 0) return distMatch;
    }

    // 2. Fall back to state-level stations
    return telemetryStationsList.filter(s =>
      normalizeStateName(s.state).toLowerCase() === targetState.toLowerCase()
    );
  }, [telemetryStationsList, selectedBlockId, selectedState, blocksData]);

  // Sync selectedStationId when compatible stations change
  useEffect(() => {
    if (compatibleStations.length > 0) {
      if (!selectedStationId || !compatibleStations.some(s => s.stationId === selectedStationId)) {
        setSelectedStationId(compatibleStations[0].stationId);
      }
    } else {
      setSelectedStationId('');
    }
  }, [compatibleStations, selectedStationId]);

  // Load Forward-Looking Station Forecasts (90-day & 180-day) from /api/station-forecast
  useEffect(() => {
    if (!selectedStationId) {
      setStationForecast90(null);
      setStationForecast180(null);
      setIsStationForecastLoading(false);
      setStationForecastError(null);
      return;
    }
    let active = true;
    setIsStationForecastLoading(true);
    setStationForecastError(null);

    Promise.allSettled([
      fetch(`/api/station-forecast?stationId=${encodeURIComponent(selectedStationId)}&horizonDays=90`).then(r => r.json()),
      fetch(`/api/station-forecast?stationId=${encodeURIComponent(selectedStationId)}&horizonDays=180`).then(r => r.json())
    ]).then(([res90, res180]) => {
      if (!active) return;
      if (res90.status === 'fulfilled' && res90.value.status === 'experimental') {
        setStationForecast90(res90.value);
      } else {
        setStationForecast90(null);
      }
      if (res180.status === 'fulfilled' && res180.value.status === 'experimental') {
        setStationForecast180(res180.value);
      } else {
        setStationForecast180(null);
      }
      if (
        (res90.status === 'rejected' || (res90.status === 'fulfilled' && res90.value.status !== 'experimental')) &&
        (res180.status === 'rejected' || (res180.status === 'fulfilled' && res180.value.status !== 'experimental'))
      ) {
        setStationForecastError('Station model output temporarily unavailable or uncalibrated for this station.');
      }
    }).catch(() => {
      if (active) {
        setStationForecastError('Failed to retrieve station forecast.');
      }
    }).finally(() => {
      if (active) {
        setIsStationForecastLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [selectedStationId]);

  // Load Unified Rainfall Intelligence & Forecasting for selected block's district
  useEffect(() => {
    const block = blocksData.find(b => b.id === selectedBlockId);
    if (!block || !block.districtName) {
      setRainfallData(null);
      setIsRainfallLoading(false);
      return;
    }
    let active = true;
    setIsRainfallLoading(true);
    fetch(`/api/rainfall?district=${encodeURIComponent(block.districtName)}&state=${encodeURIComponent(block.state)}`)
      .then(r => r.json())
      .then(d => {
        if (active) {
          if (d.status === 'available') {
            setRainfallData(d);
          } else {
            setRainfallData(null);
          }
        }
      })
      .catch(() => {
        if (active) setRainfallData(null);
      })
      .finally(() => {
        if (active) setIsRainfallLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedBlockId, blocksData]);

  // Load Historical Research Benchmark Forecast for selected block from legacy /api/forecast endpoint
  useEffect(() => {
    if (!selectedBlockId) {
      setForecastData(null);
      setIsForecastLoading(false);
      return;
    }
    let active = true;
    setIsForecastLoading(true);
    const endpoint = `/api/forecast?block=${encodeURIComponent(selectedBlockId)}`;
    fetch(endpoint)
      .then(res => res.json())
      .then(data => {
        if (active) {
          setForecastData(data);
        }
      })
      .catch(() => {
        if (active) {
          setForecastData(null);
        }
      })
      .finally(() => {
        if (active) {
          setIsForecastLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedBlockId]);

  // Derived filtered districts (Sorted alphabetically A-Z)
  const availableDistricts = useMemo(() => {
    const list = selectedState === 'all'
      ? ACTIVE_TARGET_DISTRICTS
      : ACTIVE_TARGET_DISTRICTS.filter(d => normalizeStateName(d.state) === selectedState);
    return sortDistrictsAlphabetically(list);
  }, [selectedState]);

  // Derived filtered blocks (Sorted alphabetically A-Z within hierarchy)
  const filteredBlocks = useMemo(() => {
    const list = blocksData.filter(b => {
      const matchState = selectedState === 'all'
        ? isTargetState(b.state)
        : normalizeStateName(b.state) === selectedState;
      const matchDistrict = selectedDistrictId === 'all' || b.districtId === selectedDistrictId;
      return matchState && matchDistrict;
    });
    return selectedDistrictId === 'all' ? sortBlocksHierarchy(list) : sortBlocksByName(list);
  }, [blocksData, selectedState, selectedDistrictId]);

  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName);
    if (stateName === 'all') {
      setSelectedDistrictId('all');
      const matched = sortBlocksHierarchy(blocksData);
      if (matched.length > 0) {
        setSelectedBlockId(matched[0].id);
        setOverrideApplied(false);
      }
      return;
    }
    const dists = sortDistrictsAlphabetically(
      ACTIVE_TARGET_DISTRICTS.filter(d => normalizeStateName(d.state) === stateName)
    );
    if (dists.length > 0) {
      const firstDist = dists[0];
      setSelectedDistrictId(firstDist.id);
      const blks = sortBlocksByName(
        blocksData.filter(b => normalizeStateName(b.state) === stateName && b.districtId === firstDist.id)
      );
      if (blks.length > 0) {
        setSelectedBlockId(blks[0].id);
        setOverrideApplied(false);
      }
    } else {
      setSelectedDistrictId('all');
    }
  };

  const handleDistrictChange = (distId: string) => {
    setSelectedDistrictId(distId);
    if (distId === 'all') {
      const blks = sortBlocksHierarchy(
        blocksData.filter(b => selectedState === 'all' || normalizeStateName(b.state) === selectedState)
      );
      if (blks.length > 0) {
        setSelectedBlockId(blks[0].id);
        setOverrideApplied(false);
      }
      return;
    }
    const blks = sortBlocksByName(
      blocksData.filter(b => b.districtId === distId)
    );
    if (blks.length > 0) {
      setSelectedBlockId(blks[0].id);
      setOverrideApplied(false);
    }
  };

  const isReadOnly = !canMutateDemoWorkflows(activeRole);
  const restrictionNotice = demoRestrictionNotice(activeRole);
  const selectedBlock = blocksData.find(b => b.id === selectedBlockId) || null;

  const calculatedResult = selectedBlock ? calculateDescriptiveGss(selectedBlock.indicators) : {
    score: null,
    severity: 'gap' as const,
    confidenceInterval: null,
    primaryStressDriver: 'Data inputs missing',
    safeguardNotice: 'Risk score unavailable — Required verified inputs are missing.',
    normalizationBreakdown: { wellDepthNorm: null, rainDeficitNorm: null, graceTwsaNorm: null, ndviNorm: null }
  };

  const effectiveSeverity = overrideApplied ? overrideSeverity : (calculatedResult.severity !== 'gap' ? calculatedResult.severity : (selectedBlock?.riskSeverity ?? 'gap'));

  const handleApplyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutateDemoWorkflows(activeRole) || !selectedBlock) return;
    if (!overrideReason.trim()) return;
    setOverrideApplied(true);

    try {
      await fetch('/api/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-jaldrishti-role': activeRole,
          'x-jaldrishti-district': selectedBlock.districtName,
        },
        body: JSON.stringify({
          actorRole: activeRole,
          action: 'record_risk_override',
          resourceTarget: `block:${selectedBlock.id}`,
          outcome: 'success',
          details: {
            blockName: selectedBlock.name,
            districtName: selectedBlock.districtName,
            originalScore: calculatedResult.score ?? selectedBlock.assessment?.descriptiveStressScore,
            overrideSeverity,
            overrideReason,
          },
        }),
      });
    } catch {
      // Non-blocking for client UX
    }
  };

  return (
    <div className="space-y-6">
      {/* Header - Editorial Layout */}
      <div className="border-b border-border pb-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-muted">
            <span className="font-semibold text-text-main">
              Water Stress Score &amp; Future Forecasts
            </span>
            <span aria-hidden="true">•</span>
            <span>Descriptive Heuristic Baseline (0–100) &amp; ML Depth Forecasting (m bgl)</span>
            <span aria-hidden="true">•</span>
            <span>Latest Reading: {selectedBlock?.indicators.lastUpdatedDate || '2026-10-12'}</span>
          </div>
          <h1 className="dbim-heading-1 text-text-main flex items-center gap-2 flex-wrap mt-1">
            {t('risk.title')}
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-3xl leading-relaxed">
            {t('risk.subtitle')}
          </p>
        </div>
      </div>

      {/* Main Content Layout: Block Selector & Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Block Filter, Water Stress Score Card, Drought Summary & Collapsible Tools (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 border border-border bg-surface space-y-4">
            {isLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-8 bg-subtle w-full"></div>
                <div className="h-32 bg-subtle w-full"></div>
              </div>
            ) : selectedBlock ? (
              <>
                <div className="space-y-2 pb-3 border-b border-border">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-text-main uppercase tracking-wider text-[11px]">1. Choose Block:</span>
                    <span className="text-xs font-semibold text-primary">{selectedBlock.name} ({selectedBlock.state})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-xs">
                    {/* State */}
                    <select
                      value={selectedState}
                      onChange={(e) => handleStateChange(e.target.value)}
                      className="bg-subtle border border-border px-2.5 py-1.5 text-xs font-medium text-text-main focus:outline-none cursor-pointer"
                    >
                      <option value="all">All 9 Active Target States</option>
                      {getTargetStatesAlphabetically().map((st) => (
                        <option key={st.code} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-2 gap-2">
                      {/* District */}
                      <select
                        value={selectedDistrictId}
                        onChange={(e) => handleDistrictChange(e.target.value)}
                        className="bg-subtle border border-border px-2 py-1.5 text-xs font-medium text-text-main focus:outline-none cursor-pointer"
                      >
                        <option value="all">
                          {selectedState === 'all'
                            ? `All Districts`
                            : `All in ${selectedState}`}
                        </option>
                        {availableDistricts.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>

                      {/* Block */}
                      <select
                        value={selectedBlockId}
                        onChange={(e) => {
                          setSelectedBlockId(e.target.value);
                          setOverrideApplied(false);
                        }}
                        className="bg-subtle border border-border px-2 py-1.5 text-xs font-medium text-text-main focus:outline-none cursor-pointer"
                      >
                        {filteredBlocks.map((b: any) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.districtName})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Descriptive Stress Score Display */}
                <div className="py-3 border-b border-border text-center space-y-1.5 bg-subtle/40 px-3">
                  <div className="text-[11px] text-text-muted uppercase font-bold tracking-wider">
                    <span>Descriptive Stress Score (GSS Baseline: 0 to 100)</span>
                  </div>
                  <div className="text-4xl font-extrabold text-primary my-1">
                    {calculatedResult.score !== null ? calculatedResult.score : 'Data Gap'}{' '}
                    {calculatedResult.score !== null && <span className="text-sm font-normal text-text-muted">/ 100</span>}
                  </div>
                  <div>
                    <span className={`inline-block text-xs font-bold px-2.5 py-0.5 border ${
                      effectiveSeverity === 'severe'
                        ? 'bg-red-500/10 text-red-800 border-red-500/30'
                        : effectiveSeverity === 'normal'
                        ? 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                        : effectiveSeverity === 'gap'
                        ? 'bg-subtle text-text-muted border-border'
                        : 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                    }`}>
                      {effectiveSeverity === 'severe' ? 'HIGH CONCERN (70–100)' : effectiveSeverity === 'watch' ? 'NEEDS CHECKING (40–69)' : effectiveSeverity === 'normal' ? 'LOW CONCERN (0–39)' : 'DATA GAP'}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted pt-1">
                    Main Cause: <strong className="text-text-main">{calculatedResult.primaryStressDriver}</strong>
                  </p>
                  <p className="text-[10px] text-text-muted/80">
                    Uncalibrated descriptive index (Not an ML model prediction)
                  </p>
                </div>

                {/* Quick 3-Box Block Water Summary right under the score */}
                {(() => {
                  const intel = evaluateGroundwaterIntelligence(selectedBlock.indicators);
                  return (
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-text-main text-[11px] uppercase tracking-wider">Quick Diagnosis:</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 border ${
                          intel.droughtRisk.category === 'Severe Drought Watch'
                            ? 'bg-red-50 text-red-800 border-red-300'
                            : intel.droughtRisk.category === 'Watch / Moderate Deficit'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}>
                          {intel.droughtRisk.category}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] bg-subtle/60 p-2.5 border border-border">
                        <div>
                          <span className="text-text-muted block text-[10px] uppercase">Well Water Trend</span>
                          <span className="font-bold text-text-main capitalize">{intel.waterAvailability.direction}</span>
                        </div>
                        <div>
                          <span className="text-text-muted block text-[10px] uppercase">Rain Refill Potential</span>
                          <span className="font-bold text-text-main capitalize">{intel.rechargeIntelligence.rechargePotential}</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-text-muted leading-relaxed bg-subtle/30 p-2 border border-border/60">
                        <strong className="text-text-main">Recommended Action: </strong>
                        {intel.actionableSummary}
                      </p>
                    </div>
                  );
                })()}
              </>
            ) : (
              <div className="py-6 text-center text-xs text-text-muted space-y-1">
                <p className="font-semibold text-text-main">No Block Available</p>
                <p>No verified administrative units returned for risk assessment.</p>
              </div>
            )}
          </div>

          {/* Collapsible Human Override Controls */}
          {restrictionNotice && (
            <div role="note" className="bg-status-warningBg border border-status-warning p-2.5 text-xs text-status-warningText">{restrictionNotice}</div>
          )}
          {!isReadOnly && (
            <details className="p-3.5 border border-border bg-surface text-xs">
              <summary className="cursor-pointer font-bold text-text-main flex items-center gap-2">
                <ShieldCheckIcon className="w-4 h-4 text-primary shrink-0" />
                <span>{t('risk.humanOverrideTitle', 'Officer Review & Status Override (Optional)')}</span>
              </summary>
              <div className="mt-3 space-y-2.5 pt-2 border-t border-border">
                <p className="text-[11px] text-text-muted">
                  {t('risk.overrideSubtitle', 'Demo-only control. Adjust the stress level for this session after a local ground inspection.')}
                </p>

                {overrideApplied ? (
                  <div className="p-2.5 bg-status-successBg border border-status-success text-status-successText text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <CheckCircleIcon className="w-4 h-4 text-status-successText" /> {t('risk.overrideSuccessTitle', 'Review Note Held In Memory')}
                    </div>
                    <p>{t('risk.overrideSuccessMsg', 'Status shown for this page session only.')}</p>
                  </div>
                ) : (
                  <form onSubmit={handleApplyOverride} className="space-y-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-main">{t('risk.overrideSeverityLabel', 'Override Severity Level')}:</label>
                      <select
                        value={overrideSeverity}
                        onChange={(e) => setOverrideSeverity(e.target.value as RiskSeverity)}
                        className="w-full bg-subtle border border-border px-2.5 py-1.5 text-xs text-text-main focus:outline-none"
                      >
                        <option value="severe">{t('overview.severeCount', 'High Concern')}</option>
                        <option value="watch">{t('overview.watchCount', 'Needs Checking')}</option>
                        <option value="normal">{t('overview.normalCount', 'Low Concern')}</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-main">{t('risk.reviewRationaleLabel', 'Inspection Note')}:</label>
                      <textarea
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder={t('risk.reviewPlaceholder', 'Enter field inspection observation...')}
                        rows={2}
                        className="w-full bg-subtle border border-border p-2 text-xs text-text-main focus:outline-none"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-text-inverted text-xs font-semibold py-2 transition-colors cursor-pointer"
                    >
                      {t('risk.recordNoteBtn', 'Save Review Note (This Session)')}
                    </button>
                  </form>
                )}
              </div>
            </details>
          )}

          {/* Collapsible System Safety Rules */}
          <details className="p-3.5 border border-border bg-surface text-xs">
            <summary className="cursor-pointer font-bold text-text-main">
              How Scores &amp; Forecasts Work (Safety Rules)
            </summary>
            <div className="mt-2.5 pt-2 border-t border-border divide-y divide-border text-[11px]">
              {[
                ['Score Calculation', 'Combines 4 local signals (well depth, rain, satellite water storage, crop greenness) into a 0–100 score.'],
                ['ML Depth Forecast', 'Predicts future well water depth (m bgl) at a local sensor station. It does not predict the 0–100 stress score.'],
                ['Field Verification', 'Always confirm with local well checks before approving funds or emergency orders.'],
                ['Missing Data Rule', 'If key sensors are missing, the block is marked as a Data Gap instead of guessing a safe score.'],
              ].map(([title, note]) => (
                <div key={title} className="py-1.5">
                  <span className="font-semibold text-text-main block">{title}:</span>
                  <span className="text-text-muted leading-relaxed">{note}</span>
                </div>
              ))}
            </div>
          </details>
        </div>

        {/* Right Column: 3 Clean Stacked Cards (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: How the 0-100 Stress Score Is Calculated (4 Signals) */}
          <div className="p-4 border border-border bg-surface space-y-3">
            <div className="border-b border-border pb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                  Step 1 • Current Water Stress Breakdown
                </span>
                <h2 className="text-sm font-bold text-text-main">
                  How This Block&apos;s 0–100 Water Stress Score Is Calculated
                </h2>
              </div>
              <span className="text-[11px] text-text-muted">
                4 Weighted Signals (Total = 100%)
              </span>
            </div>

            {isLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-10 bg-subtle"></div>
                <div className="h-12 bg-subtle"></div>
                <div className="h-12 bg-subtle"></div>
              </div>
            ) : selectedBlock ? (
              <div className="overflow-x-auto border-t border-b border-border">
                <table className="w-full text-left text-xs border-collapse dbim-table">
                  <thead>
                    <tr className="border-b border-border bg-subtle text-text-muted font-bold text-[11px] uppercase tracking-wider">
                      <th className="py-2 px-2.5 text-left">{t('risk.thIndicator', 'Environmental Indicator')}</th>
                      <th className="py-2 px-2.5 text-right">{t('risk.thCurrentObs', 'Current Observation')}</th>
                      <th className="py-2 px-2.5 text-right">{t('risk.thStressLevel', 'Stress Level')}</th>
                      <th className="py-2 px-2.5 text-right">{t('risk.thBaseWeight', 'Base Weight')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {/* 1. CGWB Well Depth */}
                    <tr className="hover:bg-subtle/40 transition-colors">
                      <td className="py-2.5 px-2.5">
                        <span className="font-bold text-text-main block">
                          {t('risk.cgwbWellWaterDepth', 'CGWB Well Water Depth')}
                        </span>
                        <span className="text-[11px] text-text-muted block">{t('risk.cgwbWellDesc', 'How deep you must dig or drill to reach water (meters below ground level).')}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {selectedBlock.indicators.cgwbWellDepthMbgl !== null ? `${selectedBlock.indicators.cgwbWellDepthMbgl} m bgl` : t('risk.missingData', 'Missing data')}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {calculatedResult.normalizationBreakdown.wellDepthNorm !== null ? `${Math.round(calculatedResult.normalizationBreakdown.wellDepthNorm * 100)}%` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-primary tabular-nums">
                        35%
                      </td>
                    </tr>

                    {/* 2. Rainfall Deficit */}
                    <tr className="hover:bg-subtle/40 transition-colors">
                      <td className="py-2.5 px-2.5">
                        <span className="font-bold text-text-main block">
                          {t('risk.monsoonRainDeficit', 'Monsoon Rainfall Deficit')}
                        </span>
                        <span className="text-[11px] text-text-muted block">{t('risk.monsoonRainDesc', 'How much more or less rain fell compared to the 30-year average.')}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {selectedBlock.indicators.rainfallAnomalyMm !== null ? `${selectedBlock.indicators.rainfallAnomalyMm} mm` : t('risk.missingData', 'Missing data')}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {calculatedResult.normalizationBreakdown.rainDeficitNorm !== null ? `${Math.round(calculatedResult.normalizationBreakdown.rainDeficitNorm * 100)}%` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-primary tabular-nums">
                        30%
                      </td>
                    </tr>

                    {/* 3. GRACE TWSA */}
                    <tr className="hover:bg-subtle/40 transition-colors">
                      <td className="py-2.5 px-2.5">
                        <span className="font-bold text-text-main block">
                          {t('risk.satelliteWaterStorage', 'Satellite Water Storage (GRACE-FO)')}
                        </span>
                        <span className="text-[11px] text-text-muted block">{t('risk.satelliteWaterDesc', 'Regional water gain or loss measured from space (NASA GRACE satellite gravity).')}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {selectedBlock.indicators.graceTwsaCm !== null ? `${selectedBlock.indicators.graceTwsaCm} cm` : t('risk.missingData', 'Missing data')}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {calculatedResult.normalizationBreakdown.graceTwsaNorm !== null ? `${Math.round(calculatedResult.normalizationBreakdown.graceTwsaNorm * 100)}%` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-primary tabular-nums">
                        20%
                      </td>
                    </tr>

                    {/* 4. Sentinel NDVI */}
                    <tr className="hover:bg-subtle/40 transition-colors">
                      <td className="py-2.5 px-2.5">
                        <span className="font-bold text-text-main block">
                          {t('risk.vegetationHealth', 'Vegetation Health (NDVI)')}
                        </span>
                        <span className="text-[11px] text-text-muted block">{t('risk.vegetationDesc', 'How green and healthy crops appear from satellite images (0.0 to 1.0 index).')}</span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {selectedBlock.indicators.sentinelNdvi !== null ? selectedBlock.indicators.sentinelNdvi : t('risk.missingData', 'Missing data')}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums">
                        {calculatedResult.normalizationBreakdown.ndviNorm !== null ? `${Math.round(calculatedResult.normalizationBreakdown.ndviNorm * 100)}%` : 'N/A'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-primary tabular-nums">
                        15%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-text-muted">
                Indicator details unavailable.
              </div>
            )}
          </div>

          {/* Card 2: Forward-Looking Station Water Depth Forecast (90 & 180 Days) */}
          <div className="p-4 border border-border bg-surface space-y-4">
            <div className="border-b border-border pb-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                  Step 2 • Future Well Depth Forecast (90 &amp; 180 Days)
                </span>
                <h2 className="text-sm font-bold text-text-main flex items-center gap-2">
                  <ActivityChartIcon className="w-4 h-4 text-primary" />
                  Station Telemetry Physical Depth Forecast (Forward-Looking)
                </h2>
                <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                  Predicts physical water table depth below ground level (m bgl) at a local sensor station 90 and 180 days ahead. The ML model predicts physical water level depth; it does NOT predict a composite stress index.
                </p>
              </div>
              <span className="text-[11px] font-mono text-text-muted bg-subtle px-2 py-1 shrink-0">
                Target: Depth (m bgl)
              </span>
            </div>

            {/* Geographic Station Selector */}
            <div className="p-2.5 bg-subtle border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <label className="font-semibold text-text-main flex items-center gap-1.5">
                <FilterIcon className="w-3.5 h-3.5 text-primary" />
                <span>Sensor Station ({compatibleStations.length} in {selectedBlock?.districtName || selectedState}):</span>
              </label>
              {compatibleStations.length > 0 && (
                <select
                  value={selectedStationId}
                  onChange={(e) => setSelectedStationId(e.target.value)}
                  className="bg-surface border border-border px-2 py-1 text-xs text-text-main font-mono focus:outline-none max-w-full sm:max-w-md"
                >
                  {compatibleStations.map((st) => (
                    <option key={st.stationId} value={st.stationId}>
                      {st.district} — {st.stationName} ({st.stationId.split('::')[2]})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Station Forecast Content: Live 90-Day & 180-Day Horizons OR Explicit Unavailable State */}
            {isStationForecastLoading ? (
              <div className="space-y-2.5 animate-pulse p-3.5 bg-subtle/40 border border-border">
                <div className="h-4 bg-subtle w-1/3"></div>
                <div className="h-16 bg-subtle w-full"></div>
              </div>
            ) : compatibleStations.length === 0 ? (
              <div className="p-3.5 bg-subtle border border-border text-xs text-text-muted space-y-1">
                <div className="font-bold text-text-main flex items-center gap-1.5">
                  <InfoIcon className="w-4 h-4 text-text-muted" />
                  <span>ML Depth Forecast Unavailable for this Geography</span>
                </div>
                <p className="leading-relaxed">
                  No verified high-frequency groundwater telemetry station is registered in {selectedBlock?.districtName || selectedBlock?.name || 'this district'} ({selectedBlock?.state || selectedState}).
                  Predictions are not extrapolated to uncalibrated regions, and AMRUT DRISHTI does not fall back to stale or unvalidated data when local telemetry is absent.
                </p>
              </div>
            ) : (stationForecast90 || stationForecast180) ? (
              <div className="space-y-3">
                {/* Forward Forecast Quantile Horizon Table */}
                <div className="overflow-x-auto border-t border-b border-border">
                  <table className="w-full text-left text-xs border-collapse dbim-table">
                    <thead>
                      <tr className="border-b border-border bg-subtle text-text-muted font-bold text-[11px] uppercase tracking-wider">
                        <th className="py-2 px-2.5 text-left">Forecast Horizon</th>
                        <th className="py-2 px-2.5 text-right">Observation Origin</th>
                        <th className="py-2 px-2.5 text-right">Future Target Date</th>
                        <th className="py-2 px-2.5 text-right">Predicted Depth (P50)</th>
                        <th className="py-2 px-2.5 text-right">P10–P90 Uncertainty Interval</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {/* 90-Day Horizon */}
                      {stationForecast90 && stationForecast90.status === 'experimental' && (
                        <tr className="hover:bg-subtle/40 transition-colors bg-primary/5 font-medium">
                          <td className="py-2.5 px-2.5">
                            <span className="font-bold text-text-main block">
                              90 Days (3 Months Ahead)
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-right tabular-nums text-text-main">
                            {stationForecast90.originDate}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-text-main tabular-nums">
                            {stationForecast90.targetDate}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-primary tabular-nums">
                            {typeof stationForecast90.prediction?.p50 === 'number'
                              ? `${stationForecast90.prediction.p50.toFixed(2)} m bgl`
                              : 'N/A'}
                          </td>
                          <td className="py-2.5 px-2.5 text-right tabular-nums text-text-main">
                            {typeof stationForecast90.prediction?.p10 === 'number' && typeof stationForecast90.prediction?.p90 === 'number'
                              ? `${stationForecast90.prediction.p10.toFixed(2)} – ${stationForecast90.prediction.p90.toFixed(2)} m`
                              : 'Unavailable'}
                          </td>
                        </tr>
                      )}

                      {/* 180-Day Horizon */}
                      {stationForecast180 && stationForecast180.status === 'experimental' && (
                        <tr className="hover:bg-subtle/40 transition-colors">
                          <td className="py-2.5 px-2.5">
                            <span className="font-bold text-text-main block">
                              180 Days (6 Months Ahead)
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-right tabular-nums text-text-main">
                            {stationForecast180.originDate}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-text-main tabular-nums">
                            {stationForecast180.targetDate}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-primary tabular-nums">
                            {typeof stationForecast180.prediction?.p50 === 'number'
                              ? `${stationForecast180.prediction.p50.toFixed(2)} m bgl`
                              : 'N/A'}
                          </td>
                          <td className="py-2.5 px-2.5 text-right tabular-nums text-text-main">
                            {typeof stationForecast180.prediction?.p10 === 'number' && typeof stationForecast180.prediction?.p90 === 'number'
                              ? `${stationForecast180.prediction.p10.toFixed(2)} – ${stationForecast180.prediction.p90.toFixed(2)} m`
                              : 'Unavailable'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Collapsible Station Details & Historical Benchmark */}
                <details className="text-[11px] text-text-muted pt-1">
                  <summary className="cursor-pointer font-semibold text-primary hover:underline">
                    Show station model details &amp; 2023 historical archive benchmark
                  </summary>
                  <div className="mt-2 p-3 bg-subtle/40 border border-border space-y-2.5">
                    <p className="leading-relaxed">
                      <strong>Station-Level Geographic Coverage Notice:</strong> Forecast generated from 6-hourly sensor readings at <span className="font-mono text-text-main">{selectedStationId}</span>. It represents point-level groundwater depth at this station and is <strong>not an aggregated block-wide spatial average</strong>.
                    </p>

                    <div className="pt-2 border-t border-border/70 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-text-main">Historical Research Benchmark</span>
                        <span className="ml-2 bg-subtle text-text-muted border border-border px-1.5 py-0.5 text-[10px]">
                          Retrospective Archive
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowHistoricalBenchmark(!showHistoricalBenchmark)}
                        className="text-xs text-primary hover:underline font-semibold cursor-pointer"
                      >
                        {showHistoricalBenchmark ? 'Hide Archive Table' : 'View Archive Table'}
                      </button>
                    </div>

                    {showHistoricalBenchmark && (
                      <div className="p-2.5 bg-surface border border-border space-y-2">
                        <div className="text-[11px] text-amber-900 bg-amber-50 p-2 border border-amber-200">
                          <strong>HISTORICAL RESEARCH BENCHMARK — NOT A CURRENT OPERATIONAL PREDICTION:</strong> Evaluated on 2023 CGWB manual well records (<span className="font-mono">GlobalBlockAwareQuantileGB-v1</span>). Archive Origin: <strong>{forecastData?.observationDatesRange?.latest || forecastData?.forecastOriginDate || 'Historical Archive'}</strong>.
                        </div>
                        {isForecastLoading ? (
                          <div className="text-xs text-text-muted">Loading historical archive...</div>
                        ) : forecastData && forecastData.forecasts && forecastData.forecasts.length > 0 ? (
                          <div className="space-y-1.5">
                            <div className="text-[10px] text-text-muted flex flex-wrap gap-3">
                              <span>Status: {forecastData.modelStatus === 'unavailable' ? 'Unavailable' : 'Research Prototype'}</span>
                              <span>Operational Use: {forecastData.operationalEligibility ? 'Eligible' : 'Prohibited (Historical/Research Only)'}</span>
                            </div>
                            <table className="w-full text-left text-[11px] border-collapse">
                              <thead>
                                <tr className="border-b border-border bg-subtle text-text-muted">
                                  <th className="py-1 px-2">Horizon</th>
                                  <th className="py-1 px-2 text-right">Target Period</th>
                                  <th className="py-1 px-2 text-right">Predicted Depth</th>
                                  <th className="py-1 px-2 text-right">P10–P90 Range</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {forecastData.forecasts.map((f: ForecastPoint) => {
                                  const horizonDays = f.forecastHorizonDays ?? (f.forecastHorizonMonths ? f.forecastHorizonMonths * 30 : f.horizonQuarter * 90);
                                  return (
                                    <tr key={f.horizonQuarter}>
                                      <td className="py-1 px-2 font-medium">{horizonDays}d (Q{f.horizonQuarter})</td>
                                      <td className="py-1 px-2 text-right">{f.targetSeason}</td>
                                      <td className="py-1 px-2 text-right font-semibold text-primary">{f.expectedDepthMbgl.toFixed(2)} m bgl</td>
                                      <td className="py-1 px-2 text-right">
                                        {f.uncertaintyInterval.lowerBoundP10Mbgl !== null && f.uncertaintyInterval.upperBoundP90Mbgl !== null
                                          ? `${f.uncertaintyInterval.lowerBoundP10Mbgl.toFixed(2)} – ${f.uncertaintyInterval.upperBoundP90Mbgl.toFixed(2)} m`
                                          : 'N/A'}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="text-xs text-text-muted">No historical benchmark series available for this block.</div>
                        )}
                      </div>
                    )}
                  </div>
                </details>
              </div>
            ) : (
              <div className="p-3 bg-subtle border border-border text-xs text-text-muted space-y-1">
                <div className="font-bold text-text-main flex items-center gap-1.5">
                  <InfoIcon className="w-4 h-4 text-text-muted" />
                  <span>Station Forecast Temporarily Unavailable</span>
                </div>
                <p className="leading-relaxed">
                  {stationForecastError || 'The selected telemetry station did not return valid predictions.'}
                </p>
              </div>
            )}
          </div>

          {/* Card 3: District Rainfall Summary & 30/60/90-Day Rain Outlook */}
          <div className="p-4 border border-border bg-surface space-y-3">
            <div className="border-b border-border pb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                  Step 3 • District Rainfall &amp; Upcoming Rain Outlook
                </span>
                <h2 className="text-sm font-bold text-text-main flex items-center gap-2">
                  <ShieldCheckIcon className="w-4 h-4 text-primary" />
                  {t('risk.rainfallForecastTitle', 'Recent Rainfall & 30/60/90-Day Rain Forecast')}
                </h2>
              </div>
              {rainfallData?.historicalIntelligence && (
                <span className={`text-[10px] font-bold px-2 py-0.5 border ${
                  rainfallData.historicalIntelligence.meteorological_condition.includes('Dry')
                    ? 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                    : 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                }`}>
                  {rainfallData.historicalIntelligence.meteorological_condition.toUpperCase()}
                </span>
              )}
            </div>

            {isRainfallLoading ? (
              <div className="space-y-2 animate-pulse p-3 bg-subtle/40 border border-border">
                <div className="h-4 bg-subtle w-1/3"></div>
                <div className="h-10 bg-subtle w-full"></div>
              </div>
            ) : rainfallData && rainfallData.status === 'available' ? (
              <div className="space-y-3">
                {/* Clean 4-Metric Bar for District Rain */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-2.5 bg-subtle/60 border border-border text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-text-muted block">Last 30 Days Rain</span>
                    <span className="font-bold text-text-main font-mono">
                      {rainfallData.historicalIntelligence.recent_30d_actual_mm} mm
                    </span>
                    <span className="text-[10px] text-text-muted block">
                      Normal: {rainfallData.historicalIntelligence.recent_30d_normal_mm} mm
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-semibold text-text-muted block">Rain Difference</span>
                    <span className={`font-bold font-mono ${rainfallData.historicalIntelligence.recent_30d_anomaly_mm < 0 ? 'text-amber-800' : 'text-emerald-800'}`}>
                      {rainfallData.historicalIntelligence.recent_30d_anomaly_mm > 0 ? '+' : ''}{rainfallData.historicalIntelligence.recent_30d_anomaly_mm} mm
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-semibold text-text-muted block">Dry Days in a Row</span>
                    <span className="font-bold text-text-main font-mono">
                      {rainfallData.historicalIntelligence.current_dry_spell_days} Days
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-semibold text-text-muted block">Chance of Normal Rain</span>
                    <span className="font-bold text-emerald-800 font-mono">
                      {rainfallData.forecast?.event_probabilities
                        ? `${Math.round(rainfallData.forecast.event_probabilities.probability_normal_or_excess * 100)}%`
                        : '—'}
                    </span>
                  </div>
                </div>

                {/* Compact 30d / 60d / 90d Rain Forecast Table */}
                {rainfallData.forecast && rainfallData.forecast.horizons && (
                  <div className="overflow-x-auto border-t border-b border-border">
                    <table className="w-full text-left text-xs border-collapse dbim-table">
                      <thead>
                        <tr className="border-b border-border bg-subtle text-text-muted font-bold text-[11px] uppercase tracking-wider">
                          <th className="py-1.5 px-2.5 text-left">Next Period</th>
                          <th className="py-1.5 px-2.5 text-right">Dates</th>
                          <th className="py-1.5 px-2.5 text-right">Expected Rain</th>
                          <th className="py-1.5 px-2.5 text-right">Normal Rain</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {['30d', '60d', '90d'].map((hz) => {
                          const item = rainfallData.forecast.horizons[hz];
                          if (!item) return null;
                          return (
                            <tr key={hz} className="hover:bg-subtle/40 transition-colors">
                              <td className="py-2 px-2.5 font-bold text-text-main">
                                Next {hz.replace('d', ' Days')}
                              </td>
                              <td className="py-2 px-2.5 text-right tabular-nums text-text-muted text-[11px]">
                                {item.target_period_start} to {item.target_period_end}
                              </td>
                              <td className="py-2 px-2.5 text-right font-bold text-primary tabular-nums">
                                {item.expected_cumulative_rainfall_mm} mm
                              </td>
                              <td className="py-2 px-2.5 text-right tabular-nums text-text-muted">
                                {item.climatological_normal_mm} mm
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 bg-subtle border border-border text-xs text-text-muted">
                No district rainfall forecast series is registered for {selectedBlock?.districtName || 'this district'}.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RiskAssessmentPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-text-muted">Loading Risk Governance Assessment...</div>}>
      <RiskAssessmentContent />
    </Suspense>
  );
}
