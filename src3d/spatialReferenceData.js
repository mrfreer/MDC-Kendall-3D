// Verified Real-World Geographic Spatial Reference Data — MDC Kendall Campus
// Source: OpenStreetMap (ODbL) building footprints & features for 11011 SW 104th St, Miami, FL 33176
// Projection: WGS84 Local Tangent Plane (ENU meters) anchored at Fred Shaw Plaza Center.
// Convention: +X = East, +Z = South (-Z = True North), 1 unit = 1.000 real meter.

export const SPATIAL_ORIGIN = {
  name: 'Fred Shaw Plaza Center (MDC Kendall Campus)',
  address: '11011 SW 104th Street, Miami, FL 33176',
  lat: 25.675258,
  lon: -80.373185,
  metersPerDegLat: 110783.04,
  metersPerDegLon: 100391.372,
  campusGridBearingDeg: -2.64,
  currentGamePlazaWorld: { x: 124.32, z: 75.33 },
};

export function latLonToPlazaMeters(lat, lon) {
  return {
    x: (lon - SPATIAL_ORIGIN.lon) * SPATIAL_ORIGIN.metersPerDegLon,
    z: -(lat - SPATIAL_ORIGIN.lat) * SPATIAL_ORIGIN.metersPerDegLat,
  };
}

export function plazaMetersToCurrentWorld(x, z) {
  return {
    x: x + SPATIAL_ORIGIN.currentGamePlazaWorld.x,
    z: z + SPATIAL_ORIGIN.currentGamePlazaWorld.z,
  };
}

