'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { INTERVENTION_SCHEMES } from '@/lib/data/schemes';
import { InterventionProposal, UserRole, BlockData } from '@/lib/types';
import { useRole } from '@/lib/context/RoleContext';
import { canMutateDemoWorkflows, demoRestrictionNotice, SCHEME_UNVERIFIED_NOTICE } from '@/lib/demo/demoPolicy';
import { DocumentTextIcon, ShieldCheckIcon, InfoIcon, CheckCircleIcon } from '@/components/ui/Icons';
import { ACTIVE_TARGET_BLOCKS, mergeWithLiveBlocks, normalizeStateName } from '@/lib/data/allNationwideBlocks';
import { ALL_TARGET_STATES, isTargetState } from '@/lib/data/indiaStates';
import { sortBlocksHierarchy } from '@/lib/data/geographicSorting';
import { INITIAL_INTERVENTIONS } from '@/lib/data/interventions';
import { matchInterventionRecommendations, SchemeRecommendationMatch } from '@/lib/services/scientificEngine';
import { detectIntegratedSituation, generateSituationAwareInterventions, IntegratedSituationAssessment, SituationAwareInterventionRecommendation, DetectedSituationType } from '@/lib/services/situationAwareInterventionEngine';
import { useLanguage } from '@/lib/context/LanguageContext';
import { WhatAmILookingAt } from '@/components/ui/PlainLanguageHelp';

const STORAGE_KEY_PROPOSALS = 'jaldrishti_interventions_v1';

/**
 * Helper to translate situation titles & descriptions into simple everyday English.
 */
function getPlainSituationText(assessment: IntegratedSituationAssessment): {
  headline: string;
  explanation: string;
  urgencyLabel: string;
} {
  const rain = assessment.triggeringEvidence.rainfallAnomalyMm;
  const trend = assessment.triggeringEvidence.drawdownRateMperYr;

  const urgencyMap: Record<IntegratedSituationAssessment['urgency'], string> = {
    immediate: 'Needs Immediate Action',
    high: 'High Priority',
    seasonal: 'Plan for Next Season',
    monitoring_only: 'Keep Monitoring',
  };

  const typeMap: Record<DetectedSituationType, { headline: string; explanation: string }> = {
    compounding_drought_and_rapid_drawdown: {
      headline: 'Low Rainfall & Fast-Dropping Groundwater',
      explanation: `This block has both low monsoon rain (${rain !== null && rain !== undefined ? `${rain} mm` : 'deficit'}) and falling well water levels (${trend ? `${Math.abs(trend)} m deeper per year` : 'dropping table'}). Natural rain is not enough to refill the underground water.`,
    },
    severe_groundwater_drawdown_stable_rain: {
      headline: 'Heavy Water Pumping (Water Dropping Despite Normal Rain)',
      explanation: `Rain has been close to normal (${rain ?? 0} mm), but well water is still dropping (${trend ? `${Math.abs(trend)} m deeper per year` : 'falling'}). More water is being pumped out for farming or daily use than nature can refill.`,
    },
    acute_meteorological_drought_watch: {
      headline: 'Low Rainfall Warning (Groundwater Stable for Now)',
      explanation: `This area received much less rain than normal (${rain} mm). Well water levels are holding steady for now, but saving surface rainwater is important before dry months arrive.`,
    },
    favorable_recharge_window: {
      headline: rain !== null && rain !== undefined && rain >= 50
        ? 'Good Rainfall & Natural Recharge Window'
        : 'Normal & Stable Water Conditions',
      explanation: rain !== null && rain !== undefined && rain >= 50
        ? `Above-normal rain (+${rain} mm) gives a great opportunity to capture extra rainwater in village ponds and recharge wells.`
        : 'Groundwater levels and monsoon rainfall are within normal seasonal ranges.',
    },
    conflicting_or_insufficient_evidence: {
      headline: 'Not Enough Data Available Yet',
      explanation: 'Recent well depth and rainfall readings are missing for this block. Local field checks are needed before starting construction works.',
    },
  };

  const chosen = typeMap[assessment.situationType] || {
    headline: assessment.title,
    explanation: assessment.situationSummary,
  };

  return {
    headline: chosen.headline,
    explanation: chosen.explanation,
    urgencyLabel: urgencyMap[assessment.urgency] || 'Plan Ahead',
  };
}

/**
 * Helper to translate scheme recommendation titles & rationales into simple everyday English.
 */
