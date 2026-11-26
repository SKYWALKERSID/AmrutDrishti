import type { SchemeItem, BlockData } from '../types.ts';
import { INTERVENTION_SCHEMES } from '../data/schemes.ts';

export type DetectedSituationType =
  | 'compounding_drought_and_rapid_drawdown'
  | 'severe_groundwater_drawdown_stable_rain'
  | 'acute_meteorological_drought_watch'
  | 'favorable_recharge_window'
  | 'conflicting_or_insufficient_evidence';

export interface IntegratedSituationAssessment {
  situationType: DetectedSituationType;
  title: string;
  severityLevel: 'critical' | 'high' | 'moderate' | 'low' | 'data_gap';
  affectedUnit: {
    blockId: string;
    blockName: string;
    districtName: string;
    stateName: string;
  };
  triggeringEvidence: {
    groundwaterObservationDate?: string;
    groundwaterDepthMbgl?: number | null;
    drawdownRateMperYr?: number | null;
    predictedDepthHorizon90d?: number | null;
    rainfallAnomalyMm?: number | null;
    spi3Month?: number | null;
    drySpellDays?: number | null;
    forecastDeficitProbability?: number | null;
    dataQualityLimitations?: string[];
  };
  situationSummary: string;
  ruleExplanation: string;
  urgency: 'immediate' | 'high' | 'seasonal' | 'monitoring_only';
}

export interface SituationAwareInterventionRecommendation {
  id: string;
  situationType: DetectedSituationType;
  schemeId: string;
  schemeName: string;
  interventionType: string;
  priorityScore: number; // 0 - 100 based on multi-criteria ranking
  urgency: 'immediate' | 'high' | 'seasonal' | 'monitoring_only';
  estimatedCostRangeInr: [number, number];
  eligible: boolean;
  rationale: string;
  feasibilityConstraints: string[];
  responsibleRole: string;
  requiredApprovalAuthority: string;
  measurableMonitoringIndicator: string;
  safeguardNotice: string;
}

/**
 * Detects the hydrogeological situation by integrating groundwater observations,
 * station-forecast depth projections, unified rainfall intelligence, and rainfall forecast probabilities.
 */