export const REAL_WORLD_BUILDINGS = [
  {
    "code": "1",
    "osmWayId": 106963995,
    "name": "Peter Masiko Jr. Administration (1)",
    "levels": 2,
    "widthM": 46.7,
    "depthM": 48.4,
    "centerX": 69.8,
    "centerZ": 162.4,
    "lat": 25.673792,
    "lon": -80.372489,
    "bearingDeg": -2.62,
    "polygon": [
      [
        45.9,
        140
      ],
      [
        90.5,
        138
      ],
      [
        91,
        150.6
      ],
      [
        91.9,
        168.6
      ],
      [
        92.6,
        184.3
      ],
      [
        48,
        186.4
      ],
      [
        47.5,
        174.3
      ],
      [
        46.8,
        159.9
      ]
    ]
  },
  {
    "code": "2",
    "osmWayId": 106965121,
    "name": "Niles Trammel L.R.C. Building (2)",
    "levels": 2,
    "widthM": 127.6,
    "depthM": 89,
    "centerX": 22,
    "centerZ": 82.2,
    "lat": 25.674516,
    "lon": -80.372966,
    "bearingDeg": -2.53,
    "polygon": [
      [
        -38.9,
        52.8
      ],
      [
        -10.5,
        51.6
      ],
      [
        -10.7,
        48.2
      ],
      [
        -11.8,
        48.3
      ],
      [
        -12.1,
        41.2
      ],
      [
        -7.5,
        41
      ],
      [
        -7.2,
        48.1
      ],
      [
        -8.2,
        48.4
      ],
      [
        -8.1,
        51.5
      ],
      [
        8.9,
        50.7
      ],
      [
        23.3,
        50.1
      ],
      [
        25.6,
        50
      ],
      [
        25.5,
        46.6
      ],
      [
        24.8,
        46.7
      ],
      [
        24.5,
        39.5
      ],
      [
        29,
        39.4
      ],
      [
        29.3,
        46.5
      ],
      [
        28.6,
        46.5
      ],
      [
        28.7,
        49.8
      ],
      [
        52.7,
        48.7
      ],
      [
        76.4,
        47.7
      ],
      [
        85.8,
        47.3
      ],
      [
        86.5,
        62.1
      ],
      [
        88,
        96
      ],
      [
        88.7,
        113.4
      ],
      [
        31.2,
        115.9
      ],
      [
        31.4,
        119.7
      ],
      [
        32.5,
        119.7
      ],
      [
        32.7,
        126.3
      ],
      [
        28.5,
        126.5
      ],
      [
        28.3,
        119.8
      ],
      [
        29.4,
        119.8
      ],
      [
        29.2,
        116
      ],
      [
        15.6,
        116.6
      ],
      [
        -5.1,
        117.5
      ],
      [
        -4.9,
        121.2
      ],
      [
        -4,
        121.2
      ],
      [
        -3.7,
        128.1
      ],
      [
        -8.1,
        128.3
      ],
      [
        -8.3,
        121.3
      ],
      [
        -7.4,
        121.3
      ],
      [
        -7.5,
        117.8
      ],
      [
        -24.6,
        118.6
      ],
      [
        -36,
        119
      ],
      [
        -36.8,
        100.3
      ],
      [
        -37.8,
        77.1
      ],
      [
        -38.4,
        64
      ]
    ]
  },
  {
    "code": "3",
    "osmWayId": 1319408812,
    "name": "Leonard Usina Hall of Science (3)",
    "levels": 3,
    "widthM": 96.8,
    "depthM": 92.9,
    "centerX": -82.3,
    "centerZ": 169.9,
    "lat": 25.673725,
    "lon": -80.374005,
    "bearingDeg": -2.49,
    "polygon": [
      [
        -130.7,
        172.4
      ],
      [
        -127.2,
        172.3
      ],
      [
        -127.1,
        174.3
      ],
      [
        -130.3,
        174.4
      ],
      [
        -129.8,
        183.9
      ],
      [
        -115.4,
        183.3
      ],
      [
        -114.6,
        201.2
      ],
      [
        -99.2,
        200.6
      ],
      [
        -96.3,
        200.4
      ],
      [
        -95.6,
        215.4
      ],
      [
        -85.6,
        215
      ],
      [
        -85.8,
        211.9
      ],
      [
        -84.4,
        211.8
      ],
      [
        -84.3,
        215
      ],
      [
        -80.4,
        214.8
      ],
      [
        -80.5,
        211.6
      ],
      [
        -79.3,
        211.6
      ],
      [
        -79.2,
        214.8
      ],
      [
        -69.2,
        214.4
      ],
      [
        -69.8,
        199.4
      ],
      [
        -51.9,
        198.7
      ],
      [
        -52.6,
        183.7
      ],
      [
        -52.7,
        180.5
      ],
      [
        -37.8,
        179.9
      ],
      [
        -38.2,
        169.9
      ],
      [
        -41.4,
        170.1
      ],
      [
        -41.5,
        168.4
      ],
      [
        -38.6,
        168.3
      ],
      [
        -38.7,
        164.8
      ],
      [
        -41.8,
        165
      ],
      [
        -41.9,
        163.3
      ],
      [
        -38.8,
        163.2
      ],
      [
        -39.2,
        154
      ],
      [
        -53.9,
        154.6
      ],
      [
        -54.7,
        136.2
      ],
      [
        -67.7,
        136.8
      ],
      [
        -73.3,
        137
      ],
      [
        -74,
        122.6
      ],
      [
        -83,
        123
      ],
      [
        -82.9,
        125.9
      ],
      [
        -84.7,
        126
      ],
      [
        -84.8,
        123.2
      ],
      [
        -88.5,
        123.4
      ],
      [
        -88.3,
        126
      ],
      [
        -90.2,
        126.1
      ],
      [
        -90.3,
        123.5
      ],
      [
        -99.4,
        123.9
      ],
      [
        -98.8,
        138
      ],
      [
        -117.5,
        138.8
      ],
      [
        -116.8,
        154.2
      ],
      [
        -116.7,
        157.1
      ],
      [
        -131.3,
        157.8
      ],
      [
        -130.9,
        167.8
      ],
      [
        -127.4,
        167.6
      ],
      [
        -127.4,
        169.1
      ],
      [
        -134.6,
        169.3
      ],
      [
        -134.5,
        172.9
      ]
    ]
  },
  {
    "code": "4",
    "osmWayId": 106965976,
    "name": "Daniel K. Gill Building (4)",
    "levels": 3,
    "widthM": 35.1,
    "depthM": 64.8,
    "centerX": -182.1,
    "centerZ": 23.6,
    "lat": 25.675045,
    "lon": -80.374998,
    "bearingDeg": -2.66,
    "polygon": [
      [
        -183.8,
        -4.8
      ],
      [
        -166.5,
        -5.5
      ],
      [
        -164.3,
        -5.7
      ],
      [
        -163,
        22
      ],
      [
        -162.7,
        28.1
      ],
      [
        -155,
        27.7
      ],
      [
        -154.8,
        31.6
      ],
      [
        -162.6,
        31.9
      ],
      [
        -161.3,
        58.2
      ],
      [
        -178.3,
        59
      ],
      [
        -180.8,
        59.1
      ],
      [
        -182.1,
        33.1
      ],
      [
        -189.7,
        33.4
      ],
      [
        -189.9,
        29.1
      ],
      [
        -182.3,
        28.7
      ],
      [
        -183.2,
        8.8
      ]
    ]
  },
  {
    "code": "5",
    "osmWayId": 106965965,
    "name": "Public Safety / Community Ed (5)",
    "levels": 2,
    "widthM": 47.8,
    "depthM": 51.2,
    "centerX": -184.1,
    "centerZ": 92.1,
    "lat": 25.674426,
    "lon": -80.375019,
    "bearingDeg": -2.53,
    "polygon": [
      [
        -206.3,
        69.2
      ],
      [
        -160.6,
        67.2
      ],
      [
        -158.5,
        116.3
      ],
      [
        -204.2,
        118.3
      ]
    ]
  },
  {
    "code": "6",
    "osmWayId": 106965116,
    "name": "Alfred L. McCarthy Hall (6)",
    "levels": 3,
    "widthM": 82,
    "depthM": 67.7,
    "centerX": -89,
    "centerZ": 10.7,
    "lat": 25.675161,
    "lon": -80.374072,
    "bearingDeg": -2.76,
    "polygon": [
      [
        -129.5,
        43.6
      ],
      [
        -130.5,
        22.5
      ],
      [
        -131.7,
        -0.6
      ],
      [
        -132.6,
        -20.2
      ],
      [
        -53.7,
        -24
      ],
      [
        -52.1,
        7.7
      ],
      [
        -50.6,
        39.8
      ],
      [
        -73.5,
        40.9
      ],
      [
        -107,
        42.5
      ]
    ]
  },
  {
    "code": "G",
    "osmWayId": 106965113,
    "name": "Theodore R. Gibson Health Center (G / 7)",
    "levels": 3,
    "widthM": 90.7,
    "depthM": 72.2,
    "centerX": -39,
    "centerZ": -119.7,
    "lat": 25.676339,
    "lon": -80.373574,
    "bearingDeg": -2.68,
    "polygon": [
      [
        -84.5,
        -151.8
      ],
      [
        3.1,
        -155.8
      ],
      [
        5.4,
        -107.1
      ],
      [
        6.3,
        -87.7
      ],
      [
        -6,
        -87.1
      ],
      [
        -71.3,
        -84.1
      ],
      [
        -81.2,
        -83.6
      ],
      [
        -81.8,
        -96.5
      ],
      [
        -83.6,
        -133.1
      ]
    ]
  },
  {
    "code": "8",
    "osmWayId": 106965974,
    "name": "Maria C. Hernandez Building (8)",
    "levels": 2,
    "widthM": 95.3,
    "depthM": 58.3,
    "centerX": -135.2,
    "centerZ": -60,
    "lat": 25.6758,
    "lon": -80.374532,
    "bearingDeg": -2.84,
    "polygon": [
      [
        -183.2,
        -84.7
      ],
      [
        -147.5,
        -86.4
      ],
      [
        -90.6,
        -89.3
      ],
      [
        -89.2,
        -61.3
      ],
      [
        -88.4,
        -45.4
      ],
      [
        -87.9,
        -35.6
      ],
      [
        -180.5,
        -31
      ]
    ]
  },
  {
    "code": "9",
    "osmWayId": 106965112,
    "name": "Jack Kassewitz Building (9)",
    "levels": 2,
    "widthM": 44.8,
    "depthM": 120,
    "centerX": 75.6,
    "centerZ": -27.5,
    "lat": 25.675506,
    "lon": -80.372432,
    "bearingDeg": -2.66,
    "polygon": [
      [
        50.6,
        -79
      ],
      [
        68.8,
        -79.8
      ],
      [
        68.3,
        -88.5
      ],
      [
        72.1,
        -88.6
      ],
      [
        72.5,
        -80.1
      ],
      [
        90.6,
        -80.9
      ],
      [
        92.7,
        -35.5
      ],
      [
        93.3,
        -22.8
      ],
      [
        95.3,
        21.3
      ],
      [
        90.3,
        21.6
      ],
      [
        90.8,
        30.4
      ],
      [
        86.6,
        30.6
      ],
      [
        86.2,
        21.7
      ],
      [
        64.5,
        22.7
      ],
      [
        64.9,
        31.2
      ],
      [
        61.1,
        31.4
      ],
      [
        60.8,
        22.9
      ],
      [
        55.3,
        23.2
      ],
      [
        53.3,
        -20.6
      ],
      [
        52.7,
        -33.7
      ]
    ]
  },
  {
    "code": "100",
    "osmWayId": 1332507577,
    "name": "Student Life / Starbucks (100 / D)",
    "levels": 2,
    "widthM": 39.2,
    "depthM": 56.5,
    "centerX": -88.4,
    "centerZ": 88.4,
    "lat": 25.67446,
    "lon": -80.374066,
    "bearingDeg": -2.61,
    "polygon": [
      [
        -107.8,
        61.9
      ],
      [
        -71.1,
        60.2
      ],
      [
        -68.8,
        111.1
      ],
      [
        -68.6,
        115
      ],
      [
        -101.2,
        116.5
      ],
      [
        -105.3,
        116.7
      ],
      [
        -107.2,
        75.9
      ],
      [
        -107.8,
        63.8
      ]
    ]
  },
  {
    "code": "K",
    "osmWayId": 106965978,
    "name": "Fascell Conference Center (K)",
    "levels": 2,
    "widthM": 21.2,
    "depthM": 54.1,
    "centerX": -225.1,
    "centerZ": 24.1,
    "lat": 25.675041,
    "lon": -80.375428,
    "bearingDeg": -2.45,
    "polygon": [
      [
        -214.2,
        9.1
      ],
      [
        -207.4,
        8.5
      ],
      [
        -207.7,
        2.4
      ],
      [
        -203.5,
        2.2
      ],
      [
        -203.2,
        8.7
      ],
      [
        -196.1,
        8.4
      ],
      [
        -195.2,
        22.6
      ],
      [
        -195.3,
        27.6
      ],
      [
        -197.1,
        27.7
      ],
      [
        -197.1,
        28.6
      ],
      [
        -193.3,
        28.4
      ],
      [
        -193,
        36.5
      ],
      [
        -194.9,
        36.5
      ],
      [
        -194.1,
        55.5
      ],
      [
        -207,
        56
      ],
      [
        -212.1,
        56.3
      ],
      [
        -213.3,
        28.5
      ]
    ]
  },
  {
    "code": "L",
    "osmWayId": 106963994,
    "name": "Parking Facility (L)",
    "levels": 4,
    "widthM": 107.2,
    "depthM": 74.6,
    "centerX": -281.8,
    "centerZ": -48.6,
    "lat": 25.675697,
    "lon": -80.375992,
    "bearingDeg": -2.65,
    "polygon": [
      [
        -331.1,
        -77.9
      ],
      [
        -318.2,
        -78.5
      ],
      [
        -254.8,
        -81.4
      ],
      [
        -236.7,
        -82.3
      ],
      [
        -234.2,
        -30.1
      ],
      [
        -228.6,
        -30.4
      ],
      [
        -227.9,
        -16
      ],
      [
        -253.3,
        -14.8
      ],
      [
        -253.9,
        -29
      ],
      [
        -256.7,
        -28.9
      ],
      [
        -256.3,
        -21.3
      ],
      [
        -328.1,
        -17.9
      ],
      [
        -327.9,
        -12.2
      ],
      [
        -331.6,
        -12.1
      ],
      [
        -333.4,
        -49.3
      ],
      [
        -334.8,
        -78.8
      ],
      [
        -335.1,
        -86.5
      ],
      [
        -331.5,
        -86.7
      ]
    ]
  },
  {
    "code": "M",
    "osmWayId": 106965989,
    "name": "Martin & Pat Fine Center for the Arts (M)",
    "levels": 3,
    "widthM": 52.5,
    "depthM": 165.4,
    "centerX": -312.8,
    "centerZ": 81.5,
    "lat": 25.674522,
    "lon": -80.3763,
    "bearingDeg": -2.78,
    "polygon": [
      [
        -320.6,
        6.3
      ],
      [
        -307.6,
        5.7
      ],
      [
        -305.5,
        7.2
      ],
      [
        -304.6,
        10.6
      ],
      [
        -306.6,
        25.2
      ],
      [
        -311,
        25.3
      ],
      [
        -310.4,
        39.5
      ],
      [
        -299,
        39
      ],
      [
        -298.9,
        42.5
      ],
      [
        -306.2,
        42.8
      ],
      [
        -306.3,
        41
      ],
      [
        -310.3,
        41.2
      ],
      [
        -309.6,
        55.2
      ],
      [
        -309.5,
        56.7
      ],
      [
        -279.3,
        55.2
      ],
      [
        -277.3,
        96.6
      ],
      [
        -288.1,
        104.7
      ],
      [
        -296.7,
        108.8
      ],
      [
        -300.9,
        110.1
      ],
      [
        -299.8,
        108.9
      ],
      [
        -308.1,
        99.6
      ],
      [
        -306.5,
        123.7
      ],
      [
        -305.9,
        135.6
      ],
      [
        -303.1,
        140.9
      ],
      [
        -302.9,
        142.8
      ],
      [
        -305.5,
        142.9
      ],
      [
        -304.6,
        162.2
      ],
      [
        -319.9,
        162.8
      ],
      [
        -319.4,
        170.9
      ],
      [
        -321.3,
        170.9
      ],
      [
        -321.8,
        162.8
      ],
      [
        -322.9,
        162.9
      ],
      [
        -323.5,
        150.7
      ],
      [
        -326.2,
        142.3
      ],
      [
        -324.2,
        136.7
      ],
      [
        -324.4,
        124.5
      ],
      [
        -325.4,
        104.6
      ],
      [
        -327,
        70.7
      ],
      [
        -327.7,
        55.4
      ],
      [
        -329.8,
        14
      ],
      [
        -320.2,
        13.5
      ]
    ]
  },
  {
    "code": "N",
    "osmWayId": 106965964,
    "name": "Arts Studio Building (N)",
    "levels": 2,
    "widthM": 40,
    "depthM": 60.3,
    "centerX": -240.3,
    "centerZ": 93,
    "lat": 25.674418,
    "lon": -80.375579,
    "bearingDeg": -2.54,
    "polygon": [
      [
        -253.3,
        62.3
      ],
      [
        -236.3,
        61.6
      ],
      [
        -236,
        68.6
      ],
      [
        -234,
        68.5
      ],
      [
        -234.1,
        66.8
      ],
      [
        -226.6,
        66.5
      ],
      [
        -226.6,
        68.2
      ],
      [
        -224.6,
        68.1
      ],
      [
        -224.5,
        72.4
      ],
      [
        -226.4,
        72.5
      ],
      [
        -226.3,
        74.2
      ],
      [
        -233.7,
        74.4
      ],
      [
        -233.8,
        72.9
      ],
      [
        -235.8,
        73
      ],
      [
        -235.5,
        79.9
      ],
      [
        -237.7,
        79.9
      ],
      [
        -237.6,
        82.6
      ],
      [
        -235.4,
        82.5
      ],
      [
        -235.2,
        89
      ],
      [
        -232.9,
        88.9
      ],
      [
        -232.9,
        87.3
      ],
      [
        -225.8,
        87
      ],
      [
        -225.8,
        88.6
      ],
      [
        -223.5,
        88.6
      ],
      [
        -223.5,
        92.8
      ],
      [
        -225.3,
        92.9
      ],
      [
        -225.3,
        94.3
      ],
      [
        -232.7,
        94.6
      ],
      [
        -232.8,
        93.3
      ],
      [
        -234.7,
        93.4
      ],
      [
        -234.4,
        99.8
      ],
      [
        -236.7,
        99.9
      ],
      [
        -236.6,
        102.4
      ],
      [
        -234.3,
        102.3
      ],
      [
        -234,
        109.1
      ],
      [
        -232.3,
        109
      ],
      [
        -232.3,
        107.6
      ],
      [
        -224.6,
        107.3
      ],
      [
        -224.5,
        109
      ],
      [
        -222.5,
        109
      ],
      [
        -222.3,
        113.2
      ],
      [
        -224.3,
        113.3
      ],
      [
        -224.3,
        115.2
      ],
      [
        -232.1,
        115.5
      ],
      [
        -232.1,
        114.2
      ],
      [
        -233.7,
        114.3
      ],
      [
        -233.6,
        121.2
      ],
      [
        -250.9,
        121.9
      ],
      [
        -251,
        117.8
      ],
      [
        -259.5,
        118.1
      ],
      [
        -259.5,
        108.8
      ],
      [
        -251.4,
        108.4
      ],
      [
        -251.9,
        97.4
      ],
      [
        -259.9,
        97.6
      ],
      [
        -261.2,
        94.6
      ],
      [
        -260.4,
        88.4
      ],
      [
        -252.3,
        88
      ],
      [
        -252.8,
        77
      ],
      [
        -260.8,
        77.3
      ],
      [
        -262.4,
        73.8
      ],
      [
        -261.4,
        67.7
      ],
      [
        -253.1,
        67.5
      ]
    ]
  },
  {
    "code": "R",
    "osmWayId": 329786885,
    "name": "Academic Support Center / Global Business (R)",
    "levels": 5,
    "widthM": 98.2,
    "depthM": 41.7,
    "centerX": 160.8,
    "centerZ": -76.6,
    "lat": 25.675949,
    "lon": -80.371584,
    "bearingDeg": -2.73,
    "polygon": [
      [
        112.1,
        -94.9
      ],
      [
        191,
        -98.6
      ],
      [
        191.9,
        -79.7
      ],
      [
        198.5,
        -80
      ],
      [
        198.1,
        -88
      ],
      [
        209,
        -88.5
      ],
      [
        210.3,
        -61.5
      ],
      [
        196.5,
        -60.9
      ],
      [
        123.3,
        -57.3
      ],
      [
        114.1,
        -56.9
      ],
      [
        113.2,
        -75.8
      ],
      [
        117.5,
        -76
      ],
      [
        117.3,
        -81.8
      ],
      [
        112.7,
        -81.6
      ]
    ]
  }
];

