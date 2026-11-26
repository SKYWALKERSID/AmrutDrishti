import type { InterventionProposal } from '../types.ts';

export const INITIAL_INTERVENTIONS: InterventionProposal[] = [
  // Priority State Interventions (Madhya Pradesh)
  {
    id: 'prop_tikamgarh_01',
    title: 'Check Dam & Well Monitoring Expansion at Kundeshwar',
    blockId: 'blk_tikamgarh_main',
    blockName: 'Tikamgarh',
    districtName: 'Tikamgarh',
    schemeId: 'sch_atal_bhujal',
    schemeName: 'Atal Bhujal Yojana (Atal Jal)',
    proposedByRole: 'bdo',
    proposedByName: 'R. K. Sharma (BDO Tikamgarh)',
    targetVillage: 'Kundeshwar & Dhonga Panchayats',
    estimatedCostInr: 2200000,
    beneficiariesCount: 4800,
    evidenceRationale: 'Monsoon rainfall was 235 mm below normal and well water has dropped to 14.8 meters deep (falling by 0.62 meters per year). Local wells are drying up quickly after the rainy season.',
    missingEvidenceNotes: 'Need to check underground rock depth at the site before finalizing the check dam foundation.',
    reviewOwnerRole: 'district_collector',
    reviewOwnerName: 'District Magistrate / Collector Office, Tikamgarh',
    status: 'under_review',
    createdDate: '2026-10-02',
    lastUpdatedDate: '2026-10-06',
    comments: [
      {
        authorName: 'R. K. Sharma',
        authorRole: 'bdo',
        date: '2026-10-02',
        text: 'Proposal prepared after the village Gram Sabha meeting at Kundeshwar.'
      },
      {
        authorName: 'Dr. V. P. Singh',
        authorRole: 'environmental_analyst',
        date: '2026-10-04',
        text: 'Satellite data also shows dry soil and low regional water storage (-7.2 cm). Good location for a check dam.'
      }
    ]
  },
  {
    id: 'prop_chhatarpur_02',
    title: 'Village Pond Deepening & Rainwater Recharge Well at Rajnagar',
    blockId: 'blk_rajnagar',
    blockName: 'Rajnagar',
    districtName: 'Chhatarpur',
    schemeId: 'sch_amrit_sarovar',
    schemeName: 'Mission Amrit Sarovar',
    proposedByRole: 'jal_samiti',
    proposedByName: 'Suresh Kumar Patel (Jal Samiti Head)',
    targetVillage: 'Khajuraho Rural / Rajnagar Ward 4',
    estimatedCostInr: 3100000,
    beneficiariesCount: 6200,
    evidenceRationale: 'Satellite images show the traditional village lake has shrunk by 42%. Topsoil is dry and nearby well water has dropped to 15.1 meters deep.',
    missingEvidenceNotes: 'Need a simple soil soaking test to check how fast the recharge well can take in rainwater.',
    reviewOwnerRole: 'bdo',
    reviewOwnerName: 'Block Development Office, Rajnagar',
    status: 'field_verification_requested',
    createdDate: '2026-09-29',
    lastUpdatedDate: '2026-10-05',
    comments: [
      {
        authorName: 'Suresh Kumar Patel',
        authorRole: 'jal_samiti',
        date: '2026-09-29',
        text: 'Removing mud from the pond will add 14,000 cubic meters of water storage before the next monsoon.'
      },
      {
        authorName: 'BDO Rajnagar',
        authorRole: 'bdo',
        date: '2026-10-05',
        text: 'Sent the Assistant Engineer to inspect the pond site.'
      }
    ]
  },
  {
    id: 'prop_baldeogarh_03',
    title: 'Rainwater Soaking Trenches & Borewell Recharge Pits',
    blockId: 'blk_baldeogarh',
    blockName: 'Baldeogarh',
    districtName: 'Tikamgarh',
    schemeId: 'sch_mgnrega_water',
    schemeName: 'MGNREGA Water Conservation Works',
    proposedByRole: 'gram_pradhan',
    proposedByName: 'Smt. Sunita Devi (Gram Pradhan)',
    targetVillage: 'Baldeogarh Rural & Majna Catchment',
    estimatedCostInr: 1400000,
    beneficiariesCount: 3100,
    evidenceRationale: 'High water stress caused by 15.8-meter deep well levels and heavy groundwater pumping for winter wheat crops.',
    missingEvidenceNotes: 'None. Village MGNREGA workers are ready to start.',
    reviewOwnerRole: 'bdo',
    reviewOwnerName: 'BDO Baldeogarh',
    status: 'approved',
    createdDate: '2026-09-20',
    lastUpdatedDate: '2026-10-01',
    comments: [
      {
        authorName: 'Smt. Sunita Devi',
        authorRole: 'gram_pradhan',
        date: '2026-09-20',
        text: 'Gram Panchayat approved 80 local workers for digging rainwater trenches.'
      },
      {
        authorName: 'BDO Baldeogarh',
        authorRole: 'bdo',
        date: '2026-10-01',
        text: 'Approved under MGNREGA water conservation funds.'
      }
    ]
  },

  // Punjab (Over-Exploited Red Zone)
  {
    id: 'prop_punjab_khanna_01',
    title: 'Water-Saving Rice Sowing (DSR) & Farm Pump Water Meters',
    blockId: 'blk_ludhiana_khanna',
    blockName: 'Khanna',
    districtName: 'Ludhiana',
    schemeId: 'sch_atal_bhujal',
    schemeName: 'Atal Bhujal Yojana (Atal Jal)',
    proposedByRole: 'district_collector',
    proposedByName: 'District Agricultural Office, Ludhiana',
    targetVillage: 'Alour & Bhamaddi Gram Panchayats',
    estimatedCostInr: 2500000,
    beneficiariesCount: 5200,
    evidenceRationale: 'Well water is already 24.18 meters deep and dropping by nearly 1 meter (0.92 m) every year due to heavy crop pumping. Urgent water-saving farming methods are needed.',
    missingEvidenceNotes: 'Need to install a deeper well sensor to track underground water recovery.',
    reviewOwnerRole: 'district_collector',
    reviewOwnerName: 'Deputy Commissioner / Collector Office, Ludhiana',
    status: 'under_review',
    createdDate: '2026-10-08',
    lastUpdatedDate: '2026-10-10',
    comments: [
      {
        authorName: 'DC Ludhiana Office',
        authorRole: 'district_collector',
        date: '2026-10-08',
        text: 'Priority block selected for underground irrigation pipes and water-saving farming support.'
      }
    ]
  },

  // Rajasthan (Critical Arid Red Zone)
  {
    id: 'prop_rajasthan_dausa_01',
    title: 'Field Rainwater Bunds & School Rooftop Rainwater Tanks',
    blockId: 'blk_dausa_lalsot',
    blockName: 'Dausa',
    districtName: 'Dausa',
    schemeId: 'sch_mgnrega_water',
    schemeName: 'MGNREGA Water Conservation Works',
    proposedByRole: 'bdo',
    proposedByName: 'BDO Office, Dausa',
    targetVillage: 'Bhandarej & Sainthal Belt',
    estimatedCostInr: 1800000,
    beneficiariesCount: 4100,
    evidenceRationale: 'Water table is very deep at 28.4 meters below ground, and monsoon rainfall was 240 mm below normal.',
    missingEvidenceNotes: 'Need a basic land slope check to place the field bunds in the best spots.',
    reviewOwnerRole: 'district_collector',
    reviewOwnerName: 'District Collectorate, Dausa',
    status: 'approved',
    createdDate: '2026-10-05',
    lastUpdatedDate: '2026-10-11',
    comments: [
      {
        authorName: 'BDO Dausa',
        authorRole: 'bdo',
        date: '2026-10-05',
        text: 'Approved by District Council under MGNREGA water conservation works.'
      }
    ]
  }
];
