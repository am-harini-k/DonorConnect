export const BLOOD_GROUPS = ['A+', 'A−', 'B+', 'B−', 'O+', 'O−', 'AB+', 'AB−']

export const NEARBY_REQUESTS = [
  {
    id: 'bayview-hospital',
    code: 'REQ101',
    bloodGroup: 'A+',
    hospital: 'Bayview Hospital',
    area: 'Puducherry',
    distance: '1.2 km away',
    shortDistance: '1.2 km',
    unitsCount: 3,
    units: '3 units',
    gate: 'Gate 2',
    status: 'Verified request',
    urgency: 'Urgent',
    address: 'Mission Street, White Town, Puducherry',
    neededBy: 'Today, within 4 hours',
    department: 'Emergency Trauma Ward',
  },
  {
    id: 'city-medical-centre',
    code: 'REQ102',
    bloodGroup: 'O−',
    hospital: 'City Medical Centre',
    area: 'Puducherry',
    distance: '2.6 km away',
    shortDistance: '2.6 km',
    unitsCount: 2,
    units: '2 units',
    gate: 'Main Block B',
    status: 'Verified request',
    urgency: 'Urgent',
    address: 'Anna Salai, Near Bus Stand, Puducherry',
    neededBy: 'Today, within 6 hours',
    department: 'Surgical Care Unit',
  },
  {
    id: 'coastal-hospital',
    code: 'REQ103',
    bloodGroup: 'B+',
    hospital: 'Coastal Hospital',
    area: 'Puducherry',
    distance: '4.1 km away',
    shortDistance: '4.1 km',
    unitsCount: 2,
    units: '2 units',
    gate: 'East Wing Reception',
    status: 'Verified request',
    urgency: 'Standard',
    address: 'East Coast Road, Lawspet, Puducherry',
    neededBy: 'Tomorrow morning',
    department: 'Maternity & Paediatric Wing',
  },
]

export const MAP_PINS = [
  {
    id: 'pin-o-neg',
    bloodGroup: 'O−',
    requestId: 'city-medical-centre',
    hospital: 'City Medical Centre',
    top: '25%',
    left: '25%',
  },
  {
    id: 'pin-a-pos',
    bloodGroup: 'A+',
    requestId: 'bayview-hospital',
    hospital: 'Bayview Hospital',
    top: '45%',
    left: '55%',
  },
  {
    id: 'pin-b-pos',
    bloodGroup: 'B+',
    requestId: 'coastal-hospital',
    hospital: 'Coastal Hospital',
    top: '66%',
    left: '39%',
  },
]

export const LOCATION_OPTIONS = [
  {
    label: 'White Town, Puducherry',
    shortLabel: 'Puducherry',
    radius: '5 km',
    donorMatches: { 'A+': 3, 'A−': 2, 'B+': 4, 'B−': 1, 'O+': 5, 'O−': 2, 'AB+': 2, 'AB−': 1 },
  },
  {
    label: 'White Town, Puducherry',
    shortLabel: 'Puducherry',
    radius: '10 km',
    donorMatches: { 'A+': 8, 'A−': 4, 'B+': 9, 'B−': 3, 'O+': 12, 'O−': 5, 'AB+': 4, 'AB−': 2 },
  },
  {
    label: 'White Town, Puducherry',
    shortLabel: 'Puducherry',
    radius: '15 km',
    donorMatches: { 'A+': 14, 'A−': 6, 'B+': 16, 'B−': 5, 'O+': 21, 'O−': 7, 'AB+': 7, 'AB−': 3 },
  },
]

export const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Choose your role',
    description: 'Request blood or offer to donate with the same account.',
  },
  {
    number: '02',
    title: 'Connect nearby',
    description:
      'Respond to a verified request. You decide when to share contact details.',
  },
  {
    number: '03',
    title: 'Meet at the hospital',
    description:
      'Hospital staff screen volunteers and confirm each donated unit.',
  },
]

export const FAQ_ITEMS = [
  {
    id: 'faq-respond',
    question: 'How do I respond to a request?',
    answer:
      'Select a verified hospital request near you and tap "View details" to review the required blood group, units, and location. Once confirmed, you can share your availability directly with the hospital desk.',
  },
  {
    id: 'faq-privacy',
    question: 'Who can see my phone number?',
    answer:
      'Your contact information stays private by default. It is shared only after you explicitly give consent to respond to a specific hospital-verified request.',
  },
  {
    id: 'faq-pause',
    question: 'Can I pause donation alerts?',
    answer:
      'Yes. You can pause or resume location-based emergency alerts at any time from your account preferences without losing your donation history.',
  },
]