export const REAL_WORLD_FEATURES = {
  "olympicPool": {
    "osmWayId": 380583922,
    "widthM": 51.3,
    "depthM": 25.7,
    "centerX": -37,
    "centerZ": -70.5,
    "polygon": [
      [
        -62.6,
        -80.9
      ],
      [
        -61.5,
        -57.6
      ],
      [
        -11.3,
        -60
      ],
      [
        -12.4,
        -83.3
      ],
      [
        -62.6,
        -80.9
      ]
    ]
  },
  "divingWell": {
    "osmWayId": 840583740,
    "widthM": 17.8,
    "depthM": 18.6,
    "centerX": -35.5,
    "centerZ": -48.6,
    "polygon": [
      [
        -43.7,
        -39.3
      ],
      [
        -26.6,
        -39.6
      ],
      [
        -27,
        -52.1
      ],
      [
        -28.4,
        -52.2
      ],
      [
        -31.7,
        -57.9
      ],
      [
        -40.8,
        -57.5
      ],
      [
        -44.4,
        -50.8
      ],
      [
        -43.7,
        -39.3
      ]
    ]
  },
  "bldg9EastFountain": {
    "osmNodeId": 9409089123,
    "centerX": 123.7,
    "centerZ": -23.6,
    "lat": 25.675471,
    "lon": -80.371953
  },
  "fredShawPlaza": {
    "widthM": 101.1,
    "depthM": 78.7,
    "centerX": 0,
    "centerZ": 0
  }
};

