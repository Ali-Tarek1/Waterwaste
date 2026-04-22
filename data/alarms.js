// DM-01 — Alarm Objects
// Full alarm lifecycle per ISA-18.2: unacknowledged → acknowledged → shelved → resolved

const ALARMS = [
  {
    id: 'p02-zone-b',
    title: 'Pump Failure — P-02',
    severity: 'critical',
    state: 'unacknowledged',
    zone: 'Z-03',
    location: 'Biological Treatment · Aeration Basin B',
    timestamp: new Date(Date.now() - 142000).toISOString(),
    elapsed_seconds: 142,
    camera_id: 'CAM-ZB-04',
    equipment_node: 'P-02',
    stats: [
      { label: 'Pump ID',    value: 'P-02' },
      { label: 'Zone',       value: 'Z-03 / Aeration Basin B' },
      { label: 'Last Run',   value: '2026-04-06 16:38' },
      { label: 'Vibration',  value: '8.4 mm/s' },
      { label: 'Flow Loss',  value: '620 m³/h' },
      { label: 'Backup',     value: 'P-02B — Standby' }
    ],
    remediation_steps: [
      'Verify P-02B is on standby — check control panel indicator.',
      'Activate P-02B using "Activate Backup" button below (hold 2 s).',
      'Isolate P-02 feed line — close valve V-B-14.',
      'Notify Maintenance Engineer for P-02 inspection.',
      'Log action in shift handover notes.'
    ],
    actions: [
      { label: 'Activate Backup P-02B', type: 'control',  hold_required: true },
      { label: 'Escalate to Supervisor', type: 'escalate', hold_required: true }
    ],
    shelve: { available: true, max_duration_hours: 4, requires_reason: true },
    ack_log: [],
    hint: '→ Switch to backup P-02B. Isolate feed line.'
  },
  {
    id: 'overflow-inlet',
    title: 'Overflow Risk — Inlet',
    severity: 'critical',
    state: 'unacknowledged',
    zone: 'Z-01',
    location: 'Intake & Screening · Inlet Chamber',
    timestamp: new Date(Date.now() - 310000).toISOString(),
    elapsed_seconds: 310,
    camera_id: 'CAM-Z01-01',
    equipment_node: 'IV-01',
    stats: [
      { label: 'Valve ID',   value: 'IV-01' },
      { label: 'Zone',       value: 'Z-01 / Inlet Chamber' },
      { label: 'Last Check', value: '2026-04-06 17:55' },
      { label: 'Level',      value: '94% — near overflow' },
      { label: 'Inflow',     value: '4,820 m³/h' },
      { label: 'Backup',     value: 'Bypass valve BV-02' }
    ],
    remediation_steps: [
      'Throttle inlet valve IV-01 to 40% immediately (hold "Throttle" below).',
      'Open bypass valve BV-02 to distribute excess flow.',
      'Alert downstream zones Z-02/Z-03 of high-flow event.',
      'Monitor inlet chamber level continuously.',
      'If level exceeds 97%, engage emergency overflow divert.'
    ],
    actions: [
      { label: 'Throttle IV-01 (40%)',   type: 'control',  hold_required: true },
      { label: 'Escalate to Supervisor', type: 'escalate', hold_required: true }
    ],
    shelve: { available: true, max_duration_hours: 2, requires_reason: true },
    ack_log: [],
    hint: '→ Throttle inlet valve IV-01 immediately.'
  },
  {
    id: 'turb-high-z04',
    title: 'High Turbidity — Secondary',
    severity: 'warning',
    state: 'unacknowledged',
    zone: 'Z-04',
    location: 'Secondary Clarification · Effluent Weir',
    timestamp: new Date(Date.now() - 840000).toISOString(),
    elapsed_seconds: 840,
    camera_id: 'CAM-Z04-02',
    equipment_node: 'SC-04',
    stats: [
      { label: 'Unit',       value: 'Secondary Clarifier SC-04' },
      { label: 'Zone',       value: 'Z-04 / Effluent Weir' },
      { label: 'Turbidity',  value: '12.4 NTU (limit: 5 NTU)' },
      { label: 'TSS',        value: '28 mg/L' },
      { label: 'Scraper',    value: 'SC-04 — Running' },
      { label: 'Dosing',     value: 'Polymer — 3.2 mg/L' }
    ],
    remediation_steps: [
      'Increase polymer dosing rate to 5.0 mg/L.',
      'Check secondary clarifier scraper SC-04 for blockage.',
      'Reduce return sludge rate by 10% to improve blanket stability.',
      'Monitor effluent turbidity for improvement over 30 minutes.',
      'If no improvement, escalate to Maintenance Engineer.'
    ],
    actions: [
      { label: 'Increase Polymer Dose', type: 'control',  hold_required: true },
      { label: 'Escalate',              type: 'escalate', hold_required: true }
    ],
    shelve: { available: true, max_duration_hours: 4, requires_reason: true },
    ack_log: [],
    hint: '→ Increase polymer dosing. Check scraper SC-04.'
  },
  {
    id: 'do-low-z03',
    title: 'DO Sensor Offline — DS-3',
    severity: 'warning',
    state: 'unacknowledged',
    zone: 'Z-03',
    location: 'Biological Treatment · Aeration Tank 3',
    timestamp: new Date(Date.now() - 1260000).toISOString(),
    elapsed_seconds: 1260,
    camera_id: null,
    equipment_node: 'DS-3',
    stats: [
      { label: 'Sensor ID',  value: 'DS-3' },
      { label: 'Zone',       value: 'Z-03 / Aeration Tank 3' },
      { label: 'Last Read',  value: '2026-04-06 15:12' },
      { label: 'Last DO',    value: '5.1 mg/L' },
      { label: 'Fault',      value: 'Communication timeout' },
      { label: 'Backup',     value: 'Manual probe available' }
    ],
    remediation_steps: [
      'Perform manual DO measurement at Aeration Tank 3 access point.',
      'Check DS-3 sensor cable connection at junction box JB-T3.',
      'Inspect sensor head for fouling — clean membrane if required.',
      'If sensor non-responsive after cleaning, schedule replacement.',
      'Log manual measurements every 15 minutes until sensor restored.'
    ],
    actions: [
      { label: 'Mark for Maintenance', type: 'control',  hold_required: true },
      { label: 'Escalate',             type: 'escalate', hold_required: true }
    ],
    shelve: { available: true, max_duration_hours: 4, requires_reason: true },
    ack_log: [],
    hint: '→ Manual DO check required. Inspect DS-3 sensor.'
  }
];