function getPlainRecommendationCopy(rec: SituationAwareInterventionRecommendation): {
  simpleAction: string;
  simpleReason: string;
} {
  if (rec.schemeId === 'sch_atal_bhujal') {
    if (rec.situationType === 'compounding_drought_and_rapid_drawdown') {
      return {
        simpleAction: 'Village Water Security Plan & Recharge Wells',
        simpleReason: 'Helps villages build recharge shafts to push rainwater underground and plan crop water use when both rain is low and wells are dropping.',
      };
    }
    if (rec.situationType === 'severe_groundwater_drawdown_stable_rain') {
      return {
        simpleAction: 'Community Crop-Water Budgeting & Well Monitoring',
        simpleReason: 'Since water is dropping from heavy pumping, this helps farmers plan water-saving irrigation and track local well levels.',
      };
    }
    if (rec.situationType === 'conflicting_or_insufficient_evidence') {
      return {
        simpleAction: 'Install Digital Water Level Recorders & Local Survey',
        simpleReason: 'We need working well sensors and a basic ground check in this block before choosing large construction projects.',
      };
    }
    return {
      simpleAction: 'Regular Seasonal Well Monitoring',
      simpleReason: 'Water levels are stable right now, so emergency groundwater recharge works are not required under this scheme.',
    };
  }

  if (rec.schemeId === 'sch_amrit_sarovar') {
    if (rec.situationType === 'compounding_drought_and_rapid_drawdown' || rec.situationType === 'acute_meteorological_drought_watch') {
      return {
        simpleAction: 'Deepen Village Ponds & Clear Rainwater Channels',
        simpleReason: 'Removing mud (desilting) from village ponds lets them catch and hold as much rainwater as possible during short monsoon showers.',
      };
    }
    if (rec.situationType === 'favorable_recharge_window') {
      return {
        simpleAction: 'Restore Traditional Village Ponds & Spillways',
        simpleReason: 'Good rainfall makes this the best time to repair and fill village ponds so water lasts into the dry season.',
      };
    }
    return {
      simpleAction: 'Standard Village Pond Improvement',
      simpleReason: 'Expands local pond storage capacity for village and livestock water needs.',
    };
  }

  if (rec.schemeId === 'sch_mgnrega_water') {
    if (rec.situationType === 'compounding_drought_and_rapid_drawdown' || rec.situationType === 'acute_meteorological_drought_watch') {
      return {
        simpleAction: 'Build Check Dams, Field Bunds & Farm Ponds',
        simpleReason: 'Uses local rural labor to build small barriers and trenches that slow down rainwater runoff so it soaks into the soil.',
      };
    }
    return {
      simpleAction: 'Small Check Bunds & Soil Conservation Works',
      simpleReason: 'Regular village watershed maintenance to prevent soil erosion and help rainwater soak into farmland.',
    };
  }

  if (rec.schemeId === 'sch_jjm') {
    if (rec.eligible) {
      return {
        simpleAction: 'Protect Deep Drinking Water Borewells & Build Recharge Structures',
        simpleReason: 'Groundwater is deeper than 14 meters, which can cause village drinking water taps to run dry. Builds recharge structures near drinking water sources.',
      };
    }
    return {
      simpleAction: 'Regular Drinking Water Source Check',
      simpleReason: 'Groundwater is shallower than 14 meters, so village drinking water wells are currently within safe depth limits.',
    };
  }

  return {
    simpleAction: rec.interventionType,
    simpleReason: rec.rationale,
  };
}

function InterventionsContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const urlBlockParam = searchParams.get('block');
  const { activeRole } = useRole();

  const [proposals, setProposals] = useState<InterventionProposal[]>(INITIAL_INTERVENTIONS);
  const [selectedProposal, setSelectedProposal] = useState<InterventionProposal | null>(INITIAL_INTERVENTIONS[0] || null);
  const [blocksData, setBlocksData] = useState<BlockData[]>(ACTIVE_TARGET_BLOCKS);
  const [selectedBlockId, setSelectedBlockId] = useState<string>(urlBlockParam || ACTIVE_TARGET_BLOCKS[0]?.id || '');
  const [selectedStateFilter, setSelectedStateFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);

  // Situation-Aware Intelligence States
  const [rainfallIntel, setRainfallIntel] = useState<any | null>(null);
  const [rainfallForecast, setRainfallForecast] = useState<any | null>(null);
  const [groundwaterForecast90, setGroundwaterForecast90] = useState<any | null>(null);
  const [, setIsSituationLoading] = useState<boolean>(false);

  const isReadOnly = !canMutateDemoWorkflows(activeRole);
  const restrictionNotice = demoRestrictionNotice(activeRole, t);

  // New Proposal Form State
  const [title, setTitle] = useState('');
  const [blockId, setBlockId] = useState(ACTIVE_TARGET_BLOCKS[0]?.id || '');
  const [schemeId, setSchemeId] = useState(INTERVENTION_SCHEMES[0].id);
  const [targetVillage, setTargetVillage] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('2000000');
  const [beneficiaries, setBeneficiaries] = useState('3500');
  const [evidenceRationale, setEvidenceRationale] = useState('');
  const [missingEvidence, setMissingEvidence] = useState('');
  const [reviewOwnerRole, setReviewOwnerRole] = useState<UserRole>('district_collector');

  // New Comment State
  const [commentText, setCommentText] = useState('');

  // 1. Client-side Hydration from Server API / PostgreSQL Database
  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [propRes, geoRes] = await Promise.allSettled([
          fetch('/api/interventions', {
            headers: {
              'x-jaldrishti-role': activeRole,
            },
          }),
          fetch('/api/geospatial/blocks')
        ]);

        if (geoRes.status === 'fulfilled' && geoRes.value.ok && active) {
          const geoJson = await geoRes.value.json();
          if (Array.isArray(geoJson.blocks)) {
            const merged = sortBlocksHierarchy(
              mergeWithLiveBlocks(geoJson.blocks).filter(b => isTargetState(b.state))
            );
            setBlocksData(merged);
            if (merged.length > 0 && !blockId) {
              setBlockId(merged[0].id);
            }
          }
        }

        if (propRes.status === 'fulfilled' && propRes.value.ok && active) {
          const json = await propRes.value.json();
          if (Array.isArray(json.proposals) && json.proposals.length > 0) {
            setProposals(json.proposals);
            setSelectedProposal(json.proposals[0]);
            return;
          }
        }
      } catch (err) {
        console.warn('AMRUT DRISHTI: Remote proposals fetch fallback to local store:', err);
      }

      // Local storage fallback for user-authored proposals
      try {
        const saved = localStorage.getItem(STORAGE_KEY_PROPOSALS);
        if (saved && active) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProposals(parsed);
            setSelectedProposal(parsed[0]);
            return;
          }
        }
      } catch {}

      if (active) {
        setProposals(INITIAL_INTERVENTIONS);
        setSelectedProposal(INITIAL_INTERVENTIONS[0] || null);
      }
    }

    loadData().finally(() => {
      if (active) setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  // 2. Query Context Pre-selection from Map Explorer Link
  useEffect(() => {
    if (urlBlockParam && blocksData.length > 0) {
      const validBlock = blocksData.find(b => b.id === urlBlockParam);
      if (validBlock) {
        setSelectedBlockId(validBlock.id);
        setBlockId(validBlock.id);
        const matchingProp = proposals.find(p => p.blockId === validBlock.id);
        if (matchingProp) {
          setSelectedProposal(matchingProp);
        }
      }
    }
  }, [urlBlockParam, proposals, blocksData]);

  // 3. Load Rainfall Intelligence & Station Groundwater Forecast for Selected Block
  useEffect(() => {
    const activeBlock = blocksData.find(b => b.id === selectedBlockId);
    if (!activeBlock) return;
    let active = true;
    setIsSituationLoading(true);

    Promise.allSettled([
      fetch(`/api/rainfall?district=${encodeURIComponent(activeBlock.districtName)}&state=${encodeURIComponent(activeBlock.state)}`).then(r => r.json()),
      fetch('/api/station-forecast?stations=true').then(r => r.json()).then(async (dir) => {
        if (dir.status === 'available' && Array.isArray(dir.stations)) {
          const match = dir.stations.find((s: any) =>
            s.district.toLowerCase() === activeBlock.districtName.toLowerCase() ||
            s.state.toLowerCase() === activeBlock.state.toLowerCase()
          );
          if (match) {
            const fcRes = await fetch(`/api/station-forecast?stationId=${encodeURIComponent(match.stationId)}&horizonDays=90`);
            return fcRes.json();
          }
        }
        return null;
      })
    ]).then(([rainRes, gwRes]) => {
      if (!active) return;
      if (rainRes.status === 'fulfilled' && rainRes.value.status === 'available') {
        setRainfallIntel(rainRes.value.historicalIntelligence || null);
        setRainfallForecast(rainRes.value.forecast || null);
      } else {
        setRainfallIntel(null);
        setRainfallForecast(null);
      }

      if (gwRes.status === 'fulfilled' && gwRes.value && gwRes.value.status === 'experimental') {
        setGroundwaterForecast90(gwRes.value);
      } else {
        setGroundwaterForecast90(null);
      }
    }).catch(() => {
      if (active) {
        setRainfallIntel(null);
        setRainfallForecast(null);
        setGroundwaterForecast90(null);
      }
    }).finally(() => {
      if (active) setIsSituationLoading(false);
    });

    return () => {
      active = false;
    };
  }, [selectedBlockId, blocksData]);

  // Server API & localStorage synchronized persistence helper
  const persistProposal = async (proposal: InterventionProposal, updatedList: InterventionProposal[]) => {
    try {
      localStorage.setItem(STORAGE_KEY_PROPOSALS, JSON.stringify(updatedList));
      setStorageError(null);
    } catch (err) {
      console.warn('AMRUT DRISHTI: localStorage quota issue:', err);
    }

    try {
      const res = await fetch('/api/interventions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-jaldrishti-role': activeRole,
          'x-jaldrishti-district': proposal.districtName,
        },
        body: JSON.stringify({ proposal }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        console.warn('AMRUT DRISHTI: Proposal persistence warning:', errJson.error || res.statusText);
      }
    } catch (err) {
      console.warn('AMRUT DRISHTI: Failed to post proposal to /api/interventions:', err);
    }
  };

  const selectedBlock = blocksData.find(b => b.id === blockId) || blocksData[0] || null;
  const selectedScheme = INTERVENTION_SCHEMES.find(s => s.id === schemeId) || INTERVENTION_SCHEMES[0];

  // Pre-fill proposal modal directly from a recommended scheme card
  const handlePrefillFromScheme = (rec: SituationAwareInterventionRecommendation, blk: BlockData) => {
    const plain = getPlainRecommendationCopy(rec);
    const midpointCost = Math.round((rec.estimatedCostRangeInr[0] + rec.estimatedCostRangeInr[1]) / 2);
    const matchedScheme = INTERVENTION_SCHEMES.find(s => s.id === rec.schemeId);

    setBlockId(blk.id);
    setSchemeId(rec.schemeId);
    setTitle(`${plain.simpleAction} — ${blk.name}`);
    setTargetVillage(`${blk.name} Central Gram Panchayat`);
    setEstimatedCost(String(midpointCost));
    setBeneficiaries('3500');
    setEvidenceRationale(
      `${plain.simpleReason} (Well depth: ${blk.indicators.cgwbWellDepthMbgl ?? 'N/A'} m below ground; Rainfall difference: ${blk.indicators.rainfallAnomalyMm ?? 'N/A'} mm).`
    );
    setMissingEvidence(
      rec.feasibilityConstraints.length > 0
        ? rec.feasibilityConstraints.join(' ')
        : 'Local site check and basic ground survey required before starting work.'
    );
    if (matchedScheme) {
      setReviewOwnerRole(matchedScheme.reviewOwnerRole as UserRole);
    }
    setShowNewModal(true);
  };

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutateDemoWorkflows(activeRole) || !selectedBlock) return;
    const newProp: InterventionProposal = {
      id: `prop_${Date.now()}`,
      title: title || `Water Conservation Work for ${selectedBlock.name}`,
      blockId: selectedBlock.id,
      blockName: selectedBlock.name,
      districtName: selectedBlock.districtName,
      schemeId: selectedScheme.id,
      schemeName: selectedScheme.name,
      proposedByRole: activeRole,
      proposedByName: `${activeRole.toUpperCase()} Office`,
      targetVillage: targetVillage || `${selectedBlock.name} Central Panchayat`,
      estimatedCostInr: parseInt(estimatedCost) || 1500000,
      beneficiariesCount: parseInt(beneficiaries) || 2000,
      evidenceRationale: evidenceRationale || `Based on well depth (${selectedBlock.indicators?.cgwbWellDepthMbgl ?? 'N/A'} m below ground) and rainfall difference (${selectedBlock.indicators?.rainfallAnomalyMm ?? 'N/A'} mm).`,
      missingEvidenceNotes: missingEvidence || 'Field survey required before starting work.',
      reviewOwnerRole: reviewOwnerRole,
      reviewOwnerName: `${reviewOwnerRole.toUpperCase()} Office`,
      status: 'under_review',
      createdDate: new Date().toISOString().split('T')[0],
      lastUpdatedDate: new Date().toISOString().split('T')[0],
      comments: [
        {
          authorName: 'System User',
          authorRole: activeRole,
          date: new Date().toISOString().split('T')[0],
          text: 'Proposal created and submitted for officer review.'
        }
      ]
    };

    const updatedList = [newProp, ...proposals];
    setProposals(updatedList);
    setSelectedProposal(newProp);
    persistProposal(newProp, updatedList);
    setShowNewModal(false);
  };

  const handleUpdateStatus = (newStatus: InterventionProposal['status']) => {
    if (!canMutateDemoWorkflows(activeRole) || !selectedProposal) return;
    let modifiedTarget: InterventionProposal | null = null;
    const updated = proposals.map(p => {
      if (p.id === selectedProposal.id) {
        modifiedTarget = {
          ...p,
          status: newStatus,
          lastUpdatedDate: new Date().toISOString().split('T')[0]
        };
        return modifiedTarget;
      }
      return p;
    });
    setProposals(updated);
    if (modifiedTarget) {
      setSelectedProposal(modifiedTarget);
      persistProposal(modifiedTarget, updated);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY_PROPOSALS, JSON.stringify(updated));
      } catch {}
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutateDemoWorkflows(activeRole) || !selectedProposal) return;
    if (!commentText.trim()) return;

    const newComment = {
      authorName: 'Authorized Reviewer',
      authorRole: activeRole,
      date: new Date().toISOString().split('T')[0],
      text: commentText
    };

    let modifiedTarget: InterventionProposal | null = null;
    const updated = proposals.map(p => {
      if (p.id === selectedProposal.id) {
        modifiedTarget = {
          ...p,
          comments: [...p.comments, newComment],
          lastUpdatedDate: new Date().toISOString().split('T')[0]
        };
        return modifiedTarget;
      }
      return p;
    });

    setProposals(updated);
    if (modifiedTarget) {
      setSelectedProposal(modifiedTarget);
      persistProposal(modifiedTarget, updated);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY_PROPOSALS, JSON.stringify(updated));
      } catch {}
    }
    setCommentText('');
  };

  const getStatusBadgeClass = (status: InterventionProposal['status']) => {
    switch (status) {
      case 'approved':
      case 'in_execution':
        return 'badge-normal';
      case 'under_review':
      case 'field_verification_requested':
        return 'badge-watch';
      case 'rejected':
        return 'badge-severe';
      default:
        return 'badge-gap';
    }
  };

  const currentBlock: BlockData | null = blocksData.find(b => b.id === selectedBlockId) || blocksData[0] || null;
  const legacyRecommendations: SchemeRecommendationMatch[] = currentBlock ? matchInterventionRecommendations(currentBlock) : [];
  void legacyRecommendations;

  // Situation Assessment integrating groundwater observations, telemetry forecast, and unified rainfall
  const situationAssessment: IntegratedSituationAssessment | null = currentBlock
    ? detectIntegratedSituation(currentBlock, rainfallIntel, rainfallForecast, groundwaterForecast90)
    : null;
  const situationInterventions: SituationAwareInterventionRecommendation[] = situationAssessment
    ? generateSituationAwareInterventions(situationAssessment)
    : [];

  const filteredProposals = proposals.filter(p => {
    if (selectedStateFilter === 'all') return true;
    const b = blocksData.find(blk => blk.id === p.blockId);
    return b ? normalizeStateName(b.state) === selectedStateFilter : true;
  });

  return (
    <div className="space-y-8">
      {storageError && (
        <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded text-xs font-semibold flex items-center justify-between">
          <span>{storageError}</span>
          <button onClick={() => setStorageError(null)} className="text-amber-700 hover:text-amber-900 font-bold ml-2">×</button>
        </div>
      )}

      {restrictionNotice && (
        <div role="note" className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded text-xs font-semibold">
          {restrictionNotice}
        </div>
      )}

      {/* Page Header */}
      <div className="border-b border-border pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted mb-2">
            <span className="font-semibold text-text-main">
              {t('interventions.workspace', 'Water Action & Scheme Planning')}
            </span>
            <span aria-hidden="true">•</span>
            <span>{t('interventions.guidelines', 'Atal Bhujal • Jal Jeevan Mission • MGNREGA • Amrit Sarovar')}</span>
          </div>
          <h1 className="dbim-heading-1 text-text-main flex items-center gap-2 flex-wrap">
            <DocumentTextIcon className="w-6 h-6 text-primary" /> {t('interventions.title', 'Water Conservation Actions & Schemes')}
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1.5 max-w-3xl leading-relaxed">
            {t('interventions.subtitle', 'Find out which government water schemes fit your block based on local well depth and rainfall, then draft or review action proposals.')}
          </p>
        </div>

        {!isReadOnly && (
          <button
            onClick={() => setShowNewModal(true)}
            className="bg-primary hover:bg-primary-hover text-text-inverted text-xs font-semibold px-4 py-2.5 transition-colors flex items-center gap-2 cursor-pointer shrink-0"
          >
            {t('interventions.draftBtn', '+ Create New Proposal')}
          </button>
        )}
      </div>

      {/* ===================================================================== */}
      {/* STEP 1: BLOCK DIAGNOSIS & SUGGESTED GOVERNMENT SCHEMES                */}
      {/* ===================================================================== */}
      <section
        aria-labelledby="scientific-recommendations-title"
        className="p-5 border border-border bg-surface space-y-5"
        data-testid="intervention-recommendations-panel"
      >
        {/* Step 1 Header & Block Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Step 1 of 2 • Check Block Water Situation
            </span>
            <h2 id="scientific-recommendations-title" className="text-base font-bold text-text-main mt-0.5">
              {t('interventions.recomTitle', 'Suggested Water Schemes for Your Block')}
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Select a block on the right to see its current water condition and which government schemes can help.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 bg-subtle p-2 border border-border">
            <label htmlFor="block-recom-select" className="text-xs font-semibold text-text-main shrink-0">
              {t('interventions.selectedBlock', 'Choose Block:')}
            </label>
            <select
              id="block-recom-select"
              value={selectedBlockId}
              onChange={(e) => {
                setSelectedBlockId(e.target.value);
                setBlockId(e.target.value);
              }}
              className="bg-surface border border-border px-2.5 py-1.5 text-xs font-medium text-text-main focus:outline-none cursor-pointer max-w-[240px]"
            >
              {blocksData.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.districtName}, {b.state})
                </option>
              ))}
            </select>

            {currentBlock && (
              <span className={`text-[11px] font-bold px-2 py-1 border ${
                currentBlock.riskSeverity === 'severe'
                  ? 'bg-red-500/10 text-red-800 border-red-500/30'
                  : currentBlock.riskSeverity === 'watch'
                  ? 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
              }`}>
                {t('interventions.stressLabel', 'STRESS:')} {currentBlock.riskSeverity === 'severe' ? t('severity.severe', 'High Concern') : currentBlock.riskSeverity === 'watch' ? t('severity.watch', 'Needs Checking') : t('overview.lowConcern', 'Low Concern')}
              </span>
            )}
          </div>
        </div>

        {currentBlock && situationAssessment ? (() => {
          const plainSituation = getPlainSituationText(situationAssessment);
          const ev = situationAssessment.triggeringEvidence;

          return (
            <div className="space-y-5">
              {/* Unified Block Water Situation Box (Merged from 2 duplicate boxes into 1 clean strip) */}
              <div className="p-4 border border-primary/30 bg-primary/5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-primary text-text-inverted px-2 py-0.5">
                        Water Situation in {currentBlock.name}
                      </span>
                      <h3 className="text-sm font-bold text-text-main">
                        {plainSituation.headline}
                      </h3>
                    </div>
                    <p className="text-xs text-text-main leading-relaxed pt-0.5">
                      {plainSituation.explanation}
                    </p>
                  </div>

                  <span className={`text-[11px] font-bold px-2.5 py-1 border shrink-0 self-start sm:self-center ${
                    situationAssessment.urgency === 'immediate'
                      ? 'bg-red-500/10 text-red-800 border-red-500/30'
                      : situationAssessment.urgency === 'high'
                      ? 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                      : 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                  }`}>
                    {plainSituation.urgencyLabel}
                  </span>
                </div>

                {/* Single Clean 4-Metric Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface p-3 border border-border text-xs">
                  <div>
                    <span className="text-text-muted block text-[11px] font-medium">Current Well Depth</span>
                    <span className="font-mono text-sm font-bold text-text-main">
                      {ev.groundwaterDepthMbgl !== null && ev.groundwaterDepthMbgl !== undefined
                        ? `${ev.groundwaterDepthMbgl} m`
                        : 'No Data'}
                    </span>
                    <span className="block text-[10px] text-text-muted">Meters below ground</span>
                  </div>

                  <div>
                    <span className="text-text-muted block text-[11px] font-medium">Yearly Water Change</span>
                    <span className="font-mono text-sm font-bold text-text-main">
                      {ev.drawdownRateMperYr !== null && ev.drawdownRateMperYr !== undefined
                        ? `${ev.drawdownRateMperYr} m/yr`
                        : 'Not Available'}
                    </span>
                    <span className="block text-[10px] text-text-muted">
                      {ev.drawdownRateMperYr !== null && ev.drawdownRateMperYr !== undefined
                        ? (ev.drawdownRateMperYr < 0 ? 'Dropping each year' : 'Rising / steady')
                        : 'Multi-year rate'}
                    </span>
                  </div>

                  <div>
                    <span className="text-text-muted block text-[11px] font-medium">Rainfall Difference</span>
                    <span className="font-mono text-sm font-bold text-text-main">
                      {ev.rainfallAnomalyMm !== null && ev.rainfallAnomalyMm !== undefined
                        ? `${ev.rainfallAnomalyMm > 0 ? '+' : ''}${ev.rainfallAnomalyMm} mm`
                        : 'No Data'}
                    </span>
                    <span className="block text-[10px] text-text-muted">Compared to normal rain</span>
                  </div>

                  <div>
                    <span className="text-text-muted block text-[11px] font-medium">90-Day Depth Forecast</span>
                    <span className="font-mono text-sm font-bold text-primary">
                      {typeof ev.predictedDepthHorizon90d === 'number'
                        ? `${ev.predictedDepthHorizon90d.toFixed(2)} m`
                        : 'Not Available'}
                    </span>
                    <span className="block text-[10px] text-text-muted">Expected depth in 3 months</span>
                  </div>
                </div>

                {/* Collapsible Extra Technical Details */}
                <details className="text-[11px] text-text-muted pt-1">
                  <summary className="cursor-pointer font-semibold text-primary hover:underline">
                    Show extra satellite readings &amp; how this situation was detected
                  </summary>
                  <div className="mt-2 p-2.5 bg-surface border border-border space-y-1.5">
                    <div className="flex flex-wrap gap-x-6 gap-y-1">
                      <span>
                        <strong>Surface Water Index (NDWI):</strong>{' '}
                        {currentBlock.indicators.sentinelNdwi !== null ? currentBlock.indicators.sentinelNdwi : 'Not available'}
                      </span>
                      <span>
                        <strong>Topsoil Moisture (SMAP):</strong>{' '}
                        {currentBlock.indicators.smapSoilMoisture !== null ? `${currentBlock.indicators.smapSoilMoisture} m³/m³` : 'Not available'}
                      </span>
                      <span>
                        <strong>Last Observation Date:</strong>{' '}
                        {currentBlock.indicators.lastUpdatedDate || '2026-10-12'}
                      </span>
                    </div>
                    <p>
                      <strong>How this was matched:</strong> {situationAssessment.ruleExplanation}
                    </p>
                  </div>
                </details>
              </div>

              {/* 4 Clean Scheme Recommendation Cards */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="text-xs font-bold text-text-main uppercase tracking-wider">
                    4 Government Schemes Checked for {currentBlock.name}
                  </h3>
                  <span className="text-[11px] text-text-muted">
                    Sorted from highest match to lowest
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {situationInterventions.map((rec) => {
                    const plain = getPlainRecommendationCopy(rec);
                    return (
                      <div
                        key={rec.id}
                        className={`p-4 border flex flex-col justify-between space-y-3 ${
                          rec.eligible
                            ? 'border-border bg-surface'
                            : 'border-border/70 bg-subtle/30 opacity-85'
                        }`}
                      >
                        <div className="space-y-2">
                          {/* Top Badge Row */}
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className={`text-[11px] font-bold px-2 py-0.5 border inline-flex items-center gap-1 ${
                              rec.eligible
                                ? 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                                : 'bg-subtle text-text-muted border-border'
                            }`}>
                              {rec.eligible ? (
                                <>
                                  <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>Recommended for This Block</span>
                                </>
                              ) : (
                                <span>Not Needed Right Now</span>
                              )}
                            </span>
                            <span className="text-[11px] font-mono text-text-muted">
                              Match Score: <strong>{rec.priorityScore}/100</strong>
                            </span>
                          </div>

                          {/* Scheme Name & Plain-English Action Title */}
                          <div>
                            <span className="text-[11px] font-semibold text-primary block">
                              {rec.schemeName}
                            </span>
                            <h4 className="text-sm font-bold text-text-main mt-0.5">
                              {plain.simpleAction}
                            </h4>
                          </div>

                          {/* Plain-English Explanation */}
                          <p className="text-xs text-text-muted leading-relaxed">
                            {plain.simpleReason}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-border space-y-2.5 text-xs">
                          <div className="grid grid-cols-2 gap-2 bg-subtle/60 p-2 border border-border/80 text-[11px]">
                            <div>
                              <span className="text-text-muted block">Typical Funding:</span>
                              <span className="font-mono font-bold text-text-main">
                                ₹{(rec.estimatedCostRangeInr[0] / 100000).toFixed(1)}L – ₹{(rec.estimatedCostRangeInr[1] / 100000).toFixed(1)}L
                              </span>
                            </div>
                            <div>
                              <span className="text-text-muted block">Who Approves:</span>
                              <span className="font-semibold text-text-main">
                                {rec.requiredApprovalAuthority}
                              </span>
                            </div>
                          </div>

                          {/* Collapsible Field Requirements & Progress Check */}
                          <details className="text-[11px] text-text-muted">
                            <summary className="cursor-pointer font-medium text-text-main hover:text-primary">
                              What to check before starting &amp; how to track progress
                            </summary>
                            <div className="mt-1.5 p-2 bg-subtle/40 border border-border space-y-1.5">
                              {rec.feasibilityConstraints.length > 0 && (
                                <div>
                                  <span className="font-semibold text-text-main block">Before starting work:</span>
                                  <ul className="list-disc list-inside space-y-0.5">
                                    {rec.feasibilityConstraints.map((c, idx) => (
                                      <li key={idx}>{c}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              <div>
                                <span className="font-semibold text-text-main">How to measure success: </span>
                                <span>{rec.measurableMonitoringIndicator}</span>
                              </div>
                            </div>
                          </details>

                          {/* 1-Click Action Button to Pre-fill Proposal */}
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => handlePrefillFromScheme(rec, currentBlock)}
                              className={`w-full py-2 px-3 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                                rec.eligible
                                  ? 'bg-primary hover:bg-primary-hover text-text-inverted'
                                  : 'bg-subtle hover:bg-subtle/80 text-text-main border border-border'
                              }`}
                            >
                              <span>Draft Proposal with This Scheme</span>
                              <span aria-hidden="true">→</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mandatory Pre-Feasibility Disclaimer (Kept concise at bottom of Step 1) */}
              <div className="p-2.5 bg-subtle/70 border border-border text-[11px] text-text-muted leading-relaxed">
                <strong>Important Note:</strong>{' '}
                {t('interventions.prefeasibilityDisclaimer', 'Rule-Based Pre-feasibility Suggestion — Detailed Project Report (DPR) and field hydrogeological survey required before financial sanction.')}
              </div>
            </div>
          );
        })() : (
          <div className="p-6 text-center text-xs text-text-muted italic bg-subtle/30 border border-border">
            Choose a block above to see its water condition and suggested government schemes.
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* STEP 2: ACTIVE PROPOSALS & OFFICER REVIEW                             */}
      {/* ===================================================================== */}
      <section className="space-y-4 pt-2">
        <div className="border-b border-border pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Step 2 of 2 • Review &amp; Approve Local Projects
            </span>
            <h2 className="text-base font-bold text-text-main mt-0.5">
              Submitted Water Conservation Proposals
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Click any proposal on the left to read its full details, add officer notes, or update its approval status on the right.
            </p>
          </div>

          {!isReadOnly && (
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer self-start sm:self-center"
            >
              + Create a custom proposal
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Proposals List (5 cols) */}
          <div className="lg:col-span-5 space-y-4 border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
              <h3 className="text-xs font-bold text-text-main uppercase tracking-wider">
                {t('interventions.activeProposals', 'Active Proposals')} ({filteredProposals.length})
              </h3>
              <select
                value={selectedStateFilter}
                onChange={(e) => setSelectedStateFilter(e.target.value)}
                aria-label="Filter proposals by state"
                className="bg-subtle border border-border px-2 py-1 text-xs font-medium text-text-main focus:outline-none cursor-pointer"
              >
                <option value="all">{t('overview.allStates', 'All 9 Active Target States')}</option>
                {ALL_TARGET_STATES.map(st => (
                  <option key={st.code} value={st.name}>{st.name}</option>
                ))}
              </select>
            </div>

            {isLoading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 bg-subtle"></div>
                <div className="h-16 bg-subtle"></div>
              </div>
            ) : filteredProposals.length > 0 ? (
              <div className="divide-y divide-border border-y border-border">
                {filteredProposals.map((prop) => {
                  const isSelected = selectedProposal?.id === prop.id;
                  return (
                    <button
                      key={prop.id}
                      onClick={() => setSelectedProposal(prop)}
                      className={`w-full text-left py-3 px-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary/5 border-l-4 border-l-primary'
                          : 'hover:bg-subtle/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-text-main line-clamp-1">
                          {t(`interventions.${prop.id}.title`, prop.title)}
                        </span>
                        <span className={`text-[11px] font-semibold shrink-0 ${getStatusBadgeClass(prop.status)}`}>
                          ● {t(`status.${prop.status}`, prop.status.replace('_', ' ').toUpperCase())}
                        </span>
                      </div>

                      <div className="text-[11px] text-text-muted mt-1 flex items-center justify-between">
                        <span>{prop.blockName} Block ({prop.districtName})</span>
                        <span className="font-semibold text-text-main">
                          ₹{(prop.estimatedCostInr / 100000).toFixed(1)} {t('interventions.lakhs', 'Lakhs')}
                        </span>
                      </div>

                      <div className="text-[11px] text-primary font-medium mt-0.5">
                        {prop.schemeName}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-text-muted space-y-1">
                <p className="font-semibold text-text-main">No Proposals Found</p>
                <p>Change the state filter above or click &apos;+ Create New Proposal&apos; to add one.</p>
              </div>
            )}

            {/* Collapsible Government Scheme Reference Drawer (Replaces giant duplicate list) */}
            <details className="pt-2 border-t border-border text-xs">
              <summary className="cursor-pointer font-semibold text-text-main hover:text-primary flex items-center gap-1.5">
                <ShieldCheckIcon className="w-4 h-4 text-primary shrink-0" />
                <span>{t('interventions.supportedSchemes', 'Reference: Government Scheme Caps & Rules')} (4)</span>
              </summary>
              <div className="mt-3 space-y-2.5">
                <p className="text-[11px] text-amber-900 bg-amber-50 p-2 border border-amber-200 leading-relaxed">
                  {t('interventions.schemesNotice', SCHEME_UNVERIFIED_NOTICE)}
                </p>
                <div className="divide-y divide-border border-y border-border">
                  {INTERVENTION_SCHEMES.map((sch) => (
                    <div key={sch.id} className="py-2 space-y-0.5">
                      <div className="flex justify-between font-bold text-text-main text-[11px]">
                        <span>{sch.name}</span>
                        <span className="text-primary">
                          Max Cap: ₹{(sch.maxSanctionUnitAmountInr / 100000).toFixed(1)}L
                        </span>
                      </div>
                      <p className="text-[11px] text-text-muted leading-snug">
                        {t(`scheme.${sch.id}.focus`, sch.primaryFocus)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </details>
          </div>

          {/* Right Column: Selected Proposal Review Panel (7 cols) */}
          <div className="lg:col-span-7 border border-border bg-surface p-5 space-y-5">
            {isLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-6 bg-subtle w-1/3"></div>
                <div className="h-8 bg-subtle w-2/3"></div>
                <div className="h-4 bg-subtle w-1/2"></div>
              </div>
            ) : selectedProposal ? (
              <>
                {/* Header & Officer Status Actions */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-border">
                  <div className="space-y-1">
                    <span className={`text-xs font-semibold ${getStatusBadgeClass(selectedProposal.status)}`}>
                      ● {t('interventions.statusLabel', 'STATUS')}: {t(`status.${selectedProposal.status}`, selectedProposal.status.replace('_', ' ').toUpperCase())}
                    </span>
                    <h3 className="text-lg font-bold text-text-main">
                      {t(`interventions.${selectedProposal.id}.title`, selectedProposal.title)}
                    </h3>
                    <p className="text-xs text-text-muted">
                      Submitted by <strong>{selectedProposal.proposedByName}</strong> on {selectedProposal.createdDate} • ID: <span className="font-mono">{selectedProposal.id}</span>
                    </p>
                  </div>

                  {/* Status Action Buttons */}
                  {!isReadOnly && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleUpdateStatus('under_review')}
                        className="px-2.5 py-1.5 bg-subtle hover:bg-subtle/80 text-text-main text-xs font-semibold border border-border cursor-pointer"
                      >
                        {t('interventions.underReview', 'Mark Under Review')}
                      </button>
                      <button
                        onClick={() => handleUpdateStatus('field_verification_requested')}
                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold border border-amber-300 cursor-pointer"
                      >
                        {t('interventions.requestSurvey', 'Ask for Field Survey')}
                      </button>
                      <button
                        onClick={() => handleUpdateStatus('approved')}
                        className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        {t('interventions.approveProposal', 'Approve Proposal')}
                      </button>
                    </div>
                  )}
                </div>

                {/* Key Proposal Facts in One Clean 4-Box Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-subtle/50 p-3 border border-border text-xs">
                  <div>
                    <span className="text-text-muted block text-[11px]">Village / Location</span>
                    <div className="font-bold text-text-main mt-0.5">{selectedProposal.targetVillage}</div>
                    <div className="text-[11px] text-text-muted">{selectedProposal.blockName}, {selectedProposal.districtName}</div>
                  </div>

                  <div>
                    <span className="text-text-muted block text-[11px]">Government Scheme</span>
                    <div className="font-bold text-primary mt-0.5">{selectedProposal.schemeName}</div>
                  </div>

                  <div>
                    <span className="text-text-muted block text-[11px]">Estimated Cost &amp; Reach</span>
                    <div className="font-bold text-text-main mt-0.5">
                      ₹{(selectedProposal.estimatedCostInr / 100000).toFixed(1)} Lakhs
                    </div>
                    <div className="text-[11px] text-text-muted">
                      Helps ~{selectedProposal.beneficiariesCount.toLocaleString()} residents
                    </div>
                  </div>

                  <div>
                    <span className="text-text-muted block text-[11px]">Reviewing Officer</span>
                    <div className="font-bold text-text-main mt-0.5">{selectedProposal.reviewOwnerName}</div>
                    <div className="text-[11px] text-text-muted">
                      {t(`role.${selectedProposal.reviewOwnerRole}`, selectedProposal.reviewOwnerRole.toUpperCase())}
                    </div>
                  </div>
                </div>

                {/* Why This Work Is Needed & Field Checks Needed (Side-by-Side on Desktop) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-subtle/30 border border-border space-y-1.5">
                    <span className="font-bold text-text-main block">
                      Why This Work Is Needed (Water Evidence):
                    </span>
                    <p className="text-text-muted leading-relaxed">
                      {t(`interventions.${selectedProposal.id}.rationale`, selectedProposal.evidenceRationale)}
                    </p>
                  </div>

                  <div className="p-3.5 bg-amber-50/70 border border-amber-200 space-y-1.5">
                    <span className="font-bold text-amber-950 flex items-center gap-1.5">
                      <InfoIcon className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Field Checks Needed Before Final Approval:</span>
                    </span>
                    <p className="text-amber-900 leading-relaxed">
                      {selectedProposal.missingEvidenceNotes
                        ? t(`interventions.${selectedProposal.id}.missingNotes`, selectedProposal.missingEvidenceNotes)
                        : 'Standard on-site inspection required before releasing funds.'}
                    </p>
                  </div>
                </div>

                {/* Officer Notes & Approval History */}
                <div className="space-y-3 pt-3 border-t border-border">
                  <h4 className="text-xs font-bold text-text-main">
                    Officer Notes &amp; Approval History ({selectedProposal.comments.length})
                  </h4>

                  <div className="divide-y divide-border border-y border-border max-h-48 overflow-y-auto">
                    {selectedProposal.comments.map((c, idx) => (
                      <div key={idx} className="py-2.5 text-xs space-y-1">
                        <div className="flex justify-between items-center text-text-muted text-[11px]">
                          <span className="font-bold text-text-main">
                            {c.authorName} ({t(`role.${c.authorRole}`, c.authorRole.toUpperCase())})
                          </span>
                          <span>{c.date}</span>
                        </div>
                        <p className="text-text-main leading-snug">
                          {t(`interventions.${selectedProposal.id}.comment${idx + 1}`, c.text)}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Add Note Form */}
                  {!isReadOnly && (
                    <form onSubmit={handleAddComment} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a short review note or field survey update..."
                        className="flex-1 bg-subtle border border-border px-3 py-2 text-xs text-text-main focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="bg-primary hover:bg-primary-hover text-text-inverted text-xs font-semibold px-4 py-2 transition-colors cursor-pointer shrink-0"
                      >
                        {t('interventions.addNoteBtn', 'Add Note')}
                      </button>
                    </form>
                  )}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-text-muted space-y-1">
                <p className="font-semibold text-text-main">No Proposal Selected</p>
                <p>Click a proposal from the list on the left to view its details.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Simple Plain-English 5-Question Guide (At the bottom of the page before Footer) */}
      <WhatAmILookingAt
        title="💡 How does this Water Action & Schemes page work?"
        what="A simple two-step workspace that connects your block's water problem (Step 1) to real government water schemes and local project proposals (Step 2)."
        meaning="When a block has falling well water or low rain, different government schemes fund different solutions—such as deepening village ponds, building check dams, or protecting drinking water wells."
        whyCare="Instead of guessing which scheme to apply for, officers and panchayat leaders can immediately see which schemes match their block's water readings and how much funding is typically available."
        recentAndReliable="Recommendations are matched directly against Central Ground Water Board (CGWB) well readings, India Meteorological Department (IMD) rainfall numbers, and 90-day water depth forecasts."
        nextSteps="1. Choose your block in Step 1 above to see its water situation and 4 scheme suggestions. 2. Click 'Draft Proposal with This Scheme' on any card to pre-fill a proposal, or review existing proposals in Step 2."
        initiallyOpen={false}
      />

      {/* Create New Proposal Modal */}
      {showNewModal && !isReadOnly && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-text-main">
                  {t('interventions.modalTitle', 'Create Water Conservation Proposal')}
                </h3>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Fill in the details below to submit a local water project for officer review.
                </p>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-text-muted hover:text-text-main text-lg font-bold"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateProposal} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-text-main">
                  Project Title (What work will be done?):
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Village Pond Deepening & Check Dam Construction"
                  className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-text-main">Block:</label>
                  <select
                    value={blockId}
                    onChange={(e) => setBlockId(e.target.value)}
                    className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                  >
                    {blocksData.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name} ({b.districtName})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-main">Government Scheme:</label>
                  <select
                    value={schemeId}
                    onChange={(e) => setSchemeId(e.target.value)}
                    className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                  >
                    {INTERVENTION_SCHEMES.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-text-main">Target Village / Gram Panchayat:</label>
                <input
                  type="text"
                  value={targetVillage}
                  onChange={(e) => setTargetVillage(e.target.value)}
                  placeholder="e.g. Kundeshwar Gram Panchayat"
                  className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-text-main">Estimated Cost (INR):</label>
                  <input
                    type="number"
                    value={estimatedCost}
                    onChange={(e) => setEstimatedCost(e.target.value)}
                    className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-main">People Helped (Approx.):</label>
                  <input
                    type="number"
                    value={beneficiaries}
                    onChange={(e) => setBeneficiaries(e.target.value)}
                    className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-text-main">
                  Why This Work Is Needed (Water problem in this area):
                </label>
                <textarea
                  value={evidenceRationale}
                  onChange={(e) => setEvidenceRationale(e.target.value)}
                  placeholder="Explain the local water problem (for example: well water is dropping fast or monsoon rain was low)..."
                  rows={3}
                  className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-text-main">
                  Field Checks Needed Before Starting:
                </label>
                <input
                  type="text"
                  value={missingEvidence}
                  onChange={(e) => setMissingEvidence(e.target.value)}
                  placeholder="e.g. Site soil check and Gram Sabha approval needed"
                  className="w-full bg-subtle border border-border rounded p-2 text-text-main focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 bg-subtle text-text-main font-semibold rounded hover:bg-subtle/80 cursor-pointer"
                >
                  {t('interventions.cancelBtn', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-white font-semibold rounded hover:bg-primary-hover cursor-pointer"
                >
                  {t('interventions.submitBtn', 'Submit Proposal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InterventionsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-text-muted">Loading Water Action &amp; Schemes...</div>}>
      <InterventionsContent />
    </Suspense>
  );
}
