const API_BASE_URL = 'http://localhost:5000/api';

// Fallback initial mock data in case backend is offline
export const FALLBACK_AIZAWL_PARKING = [
  {
    id: 1,
    name: 'Bara Bazar Multi-Level Parking',
    locality: 'Dawrpui',
    address: 'Opposite Millennium Centre, Bara Bazar, Aizawl, Mizoram 796001',
    latitude: 23.7315,
    longitude: 92.7179,
    hourly_rate: 30.0,
    total_slots: 12,
    available_slots: 4,
    booked_slots: 3,
    occupied_slots: 5,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['CCTV 24/7', 'Multi-tier Ramp', 'Security Guard', 'Covered Parking'],
    slots: [
      { id: 101, slot_number: 'BB-G01', slot_type: 'Car', floor: 'Ground Floor', status: 'filled', vehicle_number: 'MZ-01-A-4921' },
      { id: 102, slot_number: 'BB-G02', slot_type: 'Car', floor: 'Ground Floor', status: 'filled', vehicle_number: 'MZ-01-C-8812' },
      { id: 103, slot_number: 'BB-G03', slot_type: 'Car', floor: 'Ground Floor', status: 'booked', vehicle_number: 'MZ-01-E-1034' },
      { id: 104, slot_number: 'BB-G04', slot_type: 'Car', floor: 'Ground Floor', status: 'empty', vehicle_number: null },
      { id: 105, slot_number: 'BB-G05', slot_type: 'EV', floor: 'Ground Floor', status: 'empty', vehicle_number: null },
      { id: 106, slot_number: 'BB-101', slot_type: 'Car', floor: 'Floor 1', status: 'booked', vehicle_number: 'MZ-01-F-7622' },
      { id: 107, slot_number: 'BB-102', slot_type: 'Car', floor: 'Floor 1', status: 'filled', vehicle_number: 'MZ-01-D-3190' },
      { id: 108, slot_number: 'BB-103', slot_type: 'Car', floor: 'Floor 1', status: 'empty', vehicle_number: null },
      { id: 109, slot_number: 'BB-201', slot_type: 'Bike', floor: 'Floor 2', status: 'empty', vehicle_number: null },
      { id: 110, slot_number: 'BB-202', slot_type: 'Bike', floor: 'Floor 2', status: 'filled', vehicle_number: 'MZ-01-K-5541' },
      { id: 111, slot_number: 'BB-203', slot_type: 'Bike', floor: 'Floor 2', status: 'booked', vehicle_number: 'MZ-01-M-9021' },
      { id: 112, slot_number: 'BB-204', slot_type: 'Bike', floor: 'Floor 2', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 2,
    name: 'Zarkawt Traffic Point Parking Hub',
    locality: 'Zarkawt',
    address: 'Near Baptist Church & Sikulpuikawn Junction, Zarkawt, Aizawl 796007',
    latitude: 23.7378,
    longitude: 92.7153,
    hourly_rate: 25.0,
    total_slots: 9,
    available_slots: 3,
    booked_slots: 2,
    occupied_slots: 4,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler'],
    features: ['CCTV Surveillance', 'Automated Ticketing', 'Covered'],
    slots: [
      { id: 201, slot_number: 'ZK-01', slot_type: 'Car', floor: 'Level 1', status: 'filled', vehicle_number: 'MZ-01-B-1142' },
      { id: 202, slot_number: 'ZK-02', slot_type: 'Car', floor: 'Level 1', status: 'filled', vehicle_number: 'MZ-01-H-8093' },
      { id: 203, slot_number: 'ZK-03', slot_type: 'Car', floor: 'Level 1', status: 'filled', vehicle_number: 'MZ-01-N-6643' },
      { id: 204, slot_number: 'ZK-04', slot_type: 'Car', floor: 'Level 1', status: 'booked', vehicle_number: 'MZ-01-P-3321' },
      { id: 205, slot_number: 'ZK-05', slot_type: 'Car', floor: 'Level 1', status: 'empty', vehicle_number: null },
      { id: 206, slot_number: 'ZK-06', slot_type: 'Car', floor: 'Level 1', status: 'empty', vehicle_number: null },
      { id: 207, slot_number: 'ZK-B1', slot_type: 'Bike', floor: 'Ground', status: 'filled', vehicle_number: 'MZ-01-J-7711' },
      { id: 208, slot_number: 'ZK-B2', slot_type: 'Bike', floor: 'Ground', status: 'booked', vehicle_number: 'MZ-01-L-2345' },
      { id: 209, slot_number: 'ZK-B3', slot_type: 'Bike', floor: 'Ground', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 3,
    name: 'Khatla Secretariat Complex Parking',
    locality: 'Khatla',
    address: 'New Secretariat Complex Road, Khatla, Aizawl, Mizoram 796001',
    latitude: 23.7196,
    longitude: 92.7145,
    hourly_rate: 20.0,
    total_slots: 9,
    available_slots: 6,
    booked_slots: 2,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['EV Fast Charging', 'High Security Zone', 'Wide Bays'],
    slots: [
      { id: 301, slot_number: 'KH-EV1', slot_type: 'EV', floor: 'VIP Wing', status: 'booked', vehicle_number: 'MZ-01-Q-2024' },
      { id: 302, slot_number: 'KH-EV2', slot_type: 'EV', floor: 'VIP Wing', status: 'empty', vehicle_number: null },
      { id: 303, slot_number: 'KH-C1', slot_type: 'Car', floor: 'General Bay', status: 'empty', vehicle_number: null },
      { id: 304, slot_number: 'KH-C2', slot_type: 'Car', floor: 'General Bay', status: 'empty', vehicle_number: null },
      { id: 305, slot_number: 'KH-C3', slot_type: 'Car', floor: 'General Bay', status: 'filled', vehicle_number: 'MZ-01-G-5002' },
      { id: 306, slot_number: 'KH-C4', slot_type: 'Car', floor: 'General Bay', status: 'booked', vehicle_number: 'MZ-01-X-9981' },
      { id: 307, slot_number: 'KH-C5', slot_type: 'Car', floor: 'General Bay', status: 'empty', vehicle_number: null },
      { id: 308, slot_number: 'KH-B1', slot_type: 'Bike', floor: 'Two-Wheeler Bay', status: 'empty', vehicle_number: null },
      { id: 309, slot_number: 'KH-B2', slot_type: 'Bike', floor: 'Two-Wheeler Bay', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 4,
    name: 'Chanmari West Commercial Parking Lot',
    locality: 'Chanmari',
    address: 'Near Chanmari YMA Hall, Chanmari West, Aizawl 796007',
    latitude: 23.746,
    longitude: 92.723,
    hourly_rate: 25.0,
    total_slots: 6,
    available_slots: 0,
    booked_slots: 2,
    occupied_slots: 4,
    status: 'Full',
    vehicle_types: ['Car', 'Two-Wheeler'],
    features: ['CCTV', '24/7 Attendant', 'Easy Road Access'],
    slots: [
      { id: 401, slot_number: 'CM-01', slot_type: 'Car', floor: 'Basement', status: 'filled', vehicle_number: 'MZ-01-C-1982' },
      { id: 402, slot_number: 'CM-02', slot_type: 'Car', floor: 'Basement', status: 'filled', vehicle_number: 'MZ-01-D-4412' },
      { id: 403, slot_number: 'CM-03', slot_type: 'Car', floor: 'Basement', status: 'filled', vehicle_number: 'MZ-01-A-9922' },
      { id: 404, slot_number: 'CM-04', slot_type: 'Car', floor: 'Basement', status: 'booked', vehicle_number: 'MZ-01-R-3100' },
      { id: 405, slot_number: 'CM-05', slot_type: 'Car', floor: 'Basement', status: 'booked', vehicle_number: 'MZ-01-H-4455' },
      { id: 406, slot_number: 'CM-06', slot_type: 'Car', floor: 'Basement', status: 'filled', vehicle_number: 'MZ-01-L-8833' },
    ],
  },
  {
    id: 5,
    name: 'Mission Veng Hospital & Market Parking',
    locality: 'Mission Veng',
    address: 'Hospital Road, Near Synod Conference Centre, Mission Veng, Aizawl',
    latitude: 23.714,
    longitude: 92.7225,
    hourly_rate: 15.0,
    total_slots: 8,
    available_slots: 5,
    booked_slots: 2,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler'],
    features: ['Wheelchair Friendly', 'Security Guard', 'Shaded Bays'],
    slots: [
      { id: 501, slot_number: 'MV-01', slot_type: 'Car', floor: 'North Yard', status: 'empty', vehicle_number: null },
      { id: 502, slot_number: 'MV-02', slot_type: 'Car', floor: 'North Yard', status: 'empty', vehicle_number: null },
      { id: 503, slot_number: 'MV-03', slot_type: 'Car', floor: 'North Yard', status: 'booked', vehicle_number: 'MZ-01-E-7112' },
      { id: 504, slot_number: 'MV-04', slot_type: 'Car', floor: 'North Yard', status: 'filled', vehicle_number: 'MZ-01-F-1200' },
      { id: 505, slot_number: 'MV-05', slot_type: 'Car', floor: 'North Yard', status: 'empty', vehicle_number: null },
      { id: 506, slot_number: 'MV-B1', slot_type: 'Bike', floor: 'Bike Deck', status: 'empty', vehicle_number: null },
      { id: 507, slot_number: 'MV-B2', slot_type: 'Bike', floor: 'Bike Deck', status: 'booked', vehicle_number: 'MZ-01-J-9901' },
      { id: 508, slot_number: 'MV-B3', slot_type: 'Bike', floor: 'Bike Deck', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 6,
    name: 'Bawngkawn Junction Smart Parking Plaza',
    locality: 'Bawngkawn',
    address: 'Highway Junction, Bawngkawn, Aizawl, Mizoram 796014',
    latitude: 23.7582,
    longitude: 92.7351,
    hourly_rate: 20.0,
    total_slots: 8,
    available_slots: 4,
    booked_slots: 1,
    occupied_slots: 3,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['Automated Sensor', 'EV Fast Charger', 'Guarded', 'CCTV'],
    slots: [
      { id: 601, slot_number: 'BK-01', slot_type: 'Car', floor: 'Ground', status: 'filled', vehicle_number: 'MZ-01-T-6543' },
      { id: 602, slot_number: 'BK-02', slot_type: 'Car', floor: 'Ground', status: 'filled', vehicle_number: 'MZ-01-W-1212' },
      { id: 603, slot_number: 'BK-03', slot_type: 'EV', floor: 'Ground', status: 'empty', vehicle_number: null },
      { id: 604, slot_number: 'BK-04', slot_type: 'Car', floor: 'Ground', status: 'empty', vehicle_number: null },
      { id: 605, slot_number: 'BK-05', slot_type: 'Car', floor: 'Ground', status: 'booked', vehicle_number: 'MZ-01-Y-7788' },
      { id: 606, slot_number: 'BK-06', slot_type: 'Bike', floor: 'Ground', status: 'empty', vehicle_number: null },
      { id: 607, slot_number: 'BK-07', slot_type: 'Bike', floor: 'Ground', status: 'filled', vehicle_number: 'MZ-01-M-3411' },
      { id: 608, slot_number: 'BK-08', slot_type: 'Bike', floor: 'Ground', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 7,
    name: 'Kulikawn General Hospital Parking',
    locality: 'Kulikawn',
    address: 'Main Road, Kulikawn, Aizawl, Mizoram 796005',
    latitude: 23.6980,
    longitude: 92.7190,
    hourly_rate: 15.0,
    total_slots: 4,
    available_slots: 3,
    booked_slots: 0,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler'],
    features: ['CCTV', '24/7 Security', 'Shaded Bays'],
    slots: [
      { id: 701, slot_number: 'KK-01', slot_type: 'Car', floor: 'Ground', status: 'empty', vehicle_number: null },
      { id: 702, slot_number: 'KK-02', slot_type: 'Car', floor: 'Ground', status: 'filled', vehicle_number: 'MZ-01-D-2211' },
      { id: 703, slot_number: 'KK-03', slot_type: 'Bike', floor: 'Ground', status: 'empty', vehicle_number: null },
      { id: 704, slot_number: 'KK-04', slot_type: 'Car', floor: 'Ground', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 8,
    name: 'Ramhlun Sports Complex Parking Yard',
    locality: 'Ramhlun',
    address: 'Sports Complex Road, Ramhlun North, Aizawl, Mizoram',
    latitude: 23.7505,
    longitude: 92.7430,
    hourly_rate: 20.0,
    total_slots: 4,
    available_slots: 2,
    booked_slots: 1,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['Wide Open Bays', 'Event Friendly', 'CCTV'],
    slots: [
      { id: 801, slot_number: 'RM-01', slot_type: 'Car', floor: 'East Wing', status: 'empty', vehicle_number: null },
      { id: 802, slot_number: 'RM-02', slot_type: 'Car', floor: 'East Wing', status: 'booked', vehicle_number: 'MZ-01-K-4421' },
      { id: 803, slot_number: 'RM-03', slot_type: 'EV', floor: 'East Wing', status: 'empty', vehicle_number: null },
      { id: 804, slot_number: 'RM-04', slot_type: 'Bike', floor: 'East Wing', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 9,
    name: 'MZU Campus Gateway Parking Lot',
    locality: 'Tanhril',
    address: 'Mizoram University Main Gate, Tanhril, Aizawl, Mizoram 796004',
    latitude: 23.7360,
    longitude: 92.6640,
    hourly_rate: 10.0,
    total_slots: 4,
    available_slots: 3,
    booked_slots: 0,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['University Guarded', 'EV Charging', 'Shaded Trees'],
    slots: [
      { id: 901, slot_number: 'MZU-01', slot_type: 'Car', floor: 'Gate Yard', status: 'empty', vehicle_number: null },
      { id: 902, slot_number: 'MZU-02', slot_type: 'Car', floor: 'Gate Yard', status: 'empty', vehicle_number: null },
      { id: 903, slot_number: 'MZU-03', slot_type: 'Bike', floor: 'Gate Yard', status: 'empty', vehicle_number: null },
      { id: 904, slot_number: 'MZU-04', slot_type: 'EV', floor: 'Gate Yard', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 10,
    name: 'ISBT Thuampui Bus & Vehicle Terminal',
    locality: 'Thuampui',
    address: 'Inter-State Bus Terminal, Thuampui, Aizawl, Mizoram 796017',
    latitude: 23.7680,
    longitude: 92.7480,
    hourly_rate: 20.0,
    total_slots: 4,
    available_slots: 2,
    booked_slots: 1,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'Bus'],
    features: ['Multi-tier', '24/7 Transit', 'Heavy Duty Ramp'],
    slots: [
      { id: 1001, slot_number: 'IS-01', slot_type: 'Car', floor: 'Transit Deck', status: 'empty', vehicle_number: null },
      { id: 1002, slot_number: 'IS-02', slot_type: 'Car', floor: 'Transit Deck', status: 'filled', vehicle_number: 'MZ-01-A-1299' },
      { id: 1003, slot_number: 'IS-03', slot_type: 'Car', floor: 'Transit Deck', status: 'empty', vehicle_number: null },
      { id: 1004, slot_number: 'IS-04', slot_type: 'Bike', floor: 'Transit Deck', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 11,
    name: 'Sairang Railway Station Parking Lot',
    locality: 'Sairang',
    address: 'Station Approach Road, Sairang, Aizawl District, Mizoram',
    latitude: 23.7980,
    longitude: 92.6580,
    hourly_rate: 20.0,
    total_slots: 3,
    available_slots: 3,
    booked_slots: 0,
    occupied_slots: 0,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['Railway Station Transit', 'Covered', 'CCTV', 'Guarded'],
    slots: [
      { id: 1101, slot_number: 'SR-01', slot_type: 'Car', floor: 'Station Concourse', status: 'empty', vehicle_number: null },
      { id: 1102, slot_number: 'SR-02', slot_type: 'Car', floor: 'Station Concourse', status: 'empty', vehicle_number: null },
      { id: 1103, slot_number: 'SR-03', slot_type: 'Bike', floor: 'Station Concourse', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 12,
    name: 'Lengpui Airport Public Parking Plaza',
    locality: 'Lengpui',
    address: 'Airport Terminal Road, Lengpui, Mizoram 796410',
    latitude: 23.8407,
    longitude: 92.6192,
    hourly_rate: 40.0,
    total_slots: 4,
    available_slots: 2,
    booked_slots: 1,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['Airport Security', 'Dedicated EV Charging', 'Long-stay Discount'],
    slots: [
      { id: 1201, slot_number: 'LP-01', slot_type: 'Car', floor: 'Terminal Forecourt', status: 'empty', vehicle_number: null },
      { id: 1202, slot_number: 'LP-02', slot_type: 'Car', floor: 'Terminal Forecourt', status: 'filled', vehicle_number: 'MZ-01-P-8800' },
      { id: 1203, slot_number: 'LP-03', slot_type: 'EV', floor: 'Terminal Forecourt', status: 'empty', vehicle_number: null },
      { id: 1204, slot_number: 'LP-04', slot_type: 'Bike', floor: 'Terminal Forecourt', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 13,
    name: 'Lunglei Main Bazar Central Parking',
    locality: 'Bazar Veng',
    address: 'Main Bazar Road, Lunglei, Mizoram 796701',
    latitude: 22.8875,
    longitude: 92.7380,
    hourly_rate: 20.0,
    total_slots: 3,
    available_slots: 2,
    booked_slots: 0,
    occupied_slots: 1,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler'],
    features: ['District Center', 'Guarded', 'CCTV'],
    slots: [
      { id: 1301, slot_number: 'LL-01', slot_type: 'Car', floor: 'Level 1', status: 'empty', vehicle_number: null },
      { id: 1302, slot_number: 'LL-02', slot_type: 'Car', floor: 'Level 1', status: 'filled', vehicle_number: 'MZ-02-A-5012' },
      { id: 1303, slot_number: 'LL-03', slot_type: 'Bike', floor: 'Ground', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 14,
    name: 'Champhai Indo-Myanmar Border Trade Parking',
    locality: 'Vengthlang',
    address: 'Main Bazar, Champhai, Mizoram 796321',
    latitude: 23.4750,
    longitude: 93.3280,
    hourly_rate: 25.0,
    total_slots: 3,
    available_slots: 3,
    booked_slots: 0,
    occupied_slots: 0,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'Commercial'],
    features: ['Border Trade Parking', 'Security Guard', 'Open Bays'],
    slots: [
      { id: 1401, slot_number: 'CP-01', slot_type: 'Car', floor: 'Main Yard', status: 'empty', vehicle_number: null },
      { id: 1402, slot_number: 'CP-02', slot_type: 'Car', floor: 'Main Yard', status: 'empty', vehicle_number: null },
      { id: 1403, slot_number: 'CP-03', slot_type: 'Bike', floor: 'Main Yard', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 15,
    name: 'Kolasib Diakkawn Highway Hub Parking',
    locality: 'Diakkawn',
    address: 'NH-54 Intersection, Diakkawn, Kolasib, Mizoram 796081',
    latitude: 24.2340,
    longitude: 92.6840,
    hourly_rate: 20.0,
    total_slots: 3,
    available_slots: 3,
    booked_slots: 0,
    occupied_slots: 0,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler', 'EV'],
    features: ['Highway Hub', '24/7 Food & Fuel Access', 'Guarded'],
    slots: [
      { id: 1501, slot_number: 'KL-01', slot_type: 'Car', floor: 'Forecourt', status: 'empty', vehicle_number: null },
      { id: 1502, slot_number: 'KL-02', slot_type: 'Car', floor: 'Forecourt', status: 'empty', vehicle_number: null },
      { id: 1503, slot_number: 'KL-03', slot_type: 'Bike', floor: 'Forecourt', status: 'empty', vehicle_number: null },
    ],
  },
  {
    id: 16,
    name: 'Serchhip Bazar Veng Central Parking',
    locality: 'Bazar Veng',
    address: 'Main Town Bazar, Serchhip, Mizoram 796181',
    latitude: 23.3100,
    longitude: 92.8520,
    hourly_rate: 15.0,
    total_slots: 2,
    available_slots: 2,
    booked_slots: 0,
    occupied_slots: 0,
    status: 'Available',
    vehicle_types: ['Car', 'Two-Wheeler'],
    features: ['Market Access', 'Paved Surface', 'CCTV'],
    slots: [
      { id: 1601, slot_number: 'SC-01', slot_type: 'Car', floor: 'Ground', status: 'empty', vehicle_number: null },
      { id: 1602, slot_number: 'SC-02', slot_type: 'Bike', floor: 'Ground', status: 'empty', vehicle_number: null },
    ],
  },
];

export const FALLBACK_BOOKING_HISTORY = [
  {
    id: 1,
    booking_reference: 'AZW-BK-9182',
    user_name: 'Lalremruata Colney',
    slot_id: 103,
    slot_number: 'BB-G03',
    slot_type: 'Car',
    floor: 'Ground Floor',
    location_id: 1,
    location_name: 'Bara Bazar Multi-Level Parking',
    locality: 'Dawrpui',
    address: 'Opposite Millennium Centre, Bara Bazar, Aizawl',
    vehicle_number: 'MZ-01-E-1034',
    hourly_rate: 30.0,
    total_amount: 60.0,
    duration_hours: 2,
    status: 'ACTIVE',
    booked_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 2,
    booking_reference: 'AZW-BK-7219',
    user_name: 'Vanlalhruaii Sailo',
    slot_id: 106,
    slot_number: 'BB-101',
    slot_type: 'Car',
    floor: 'Floor 1',
    location_id: 1,
    location_name: 'Bara Bazar Multi-Level Parking',
    locality: 'Dawrpui',
    address: 'Opposite Millennium Centre, Bara Bazar, Aizawl',
    vehicle_number: 'MZ-01-F-7622',
    hourly_rate: 30.0,
    total_amount: 90.0,
    duration_hours: 3,
    status: 'ACTIVE',
    booked_at: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
  },
  {
    id: 3,
    booking_reference: 'AZW-BK-4091',
    user_name: 'C. Lalthanmawia',
    slot_id: 204,
    slot_number: 'ZK-04',
    slot_type: 'Car',
    floor: 'Level 1',
    location_id: 2,
    location_name: 'Zarkawt Traffic Point Parking Hub',
    locality: 'Zarkawt',
    address: 'Near Sikulpuikawn Junction, Zarkawt, Aizawl',
    vehicle_number: 'MZ-01-P-3321',
    hourly_rate: 25.0,
    total_amount: 50.0,
    duration_hours: 2,
    status: 'ACTIVE',
    booked_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: 4,
    booking_reference: 'AZW-BK-2384',
    user_name: 'Lalhmangaiha',
    slot_id: 301,
    slot_number: 'KH-EV1',
    slot_type: 'EV',
    floor: 'VIP Wing',
    location_id: 3,
    location_name: 'Khatla Secretariat Complex Parking',
    locality: 'Khatla',
    address: 'New Secretariat Complex Road, Khatla, Aizawl',
    vehicle_number: 'MZ-01-Q-2024',
    hourly_rate: 20.0,
    total_amount: 80.0,
    duration_hours: 4,
    status: 'COMPLETED',
    booked_at: new Date(Date.now() - 28 * 3600 * 1000).toISOString(),
    completed_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
  },
  {
    id: 5,
    booking_reference: 'AZW-BK-1102',
    user_name: 'Zonunsanga',
    slot_id: 404,
    slot_number: 'CM-04',
    slot_type: 'Car',
    floor: 'Basement',
    location_id: 4,
    location_name: 'Chanmari West Commercial Parking Lot',
    locality: 'Chanmari',
    address: 'Near Chanmari YMA Hall, Chanmari West, Aizawl',
    vehicle_number: 'MZ-01-R-3100',
    hourly_rate: 25.0,
    total_amount: 50.0,
    duration_hours: 2,
    status: 'COMPLETED',
    booked_at: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    completed_at: new Date(Date.now() - 70 * 3600 * 1000).toISOString(),
  },
];

// Haversine distance in km
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export async function fetchAizawlLocations(locality = '', lat = null, lng = null, radiusKm = null) {
  try {
    const params = new URLSearchParams();
    if (locality && locality !== 'All') params.append('locality', locality);
    if (lat !== null && lat !== undefined) params.append('lat', lat);
    if (lng !== null && lng !== undefined) params.append('lng', lng);
    if (radiusKm !== null && radiusKm !== undefined) params.append('radius_km', radiusKm);

    const queryString = params.toString();
    const url = queryString ? `${API_BASE_URL}/parking/locations?${queryString}` : `${API_BASE_URL}/parking/locations`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const data = await response.json();
    return data.locations || [];
  } catch (err) {
    console.warn('API error or backend offline, falling back to local Aizawl dataset:', err);
    let list = [...FALLBACK_AIZAWL_PARKING];
    if (locality && locality !== 'All') {
      const q = locality.toLowerCase().trim();
      list = list.filter((loc) =>
        loc.locality.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        (loc.address && loc.address.toLowerCase().includes(q))
      );
    }
    if (lat !== null && lng !== null) {
      list = list.map((loc) => {
        const d = calculateDistanceKm(lat, lng, loc.latitude, loc.longitude);
        return { ...loc, distance_km: d };
      });
      if (radiusKm !== null && radiusKm !== undefined) {
        list = list.filter((loc) => loc.distance_km <= radiusKm);
      }
      list.sort((a, b) => a.distance_km - b.distance_km);
    }
    return list;
  }
}

export async function bookSlotApi(slotId, vehicleNumber, userId = null, userName = 'Guest Driver', durationHours = 2) {
  try {
    const response = await fetch(`${API_BASE_URL}/parking/book-slot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slot_id: slotId,
        vehicle_number: vehicleNumber,
        user_id: userId,
        user_name: userName,
        duration_hours: durationHours
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to book parking slot');
    }
    return data;
  } catch (err) {
    // If backend is offline, update fallback simulation
    for (const loc of FALLBACK_AIZAWL_PARKING) {
      const targetSlot = loc.slots.find((s) => s.id === slotId);
      if (targetSlot) {
        if (targetSlot.status !== 'empty') {
          throw new Error(`Slot is already ${targetSlot.status}`);
        }
        targetSlot.status = 'booked';
        targetSlot.vehicle_number = vehicleNumber.toUpperCase();
        loc.available_slots = Math.max(0, loc.available_slots - 1);
        loc.booked_slots += 1;

        const mockHistoryItem = {
          id: Date.now(),
          booking_reference: `AZW-BK-${Math.floor(1000 + Math.random() * 9000)}`,
          user_name: userName,
          slot_id: targetSlot.id,
          slot_number: targetSlot.slot_number,
          slot_type: targetSlot.slot_type,
          floor: targetSlot.floor,
          location_id: loc.id,
          location_name: loc.name,
          locality: loc.locality,
          address: loc.address,
          vehicle_number: vehicleNumber.toUpperCase(),
          hourly_rate: loc.hourly_rate,
          total_amount: loc.hourly_rate * durationHours,
          duration_hours: durationHours,
          status: 'ACTIVE',
          booked_at: new Date().toISOString()
        };
        FALLBACK_BOOKING_HISTORY.unshift(mockHistoryItem);

        return {
          message: `Slot ${targetSlot.slot_number} reserved successfully in ${loc.name}!`,
          booking: mockHistoryItem,
          slot: targetSlot,
          location: loc,
        };
      }
    }
    throw err;
  }
}

export async function fetchBookingHistory(userId = null) {
  try {
    const url = userId ? `${API_BASE_URL}/parking/bookings?user_id=${userId}` : `${API_BASE_URL}/parking/bookings`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch booking history');
    }
    const data = await response.json();
    return data.bookings || [];
  } catch (err) {
    console.warn('Backend offline, returning fallback bookings history:', err);
    return FALLBACK_BOOKING_HISTORY;
  }
}

export async function cancelBookingApi(slotId) {
  try {
    const response = await fetch(`${API_BASE_URL}/parking/cancel-booking/${slotId}`, {
      method: 'POST',
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to cancel slot reservation');
    }
    return data;
  } catch (err) {
    for (const loc of FALLBACK_AIZAWL_PARKING) {
      const targetSlot = loc.slots.find((s) => s.id === slotId);
      if (targetSlot && targetSlot.status === 'booked') {
        targetSlot.status = 'empty';
        targetSlot.vehicle_number = null;
        loc.available_slots += 1;
        loc.booked_slots = Math.max(0, loc.booked_slots - 1);

        const hist = FALLBACK_BOOKING_HISTORY.find((b) => b.slot_id === slotId && b.status === 'ACTIVE');
        if (hist) {
          hist.status = 'CANCELLED';
          hist.completed_at = new Date().toISOString();
        }

        return {
          message: `Slot ${targetSlot.slot_number} released and is now empty!`,
          slot: targetSlot,
        };
      }
    }
    throw err;
  }
}

export async function completeBookingApi(bookingId) {
  try {
    const response = await fetch(`${API_BASE_URL}/parking/bookings/${bookingId}/complete`, {
      method: 'POST',
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to complete booking');
    }
    return data;
  } catch (err) {
    const hist = FALLBACK_BOOKING_HISTORY.find((b) => b.id === bookingId);
    if (hist) {
      hist.status = 'COMPLETED';
      hist.completed_at = new Date().toISOString();
      return { message: 'Booking marked as completed', booking: hist };
    }
    throw err;
  }
}

export async function validateLandImageApi(imageData) {
  const response = await fetch(`${API_BASE_URL}/parking/validate-land-image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_data: imageData }),
  });
  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.detail || 'Failed to validate uploaded image');
    err.isApiError = true;
    err.status = response.status;
    throw err;
  }
  return data;
}

export async function trainLandImageModelApi(payload) {
  const response = await fetch(`${API_BASE_URL}/parking/train-land-image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.detail || 'Failed to train model on uploaded image');
    err.isApiError = true;
    err.status = response.status;
    throw err;
  }
  return data;
}

export async function submitLandAssessmentApi(landData) {
  try {
    const response = await fetch(`${API_BASE_URL}/parking/evaluate-land`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(landData),
    });
    const data = await response.json();
    if (!response.ok) {
      const apiErr = new Error(data.detail || 'Failed to evaluate land');
      apiErr.isApiError = true;
      apiErr.status = response.status;
      throw apiErr;
    }
    return data;
  } catch (err) {
    if (err?.isApiError) {
      throw err;
    }
    console.warn('Backend offline, running local client assessment calculation:', err);
    // Offline simulation calculation
    const area = landData.approx_area_sqft || 1500;
    const cars = Math.max(1, Math.floor((area * 0.70) / 230));
    const bikes = Math.max(2, Math.floor((area * 0.25) / 35));
    const monthlyRev = (cars * 25 * 8 * 26) + (bikes * 10 * 8 * 26);

    const surface = landData.surface_condition || 'Paved Concrete';
    const roadWidth = landData.road_access_width || 'Double Lane (> 16 ft)';
    const slope = landData.hill_slope_angle || 'Gentle (0-10 deg)';
    const lighting = landData.lighting_night_safety || 'Moderate Streetlight';
    const fencing = landData.security_fencing || 'Partial Fencing';
    const drainage = landData.water_drainage || 'Adequate Drainage';

    let score = 82;
    if (roadWidth.includes('Single')) score -= 15;
    if (surface.includes('Gravel')) score -= 15;
    if (slope.includes('Moderate')) score -= 12;
    if (slope.includes('Steep')) score -= 22;

    const sanitationScore = surface.includes('Concrete') ? 90 : surface.includes('Asphalt') ? 82 : 60;
    const lightingScore = lighting.includes('Bright') ? 92 : lighting.includes('Moderate') ? 74 : 48;
    const rainScore = drainage.includes('Adequate') ? 84 : 52;
    const otherScore = score;

    const mockResult = {
      message: 'Assessment completed locally (Offline Mode)',
      assessment: {
        id: Date.now(),
        land_title: landData.land_title || 'Parking Space Assessment',
        locality: landData.locality || 'Aizawl',
        address: landData.address || 'Uploaded Site',
        owner_name: landData.owner_name || 'Land Owner',
        contact_phone: landData.contact_phone || '',
        approx_area_sqft: area,
        image_url: landData.image_url,
        overall_score: score,
        viability_verdict: score >= 70 ? 'Feasible & Commercial Ready' : 'Feasible with Improvements',
        score_breakdown: {
          base_score: 100,
          vision_composite: null,
          after_vision_score: 100,
          adjustments: [
            { label: 'Road Access', impact: roadWidth.includes('Single') ? -15 : 0, detail: roadWidth },
            { label: 'Inclination', impact: slope.includes('Moderate') ? -12 : slope.includes('Steep') ? -22 : 0, detail: slope },
            { label: 'Surface', impact: surface.includes('Gravel') ? -15 : 0, detail: surface }
          ],
          site_factor_score: score,
          four_section_scores: {
            sanitation: sanitationScore,
            lighting: lightingScore,
            security_from_rain: rainScore,
            other: otherScore
          },
          four_section_avg: Number(((sanitationScore + lightingScore + rainScore + otherScore) / 4).toFixed(1)),
          site_weight_pct: 55,
          section_weight_pct: 45,
          raw_blended_score: score,
          final_score: score,
          admin_threshold: 70
        },
        estimated_capacity_cars: cars,
        estimated_capacity_bikes: bikes,
        estimated_monthly_revenue: monthlyRev,
        surface_condition: surface,
        road_access_width: roadWidth,
        hill_slope_angle: slope,
        lighting_night_safety: lighting,
        security_fencing: fencing,
        water_drainage: drainage,
        four_sections: {
          sanitation: {
            key: 'sanitation',
            title: 'Sanitation',
            score: sanitationScore,
            confidence: 84.0,
            status: sanitationScore >= 78 ? 'Clean & Hygienic' : 'Moderate Cleanliness',
            summary: `Evaluated surface cleanliness for ${surface}.`,
            metrics: [
              { label: 'Surface Type', value: surface },
              { label: 'Cleanliness Rating', value: `${sanitationScore}%` }
            ],
            recommendations: ['Schedule daily sweeping and place covered waste bins near exit.']
          },
          lighting: {
            key: 'lighting',
            title: 'Lighting',
            score: lightingScore,
            confidence: 86.0,
            status: lightingScore >= 78 ? 'Optimal Illumination' : 'Moderate Visibility',
            summary: `Evaluated night illumination: ${lighting}.`,
            metrics: [
              { label: 'Lighting Setup', value: lighting },
              { label: 'Visibility Score', value: `${lightingScore}%` }
            ],
            recommendations: ['Mount 50W solar LED motion-sensor floodlights for 24/7 visibility.']
          },
          security_from_rain: {
            key: 'security_from_rain',
            title: 'Security from Rain',
            score: rainScore,
            confidence: 82.0,
            status: rainScore >= 78 ? 'Monsoon Protected' : 'Partial Rain Protection',
            summary: `Evaluated storm runoff & rain shielding (${drainage}).`,
            metrics: [
              { label: 'Drainage Status', value: drainage },
              { label: 'Monsoon Safety', value: `${rainScore}%` }
            ],
            recommendations: ['Install overhead shed canopy and keep perimeter storm drains clear.']
          },
          other: {
            key: 'other',
            title: 'Other',
            score: otherScore,
            confidence: 85.0,
            status: otherScore >= 78 ? 'Commercial Ready' : 'Standard / Minor Upgrades',
            summary: `Road: ${roadWidth} | Slope: ${slope} | Fencing: ${fencing}.`,
            metrics: [
              { label: 'Road Access', value: roadWidth },
              { label: 'Security Fencing', value: fencing }
            ],
            recommendations: ['Add reflective parking bay lines, wheel stoppers, and entry CCTV.']
          }
        },
        factors_analysis: [
          { name: 'Road Access & Entry Width', score: 85, status: 'Good', category: 'Accessibility', notes: 'Adequate access for vehicles in Aizawl hill conditions.' },
          { name: 'Slope & Terrain Incline', score: 80, status: 'Feasible', category: 'Topography', notes: 'Manageable gradient with proper wheel stoppers.' },
          { name: 'Surface Pavement Durability', score: 88, status: 'Durable', category: 'Infrastructure', notes: 'Firm base suitable for multi-axle parking.' },
          { name: 'Drainage & Hill Runoff', score: 80, status: 'Adequate', category: 'Environmental', notes: 'Perimeter channels prevent monsoon pooling.' },
          { name: 'Night Illumination & CCTV', score: 75, status: 'Acceptable', category: 'Security', notes: 'Recommends mounting motion-sensor LED lighting.' }
        ],
        recommendations: [
          'Install high-visibility reflective bay lines & entrance convex mirrors.',
          'Add rubberized parking wheel curbs to prevent roll-back on hill grades.',
          'Deploy CCTV cameras with night vision and automatic number plate recognition (ANPR).'
        ],
        created_at: new Date().toISOString()
      }
    };
    return mockResult;
  }
}

export async function fetchLandAssessmentsApi() {
  try {
    const response = await fetch(`${API_BASE_URL}/parking/land-assessments`);
    if (!response.ok) {
      throw new Error('Failed to fetch land assessments');
    }
    const data = await response.json();
    return data.assessments || [];
  } catch (err) {
    return [];
  }
}

export async function evaluateParkingAIApi(imageDataBase64, approxAreaSqft = 1500) {
  try {
    const response = await fetch(`${API_BASE_URL}/parking/evaluate-ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_data: imageDataBase64,
        approx_area_sqft: approxAreaSqft
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to run AI model evaluation');
    }
    return data;
  } catch (err) {
    console.warn('AI evaluation endpoint error or offline:', err);
    throw err;
  }
}

export async function submitLandVerificationApi(assessmentId, locationPayload) {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('Please register or log in before sending details to Admin.');
  }
  const response = await fetch(`${API_BASE_URL}/parking/land-assessments/${assessmentId}/submit-verification`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(locationPayload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Failed to submit plot for admin verification');
  }
  return data;
}

function getAdminAuthHeaders() {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('Admin login required.');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchAdminVerificationsApi(statusFilter = 'ALL') {
  const headers = getAdminAuthHeaders();
  const response = await fetch(
    `${API_BASE_URL}/parking/admin/verifications?status_filter=${encodeURIComponent(statusFilter)}`,
    { headers }
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Failed to load admin verification queue');
  }
  return data;
}

export async function decideAdminVerificationApi(assessmentId, decisionPayload) {
  const headers = getAdminAuthHeaders();
  const response = await fetch(
    `${API_BASE_URL}/parking/admin/verifications/${assessmentId}/decision`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify(decisionPayload),
    }
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Failed to record verification decision');
  }
  return data;
}


