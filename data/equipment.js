// DM-03 — Equipment Node Objects
// Positions are relative (0–1) within the P&ID schematic SVG

const EQUIPMENT = [
  // Z-01 Intake & Screening
  { equipment_id: 'BS-01',  type: 'screen',  zone: 'Z-01', label: 'Bar Screen',         status: 'active',       active_alarm_id: null,           sx: 0.045, sy: 0.38 },
  { equipment_id: 'FM-01',  type: 'sensor',  zone: 'Z-01', label: 'Inflow Meter',        status: 'active',       active_alarm_id: null,           sx: 0.105, sy: 0.38 },
  { equipment_id: 'IV-01',  type: 'valve',   zone: 'Z-01', label: 'Inlet Valve',         status: 'fault',        active_alarm_id: 'overflow-inlet',sx: 0.075, sy: 0.48 },

  // Z-02 Primary Clarification
  { equipment_id: 'PC-01',  type: 'tank',    zone: 'Z-02', label: 'Primary Clarifier 1', status: 'active',       active_alarm_id: null,           sx: 0.20,  sy: 0.38 },
  { equipment_id: 'PC-02',  type: 'tank',    zone: 'Z-02', label: 'Primary Clarifier 2', status: 'maintenance',  active_alarm_id: null,           sx: 0.27,  sy: 0.38 },
  { equipment_id: 'SS-01',  type: 'pump',    zone: 'Z-02', label: 'Sludge Scraper',      status: 'active',       active_alarm_id: null,           sx: 0.235, sy: 0.48 },

  // Z-03 Biological Treatment
  { equipment_id: 'P-01',   type: 'pump',    zone: 'Z-03', label: 'RAS Pump A',          status: 'active',       active_alarm_id: null,           sx: 0.41,  sy: 0.30 },
  { equipment_id: 'P-02',   type: 'pump',    zone: 'Z-03', label: 'RAS Pump B',          status: 'fault',        active_alarm_id: 'p02-zone-b',   sx: 0.46,  sy: 0.30 },
  { equipment_id: 'BL-01',  type: 'blower',  zone: 'Z-03', label: 'Blower 1',            status: 'active',       active_alarm_id: null,           sx: 0.43,  sy: 0.22 },
  { equipment_id: 'BL-02',  type: 'blower',  zone: 'Z-03', label: 'Blower 2',            status: 'active',       active_alarm_id: null,           sx: 0.48,  sy: 0.22 },
  { equipment_id: 'DS-3',   type: 'sensor',  zone: 'Z-03', label: 'DO Sensor T3',        status: 'offline',      active_alarm_id: 'do-low-z03',   sx: 0.44,  sy: 0.40 },
  { equipment_id: 'AT-01',  type: 'tank',    zone: 'Z-03', label: 'Aeration Basin A',    status: 'active',       active_alarm_id: null,           sx: 0.40,  sy: 0.35 },
  { equipment_id: 'AT-02',  type: 'tank',    zone: 'Z-03', label: 'Aeration Basin B',    status: 'fault',        active_alarm_id: 'p02-zone-b',   sx: 0.47,  sy: 0.35 },

  // Z-04 Secondary Clarification
  { equipment_id: 'SC-04',  type: 'tank',    zone: 'Z-04', label: 'Secondary Clarifier', status: 'warning',      active_alarm_id: 'turb-high-z04',sx: 0.58,  sy: 0.38 },
  { equipment_id: 'RP-01',  type: 'pump',    zone: 'Z-04', label: 'RAS Pump',            status: 'active',       active_alarm_id: null,           sx: 0.64,  sy: 0.38 },
  { equipment_id: 'WP-01',  type: 'pump',    zone: 'Z-04', label: 'WAS Pump',            status: 'active',       active_alarm_id: null,           sx: 0.61,  sy: 0.48 },

  // Z-05 Tertiary
  { equipment_id: 'UV-01',  type: 'uv',      zone: 'Z-05', label: 'UV Reactor',          status: 'active',       active_alarm_id: null,           sx: 0.74,  sy: 0.38 },
  { equipment_id: 'FL-01',  type: 'filter',  zone: 'Z-05', label: 'Sand Filter',         status: 'active',       active_alarm_id: null,           sx: 0.80,  sy: 0.38 },
  { equipment_id: 'CL-01',  type: 'dosing',  zone: 'Z-05', label: 'Chlorination',        status: 'active',       active_alarm_id: null,           sx: 0.77,  sy: 0.48 },

  // Z-06 Sludge
  { equipment_id: 'TH-01',  type: 'tank',    zone: 'Z-06', label: 'Thickener',           status: 'active',       active_alarm_id: null,           sx: 0.39,  sy: 0.69 },
  { equipment_id: 'DG-01',  type: 'tank',    zone: 'Z-06', label: 'Digester',            status: 'active',       active_alarm_id: null,           sx: 0.46,  sy: 0.69 },
  { equipment_id: 'DW-01',  type: 'press',   zone: 'Z-06', label: 'Dewatering Press',    status: 'active',       active_alarm_id: null,           sx: 0.425, sy: 0.78 },

  // Z-07 Discharge
  { equipment_id: 'FM-07',  type: 'sensor',  zone: 'Z-07', label: 'Effluent Meter',      status: 'active',       active_alarm_id: null,           sx: 0.90,  sy: 0.38 },
  { equipment_id: 'PMP-07', type: 'monitor', zone: 'Z-07', label: 'Permit Monitor',      status: 'active',       active_alarm_id: null,           sx: 0.94,  sy: 0.38 }
];
