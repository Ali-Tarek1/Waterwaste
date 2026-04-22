// DM-04 — Process Zone Objects
// 7 treatment zones per PRD v2.0 Section 6

const ZONES = [
  {
    zone_id: 'Z-01',
    name: 'Intake & Screening',
    short: 'Intake',
    status: 'nominal',
    equipment_count: { active: 8, maintenance: 0, offline: 0 },
    active_alarm_ids: [],
    key_parameters: ['InFlow', 'ScreenDiff'],
    schematic: { x: 60, y: 200, w: 110, h: 70 }
  },
  {
    zone_id: 'Z-02',
    name: 'Primary Clarification',
    short: 'Primary',
    status: 'nominal',
    equipment_count: { active: 6, maintenance: 1, offline: 0 },
    active_alarm_ids: [],
    key_parameters: ['TSS', 'SludgeLevel'],
    schematic: { x: 220, y: 200, w: 110, h: 70 }
  },
  {
    zone_id: 'Z-03',
    name: 'Biological Treatment',
    short: 'Bio',
    status: 'alert',
    equipment_count: { active: 11, maintenance: 1, offline: 1 },
    active_alarm_ids: ['p02-zone-b', 'do-low-z03'],
    key_parameters: ['DO', 'MLSS', 'BOD', 'NH3'],
    schematic: { x: 380, y: 140, w: 130, h: 90 }
  },
  {
    zone_id: 'Z-04',
    name: 'Secondary Clarification',
    short: 'Secondary',
    status: 'warning',
    equipment_count: { active: 5, maintenance: 0, offline: 0 },
    active_alarm_ids: ['turb-high-z04'],
    key_parameters: ['TSS_eff', 'SludgeReturn'],
    schematic: { x: 560, y: 200, w: 110, h: 70 }
  },
  {
    zone_id: 'Z-05',
    name: 'Tertiary Treatment',
    short: 'Tertiary',
    status: 'nominal',
    equipment_count: { active: 7, maintenance: 0, offline: 0 },
    active_alarm_ids: [],
    key_parameters: ['Turbidity', 'Chlorine'],
    schematic: { x: 720, y: 200, w: 110, h: 70 }
  },
  {
    zone_id: 'Z-06',
    name: 'Sludge Handling',
    short: 'Sludge',
    status: 'nominal',
    equipment_count: { active: 9, maintenance: 0, offline: 0 },
    active_alarm_ids: [],
    key_parameters: ['SludgeVol', 'Biogas'],
    schematic: { x: 380, y: 330, w: 110, h: 65 }
  },
  {
    zone_id: 'Z-07',
    name: 'Final Discharge',
    short: 'Discharge',
    status: 'nominal',
    equipment_count: { active: 4, maintenance: 0, offline: 0 },
    active_alarm_ids: [],
    key_parameters: ['EffluentFlow', 'PermitParams'],
    schematic: { x: 880, y: 200, w: 110, h: 70 }
  }
];
