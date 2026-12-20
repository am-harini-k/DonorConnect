export const AVAILABLE_DONORS = [
  {
    id: 'donor-arun',
    name: 'Arun K.',
    bloodGroup: 'A+',
    area: 'White Town',
    distance: '1.1 km away',
    lastDonation: '4 months ago',
    verified: true,
    status: 'Available now',
  },
  {
    id: 'donor-meera',
    name: 'Meera S.',
    bloodGroup: 'O−',
    area: 'Mission Street',
    distance: '2.3 km away',
    lastDonation: '5 months ago',
    verified: true,
    status: 'Available now',
  },
  {
    id: 'donor-ravi',
    name: 'Ravi P.',
    bloodGroup: 'B+',
    area: 'Lawspet',
    distance: '3.8 km away',
    lastDonation: '6 months ago',
    verified: true,
    status: 'Available this week',
  },
]

export const MEMBER_MESSAGES = [
  {
    id: 'msg-bayview',
    sender: 'Bayview Hospital Desk',
    preview: 'Thank you for checking REQ101. Gate 2 is open until 8:00 PM.',
    time: '12 min ago',
    unread: true,
  },
  {
    id: 'msg-arun',
    sender: 'Arun K. (Consent approved)',
    preview: 'Available to reach Mission Street within 30 minutes.',
    time: '1 hour ago',
    unread: false,
  },
]

export const MEMBER_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Verified A+ request nearby',
    detail: 'Bayview Hospital needs 3 units (1.2 km away).',
    time: '10 min ago',
    type: 'urgent',
  },
  {
    id: 'notif-2',
    title: 'Privacy reminder',
    detail: 'Your phone number remains hidden until you consent.',
    time: 'Yesterday',
    type: 'info',
  },
  {
    id: 'notif-3',
    title: 'Single account ready',
    detail: 'Use this account to both request blood and volunteer.',
    time: '2 days ago',
    type: 'verified',
  },
]