export function detectIntegratedSituation(
  block: BlockData,
  rainfallIntel?: any,
  rainfallForecast?: any,
  groundwaterForecast90?: any
): IntegratedSituationAssessment {
  const wellDepth = block.indicators.cgwbWellDepthMbgl;
  const wellTrend = block.indicators.wellDepthTrendMperYr;
  const rainDeficit = block.indicators.rainfallAnomalyMm ?? rainfallIntel?.recent_30d_anomaly_mm ?? null;
  const spi = block.indicators.spi3Month ?? rainfallIntel?.spi_3month_equivalent ?? null;
  const drySpellDays = rainfallIntel?.current_dry_spell_days ?? null;
  const probDeficit = rainfallForecast?.event_probabilities?.probability_severe_deficit_gt_50pct ?? null;
  const predictedDepth90d = groundwaterForecast90?.prediction?.p50 ?? null;

  const dataQualityLimitations: string[] = [];
  if (wellDepth === null) dataQualityLimitations.push('Missing CGWB/NWIC piezometric well observation.');
  if (rainDeficit === null) dataQualityLimitations.push('Missing unified rainfall anomaly observation.');
  if (predictedDepth90d === null) dataQualityLimitations.push('Station telemetry groundwater forecast unavailable.');

  // Rule 1: Conflicting or Insufficient Evidence
  if (wellDepth === null && rainDeficit === null) {
    return {
      situationType: 'conflicting_or_insufficient_evidence',
      title: 'Not Enough Water Data Available Yet',
      severityLevel: 'data_gap',
      affectedUnit: {
        blockId: block.id,
        blockName: block.name,
        districtName: block.districtName,
        stateName: block.state
      },
      triggeringEvidence: {
        groundwaterDepthMbgl: null,
        rainfallAnomalyMm: null,
        dataQualityLimitations
      },
      situationSummary: 'Recent well depth and rainfall readings are missing for this block. Local field checks are needed before starting construction works.',
      ruleExplanation: 'Well water levels and rainfall measurements are missing, so projects cannot be matched automatically.',
      urgency: 'monitoring_only'
    };
  }

  // Rule 2: Compounding Drought & Rapid Drawdown (High Deficit + Active Water Table Drop)
  const isRainDeficitSevere = (rainDeficit !== null && rainDeficit <= -150) || (spi !== null && spi <= -1.2);
  const isDrawdownSevere = (wellTrend !== null && wellTrend < -0.4) || (predictedDepth90d !== null && wellDepth !== null && (predictedDepth90d - wellDepth > 0.5));

  if (isRainDeficitSevere && isDrawdownSevere) {
    return {
      situationType: 'compounding_drought_and_rapid_drawdown',
      title: 'Low Rainfall & Fast-Dropping Groundwater',
      severityLevel: 'critical',
      affectedUnit: {
        blockId: block.id,
        blockName: block.name,
        districtName: block.districtName,
        stateName: block.state
      },
      triggeringEvidence: {
        groundwaterObservationDate: block.indicators.lastUpdatedDate,
        groundwaterDepthMbgl: wellDepth,
        drawdownRateMperYr: wellTrend,
        predictedDepthHorizon90d: predictedDepth90d,
        rainfallAnomalyMm: rainDeficit,
        spi3Month: spi,
        drySpellDays,
        forecastDeficitProbability: probDeficit,
        dataQualityLimitations
      },
      situationSummary: `Both monsoon rain is low (${rainDeficit} mm) and well water is dropping fast (${wellTrend ? `${Math.abs(wellTrend)} m deeper per year` : 'falling water table'}). Natural rain is not enough to refill the underground water.`,
      ruleExplanation: 'Matched because monsoon rain is far below normal (150+ mm deficit) and well water is dropping by more than 0.4 meters per year.',
      urgency: 'immediate'
    };
  }

  // Rule 3: Severe Groundwater Drawdown with Stable / Non-Deficit Rainfall (Pumping Over-Draft)
  if (isDrawdownSevere && !isRainDeficitSevere) {
    return {
      situationType: 'severe_groundwater_drawdown_stable_rain',
      title: 'Heavy Water Pumping (Water Dropping Despite Normal Rain)',
      severityLevel: 'high',
      affectedUnit: {
        blockId: block.id,
        blockName: block.name,
        districtName: block.districtName,
        stateName: block.state
      },
      triggeringEvidence: {
        groundwaterObservationDate: block.indicators.lastUpdatedDate,
        groundwaterDepthMbgl: wellDepth,
        drawdownRateMperYr: wellTrend,
        predictedDepthHorizon90d: predictedDepth90d,
        rainfallAnomalyMm: rainDeficit,
        spi3Month: spi,
        dataQualityLimitations
      },
      situationSummary: `Rain has been close to normal (${rainDeficit ?? 0} mm), but well water is still dropping fast (${wellTrend ? `${Math.abs(wellTrend)} m deeper per year` : 'falling water table'}). More water is being pumped out for farming or daily use than nature can refill.`,
      ruleExplanation: 'Matched because well water is dropping quickly even though monsoon rainfall was normal.',
      urgency: 'high'
    };
  }

  // Rule 4: Acute Meteorological Drought Watch (Rainfall Deficit with Stable Well Depth)
  if (isRainDeficitSevere && !isDrawdownSevere) {
    return {
      situationType: 'acute_meteorological_drought_watch',
      title: 'Low Rainfall Warning (Groundwater Stable for Now)',
      severityLevel: 'moderate',
      affectedUnit: {
        blockId: block.id,
        blockName: block.name,
        districtName: block.districtName,
        stateName: block.state
      },
      triggeringEvidence: {
        groundwaterObservationDate: block.indicators.lastUpdatedDate,
        groundwaterDepthMbgl: wellDepth,
        rainfallAnomalyMm: rainDeficit,
        spi3Month: spi,
        drySpellDays,
        forecastDeficitProbability: probDeficit,
        dataQualityLimitations
      },
      situationSummary: `This area received much less rain than normal (${rainDeficit} mm). Well water levels are holding steady for now, but saving surface rainwater is important before dry months arrive.`,
      ruleExplanation: 'Matched because monsoon rain was far below normal while well water depth is still steady.',
      urgency: 'seasonal'
    };
  }

  // Rule 5: Favorable Natural Recharge Window (Surplus Rain + Favorable Soil Moisture)
  const isSurplusRain = rainDeficit !== null && rainDeficit >= 50;
  return {
    situationType: 'favorable_recharge_window',
    title: isSurplusRain ? 'Good Rainfall & Natural Recharge Window' : 'Normal & Stable Water Conditions',
    severityLevel: 'low',
    affectedUnit: {
      blockId: block.id,
      blockName: block.name,
      districtName: block.districtName,
      stateName: block.state
    },
    triggeringEvidence: {
      groundwaterObservationDate: block.indicators.lastUpdatedDate,
      groundwaterDepthMbgl: wellDepth,
      drawdownRateMperYr: wellTrend,
      rainfallAnomalyMm: rainDeficit,
      spi3Month: spi,
      dataQualityLimitations
    },
    situationSummary: isSurplusRain
      ? `Above-normal rain (+${rainDeficit} mm) gives a great opportunity to capture extra rainwater in village ponds and recharge wells.`
      : 'Groundwater levels and monsoon rainfall are within normal seasonal ranges.',
    ruleExplanation: 'Well water levels and rainfall are stable or above normal.',
    urgency: 'seasonal'
  };
}