export const REAL_WORLD_ROUTE_BENCHMARKS = [
  { id: 'plaza_to_b9', label: 'Fred Shaw Plaza → Building 9 entrance', realStraightM: 57.6, realWalkM: null, gameStraightM: 34.9 },
  { id: 'plaza_to_b2', label: 'Fred Shaw Plaza → Building 2 entrance', realStraightM: 45.0, realWalkM: null, gameStraightM: 31.8 },
  { id: 'plaza_to_b8', label: 'Fred Shaw Plaza → Building 8 Food Court', realStraightM: 138.7, realWalkM: 182.2, gameStraightM: 90.7 },
  { id: 'b2_to_b9', label: 'Building 2 → Building 9 (entrances)', realStraightM: 72.7, realWalkM: null, gameStraightM: 47.6 },
  { id: 'b2_to_b6', label: 'Building 2 → Building 6 (entrances)', realStraightM: 78.0, realWalkM: null, gameStraightM: 53.9 },
  { id: 'b2_to_bR', label: 'Building 2 → Building R', realStraightM: 146.8, realWalkM: null, gameStraightM: 113.8 },
  { id: 'b8_to_b9', label: 'Building 8 → Building 9', realStraightM: 142.3, realWalkM: null, gameStraightM: 94.5 },
  { id: 'b9_to_fountain', label: 'Building 9 east face → Fountain', realStraightM: 28.7, realWalkM: 35.6, gameStraightM: 10.3 },
  { id: 'b6_to_b8', label: 'Building 6 → Building 8 Food Court', realStraightM: 46.7, realWalkM: 64.7, gameStraightM: 32.0 },
  { id: 'bG_to_pool', label: 'Building G south face → Swimming Pool center', realStraightM: 13.3, realWalkM: null, gameStraightM: 15.3 },
  { id: 'bM_to_bN', label: 'Building M east face → Building N west face', realStraightM: 18.9, realWalkM: null, gameStraightM: 14.1 },
  { id: 'south_to_plaza', label: 'South Entrance (SW 104th) → Fred Shaw Plaza', realStraightM: 344.5, realWalkM: 458.7, gameStraightM: 180.1 },
];
