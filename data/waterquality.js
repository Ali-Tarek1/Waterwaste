// DM-02 — Water Quality Parameter Objects
// 8 parameters per PRD v2.0 FR-02-C
// Warning triggers at 15% before permit limit

const WATER_QUALITY = [
  {
    parameter: 'pH',
    parameter_id: 'pH',
    zone: 'Z-07',
    value: 7.2,
    unit: '',
    status: 'normal',
    operational_range: { min: 6.5, max: 8.5 },
    permit_limit: { type: 'range', min: 6.0, max: 9.0 },
    warning_threshold_pct: 15,
    trend: 'stable',
    tooltip: 'Permit: 6.0–9.0 | Operational: 6.5–8.5'
  },
  {
    parameter: 'Dissolved Oxygen',
    parameter_id: 'DO',
    zone: 'Z-03',
    value: 4.8,
    unit: 'mg/L',
    status: 'warning',
    operational_range: { min: 6.0, max: 10.0 },
    permit_limit: { type: 'minimum', value: 2.0 },
    warning_threshold_pct: 15,
    trend: 'falling',
    tooltip: 'Permit: > 2.0 mg/L | Operational: > 6.0 mg/L'
  },
  {
    parameter: 'Turbidity',
    parameter_id: 'NTU',
    zone: 'Z-07',
    value: 9.2,
    unit: 'NTU',
    status: 'critical',
    operational_range: { min: 0, max: 3.0 },
    permit_limit: { type: 'maximum', value: 5.0 },
    warning_threshold_pct: 15,
    trend: 'rising',
    tooltip: 'Permit: < 5 NTU | Operational: < 3 NTU'
  },
  {
    parameter: 'Temperature',
    parameter_id: 'TEMP',
    zone: 'Z-03',
    value: 18.4,
    unit: '°C',
    status: 'normal',
    operational_range: { min: 15.0, max: 25.0 },
    permit_limit: { type: 'range', min: 10.0, max: 30.0 },
    warning_threshold_pct: 15,
    trend: 'stable',
    tooltip: 'Permit: 10–30 °C | Operational: 15–25 °C'
  },
  {
    parameter: 'Total Suspended Solids',
    parameter_id: 'TSS',
    zone: 'Z-07',
    value: 18.0,
    unit: 'mg/L',
    status: 'normal',
    operational_range: { min: 0, max: 20.0 },
    permit_limit: { type: 'maximum', value: 30.0 },
    warning_threshold_pct: 15,
    trend: 'stable',
    tooltip: 'Permit: < 30 mg/L | Operational: < 20 mg/L'
  },
  {
    parameter: 'BOD₅',
    parameter_id: 'BOD',
    zone: 'Z-07',
    value: 16.5,
    unit: 'mg/L',
    status: 'normal',
    operational_range: { min: 0, max: 20.0 },
    permit_limit: { type: 'maximum', value: 25.0 },
    warning_threshold_pct: 15,
    trend: 'falling',
    tooltip: 'Permit: < 25 mg/L | Operational: < 20 mg/L'
  },
  {
    parameter: 'Ammonia (NH₃-N)',
    parameter_id: 'NH3',
    zone: 'Z-03',
    value: 3.8,
    unit: 'mg/L',
    status: 'warning',
    operational_range: { min: 0, max: 3.0 },
    permit_limit: { type: 'maximum', value: 5.0 },
    warning_threshold_pct: 15,
    trend: 'rising',
    tooltip: 'Permit: < 5.0 mg/L | Operational: < 3.0 mg/L'
  },
  {
    parameter: 'Chlorine Residual',
    parameter_id: 'CL2',
    zone: 'Z-05',
    value: 0.8,
    unit: 'mg/L',
    status: 'normal',
    operational_range: { min: 0.5, max: 2.0 },
    permit_limit: { type: 'range', min: 0.2, max: 4.0 },
    warning_threshold_pct: 15,
    trend: 'stable',
    tooltip: 'Permit: 0.2–4.0 mg/L | Operational: 0.5–2.0 mg/L'
  }
];