/**
 * Generates situation-specific intervention recommendations mapped to statutory government schemes.
 */
export function generateSituationAwareInterventions(
  assessment: IntegratedSituationAssessment
): SituationAwareInterventionRecommendation[] {
  const recommendations: SituationAwareInterventionRecommendation[] = [];

  for (const scheme of INTERVENTION_SCHEMES) {
    let eligible = false;
    let priorityScore = 40;
    let urgency: 'immediate' | 'high' | 'seasonal' | 'monitoring_only' = 'seasonal';
    let interventionType = '';
    let rationale = '';
    let minCost = 500000;
    let maxCost = scheme.maxSanctionUnitAmountInr;
    const feasibilityConstraints: string[] = [];

    // Scheme 1: Atal Bhujal Yojana
    if (scheme.id === 'sch_atal_bhujal') {
      if (assessment.situationType === 'compounding_drought_and_rapid_drawdown') {
        eligible = true;
        priorityScore = 95;
        urgency = 'immediate';
        interventionType = 'Village Water Security Plan & Recharge Wells';
        rationale = 'Helps villages build recharge wells to push rainwater underground and plan crop water use when both rain is low and wells are dropping.';
        minCost = 1500000;
        maxCost = 2500000;
        feasibilityConstraints.push('Check local soil and rock layers to make sure water can soak underground.', 'Village Gram Sabha water plan approval needed.');
      } else if (assessment.situationType === 'severe_groundwater_drawdown_stable_rain') {
        eligible = true;
        priorityScore = 88;
        urgency = 'high';
        interventionType = 'Demand-Side Irrigation Water Budgeting & Well Monitoring';
        rationale = 'Since water is dropping from heavy pumping, this helps farmers plan water-saving irrigation and track local well levels.';
        minCost = 1000000;
        maxCost = 2000000;
        feasibilityConstraints.push('Local farmers need to agree on a shared village crop-water plan.');
      } else if (assessment.situationType === 'conflicting_or_insufficient_evidence') {
        eligible = false;
        priorityScore = 20;
        urgency = 'monitoring_only';
        interventionType = 'Digital Water Level Telemetry Installation & Local Survey';
        rationale = 'We need working well sensors and a basic ground check in this block before choosing large construction projects.';
        minCost = 500000;
        maxCost = 1000000;
        feasibilityConstraints.push('Install an observation well sensor first.');
      } else {
        eligible = false;
        priorityScore = 35;
        interventionType = 'Regular Seasonal Well Monitoring';
        rationale = 'Water levels are stable right now, so emergency groundwater recharge works are not required under this scheme.';
      }
    }

    // Scheme 2: Mission Amrit Sarovar
    else if (scheme.id === 'sch_amrit_sarovar') {
      if (
        assessment.situationType === 'compounding_drought_and_rapid_drawdown' ||
        assessment.situationType === 'acute_meteorological_drought_watch'
      ) {
        eligible = true;
        priorityScore = 90;
        urgency = 'high';
        interventionType = 'Deepen Village Ponds & Clear Rainwater Channels';
        rationale = 'Removing mud (desilting) from village ponds lets them catch and hold as much rainwater as possible during short monsoon showers.';
        minCost = 1200000;
        maxCost = 3500000;
        feasibilityConstraints.push('Needs an existing village pond of at least 1 acre.', 'Check pond bottom soil so stored water can slowly recharge nearby wells.');
      } else if (assessment.situationType === 'favorable_recharge_window') {
        eligible = true;
        priorityScore = 75;
        urgency = 'seasonal';
        interventionType = 'Restore Traditional Village Ponds & Spillways';
        rationale = 'Good rainfall makes this the best time to repair and fill village ponds so water lasts into the dry season.';
        minCost = 800000;
        maxCost = 2500000;
        feasibilityConstraints.push('Keep rainwater inflow channels clear of blockage.');
      } else {
        eligible = true;
        priorityScore = 50;
        interventionType = 'Standard Village Pond Improvement';
        rationale = 'Expands local pond storage capacity for village and livestock water needs.';
        minCost = 750000;
        maxCost = 2000000;
      }
    }

    // Scheme 3: MGNREGA Water Conservation
    else if (scheme.id === 'sch_mgnrega_water') {
      if (assessment.situationType === 'compounding_drought_and_rapid_drawdown' || assessment.situationType === 'acute_meteorological_drought_watch') {
        eligible = true;
        priorityScore = 85;
        urgency = 'immediate';
        interventionType = 'Build Check Dams, Field Bunds & Farm Ponds';
        rationale = 'Uses local rural labor to build small barriers and trenches that slow down rainwater runoff so it soaks into the soil.';
        minCost = 600000;
        maxCost = 1500000;
        feasibilityConstraints.push('Needs gently sloping land and active MGNREGA job-card workers in the village.');
      } else {
        eligible = true;
        priorityScore = 55;
        urgency = 'seasonal';
        interventionType = 'Small Check Bunds & Soil Conservation Works';
        rationale = 'Regular village watershed maintenance to prevent soil erosion and help rainwater soak into farmland.';
        minCost = 300000;
        maxCost = 1000000;
      }
    }

    // Scheme 4: Jal Jeevan Mission
    else if (scheme.id === 'sch_jjm') {
      const wellDepth = assessment.triggeringEvidence.groundwaterDepthMbgl;
      if (typeof wellDepth === 'number' && wellDepth > 14) {
        eligible = true;
        priorityScore = assessment.situationType === 'compounding_drought_and_rapid_drawdown' ? 92 : 80;
        urgency = 'immediate';
        interventionType = 'Protect Deep Drinking Water Borewells & Build Recharge Structures';
        rationale = `Groundwater is deep (${wellDepth} m below ground), which can cause village drinking water taps to run dry. Builds recharge structures near drinking water wells.`;
        minCost = 2000000;
        maxCost = 5000000;
        feasibilityConstraints.push('Needs project approval from the Public Health Engineering Department (PHED).', 'Test drinking water quality for fluoride and salt levels.');
      } else {
        eligible = false;
        priorityScore = 30;
        urgency = 'monitoring_only';
        interventionType = 'Regular Drinking Water Source Check';
        rationale = 'Groundwater is shallower than 14 meters, so village drinking water wells are currently within safe depth limits.';
      }
    }

    recommendations.push({
      id: `rec_${assessment.affectedUnit.blockId}_${scheme.id}`,
      situationType: assessment.situationType,
      schemeId: scheme.id,
      schemeName: scheme.name,
      interventionType,
      priorityScore,
      urgency,
      estimatedCostRangeInr: [minCost, maxCost],
      eligible,
      rationale,
      feasibilityConstraints,
      responsibleRole: scheme.reviewOwnerRole,
      requiredApprovalAuthority: scheme.reviewOwnerRole === 'district_collector' ? 'District Collector / Magistrate' : 'Block Development Officer (BDO)',
      measurableMonitoringIndicator: scheme.id === 'sch_atal_bhujal'
        ? 'Check if well water levels rise after monsoon and less groundwater is pumped'
        : scheme.id === 'sch_jjm'
        ? 'Check if household taps provide steady daily drinking water'
        : 'Check how much water the pond holds after rain',
      safeguardNotice: 'Automated suggestion only — requires a site survey and official approval before releasing funds.'
    });
  }

  // Sort by priorityScore descending
  return recommendations.sort((a, b) => b.priorityScore - a.priorityScore);
}
