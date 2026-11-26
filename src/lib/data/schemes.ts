import type { SchemeItem } from '../types.ts';

export const INTERVENTION_SCHEMES: SchemeItem[] = [
  {
    id: 'sch_atal_bhujal',
    code: 'ABY-GW-01',
    name: 'Atal Bhujal Yojana (Atal Jal)',
    description: 'Helps villages manage groundwater together by planning crop water use and building recharge wells in areas where water levels are dropping fast.',
    primaryFocus: 'Refilling Groundwater & Village Crop-Water Planning',
    fundingStructure: 'Central Government Scheme (World Bank Assisted 50:50)',
    eligibleTargetConditions: [
      'Block has high groundwater stress',
      'Well water dropping by more than 0.5 meters per year',
      'Active village water committee (Jal Samiti)',
      'Monsoon rain more than 15% below normal'
    ],
    maxSanctionUnitAmountInr: 2500000,
    implementingAgency: 'Ministry of Jal Shakti / District Jal Samiti',
    officialGuidanceUrl: 'https://ataljal.mowr.gov.in/',
    officialSource: 'Ministry of Jal Shakti (National Guidelines 2020)',
    effectiveDate: '2020-04-01',
    applicability: 'Water-stressed blocks in participating states including Madhya Pradesh, Rajasthan, Haryana, and Karnataka',
    eligibilityCaveat: 'Requires a Village Water Security Plan approved by the district office',
    reviewOwnerRole: 'district_collector'
  },
  {
    id: 'sch_jjm',
    code: 'JJM-WS-02',
    name: 'Jal Jeevan Mission (JJM - Har Ghar Jal)',
    description: 'Provides household drinking water tap connections and protects village drinking water borewells so they do not run dry in summer.',
    primaryFocus: 'Protecting Village Drinking Water Wells & Tap Supply',
    fundingStructure: 'Central & State Shared Scheme (50:50)',
    eligibleTargetConditions: [
      'Villages needing household tap water connections',
      'Drinking water borewells dropping too deep (> 14 meters)',
      'Villages that often rely on water tankers in summer'
    ],
    maxSanctionUnitAmountInr: 5000000,
    implementingAgency: 'Public Health Engineering Department (PHED)',
    officialGuidanceUrl: 'https://jaljeevanmission.gov.in/',
    officialSource: 'Department of Drinking Water and Sanitation Guidelines 2019',
    effectiveDate: '2019-08-15',
    applicability: 'Rural villages facing drinking water shortages',
    eligibilityCaveat: 'Project report (DPR) and state water committee approval required',
    reviewOwnerRole: 'district_collector'
  },
  {
    id: 'sch_mgnrega_water',
    code: 'MGNREGA-WC-03',
    name: 'MGNREGA Water Conservation Works',
    description: 'Uses local rural labor to build check dams, field bunds, farm ponds, and rainwater trenches that slow down rainwater and help it soak into the ground.',
    primaryFocus: 'Check Dams, Farm Ponds & Rainwater Soaking Works',
    fundingStructure: 'Central & State Scheme (100% Labor, 75:25 Material)',
    eligibleTargetConditions: [
      'Sloping farmland where rainwater runs off quickly',
      'Available MGNREGA job-card workers in the Gram Panchayat',
      'Dry or fallow land needing soil and water conservation'
    ],
    maxSanctionUnitAmountInr: 1500000,
    implementingAgency: 'Panchayat and Rural Development Department',
    officialGuidanceUrl: 'https://nrega.nic.in/',
    officialSource: 'Ministry of Rural Development Water Conservation Framework',
    effectiveDate: '2006-02-02',
    applicability: 'Rural blocks with active Gram Panchayat labor budget',
    eligibilityCaveat: 'Gram Sabha resolution and BDO approval required before starting work',
    reviewOwnerRole: 'bdo'
  },
  {
    id: 'sch_amrit_sarovar',
    code: 'ASA-WB-04',
    name: 'Mission Amrit Sarovar',
    description: 'Deepens, cleans, and restores traditional village ponds (at least 1 acre in size) so they can store more rainwater for the community and recharge nearby wells.',
    primaryFocus: 'Deepening & Restoring Traditional Village Ponds',
    fundingStructure: 'Combined MGNREGA, Finance Commission & State Funds',
    eligibleTargetConditions: [
      'Existing village pond or talaab filled with mud/silt',
      'At least 5 hectares of surrounding land draining rainwater into the pond',
      'High village and livestock water need'
    ],
    maxSanctionUnitAmountInr: 3500000,
    implementingAgency: 'District Rural Development Authority (DRDA)',
    officialGuidanceUrl: 'https://amritsarovar.gov.in/',
    officialSource: 'Government of India Mission Amrit Sarovar Guidelines 2022',
    effectiveDate: '2022-04-24',
    applicability: 'Target of at least 75 village ponds per district across priority states',
    eligibilityCaveat: 'Site check by district officer and local water user group required',
    reviewOwnerRole: 'bdo'
  }
];
