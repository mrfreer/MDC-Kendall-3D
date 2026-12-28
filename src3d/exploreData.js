// Vice Kendall | Between Classes — Milestone 1 Authored Data & Validated Anchors
// All positions are authored in 2D campus map units (2400 x 1920, WORLD_SCALE = 0.25)
// matching src3d/campusData.js so coordinates convert only at 3D boundaries.

export const MILESTONE1_ANCHORS = {
  'plaza.spawn': {
    pos: [1496, 1190],
    yaw: 2.75, // Faces across Fred Shaw Plaza toward bench, ibis vignette, pavilion & Building 9
    walkable: true,
  },
  'plaza.bench': {
    pos: [1474, 1152],
    facingYaw: 1.38, // Looks ENE across Fred Shaw Plaza toward sandwich scene & Building 9
    seatPos: [1474, 1152],
    exitPos: [1484, 1155], // Clear pavers directly in front of bench
    walkable: false,
    checkExitWalkable: true,
  },
  'plaza.fountain': {
    // Authentic circular courtyard fountain on the EAST side of Building 9 (between Bldg 9 & Bldg R drop-off)
    pos: [1764, 1042],
    walkable: false,
  },
  'plaza.sandwichStudent': {
    pos: [1506, 1148],
    facingYaw: -1.78,
    walkable: true,
  },
  'plaza.sandwichIbis': {
    pos: [1497, 1151],
    facingYaw: 1.38,
    walkable: true,
  },
  'plaza.altIbisSpot': {
    pos: [1518, 1164],
    facingYaw: 0.4,
    walkable: true,
  },
  'plaza.altClassmateA': {
    pos: [1506, 1146],
    facingYaw: 0.9,
    walkable: true,
  },
  'plaza.altClassmateB': {
    pos: [1515, 1152],
    facingYaw: -2.2,
    walkable: true,
  },
  'plaza.coveredWalk': {
    // Under Building 9's southwest projecting concrete waffle-slab overhang,
    // directly along the walk from Fred Shaw Plaza to Building 9's entrance.
    pos: [1608, 1178],
    facingYaw: -2.05,
    shadeSpot: [1608, 1166], // Under concrete slab overhang
    sunSpot: [1578, 1174],   // Open sunny plaza pavers 7.5m west
    walkable: true,
  },
  'bldg9.approach': {
    // Open concrete breezeway apron directly outside Building 9's west entrance
    pos: [1608, 1068],
    facingYaw: 1.57,
    walkable: true,
  },
  'bldg9.freer': {
    pos: [1606, 1088],
    patrol: [[1605, 1044], [1605, 1112]],
    walkable: true,
  },
  'bldg8.approach': {
    pos: [1151, 1054],
    facingYaw: Math.PI,
    walkable: true,
  },
  'bldg6.approach': {
    pos: [1273, 1228],
    facingYaw: Math.PI,
    walkable: true,
  },
  'bldg2.approach': {
    pos: [1556, 1234],
    facingYaw: 0,
    walkable: true,
  },
  'bldgM.approach': {
    pos: [840, 1271],
    facingYaw: -Math.PI / 2,
    walkable: true,
  },
  'bldgK.approach': {
    pos: [1042, 1158],
    facingYaw: -Math.PI / 2,
    walkable: true,
  },
  'bldgR.approach': {
    pos: [1883, 1014],
    facingYaw: Math.PI,
    walkable: true,
  },
  'bldgG.approach': {
    pos: [1422, 936],
    facingYaw: Math.PI,
    walkable: true,
  },
};

export const SCHEDULE_DESTINATIONS = {
  'bldg9.class': {
    id: 'bldg9.class',
    anchor: 'bldg6.approach',
    buildingCode: '6',
    shortLabel: 'Building 6 · Prof. Freer',
    cardTitle: 'Next class · Building 6 · Programming with Prof. Freer',
    landmarkCue: 'West side of Fred Shaw Plaza · Building 6 McCarthy Hall',
    courseTitle: 'Programming with Prof. Freer',
    classTitle: "How does the game know you're here?",
    roomsSummary: 'JavaScript Lab · Live CodeLab computers · Room 6120 & ENTEC',
    badgeColor: '#38bdf8',
  },
  'bldg8.ai': {
    id: 'bldg8.ai',
    anchor: 'bldg8.approach',
    buildingCode: '8',
    shortLabel: 'Building 8 · Food Court, Bookstore & AI',
    cardTitle: 'Building 8 · Food Court, Bookstore & AI Center',
    landmarkCue: 'North of Building 6 · Terracotta Bookstore portico',
    courseTitle: 'Food Court · Bookstore · AI Center',
    roomsSummary: 'Chick-fil-A & La Cantina · MDC Bookstore · Brand-new AI Innovation Center',
    badgeColor: '#34d399',
  },
  'bldg6.mccarthy': {
    id: 'bldg6.mccarthy',
    anchor: 'bldg9.approach',
    buildingCode: '9',
    shortLabel: 'Building 9 · Engineering',
    cardTitle: 'Building 9 · Engineering & Technology',
    landmarkCue: 'East side of Fred Shaw Plaza · Breezeway entrance',
    courseTitle: 'Engineering & Dean of Students',
    roomsSummary: 'Engineering classrooms · Dean of Students · East Courtyard Fountain',
    badgeColor: '#60a5fa',
  },
  'bldg2.library': {
    id: 'bldg2.library',
    anchor: 'bldg2.approach',
    buildingCode: '2',
    shortLabel: 'Building 2 · Learning Commons',
    cardTitle: 'Building 2 · Learning Commons Library',
    landmarkCue: 'South edge of Fred Shaw Plaza · Main glass doors',
    courseTitle: 'Learning Commons & Library',
    roomsSummary: 'Quiet study stacks · Reading tables · Student groups',
    badgeColor: '#facc15',
  },
  'bldgM.arts': {
    id: 'bldgM.arts',
    anchor: 'bldgM.approach',
    buildingCode: 'M',
    shortLabel: 'Building M · Arts & Philosophy',
    cardTitle: 'Building M · Arts, Gallery & Photography',
    landmarkCue: 'West quad across from Building N · Sawtooth piloti walkway',
    courseTitle: 'Arts & Philosophy · Photography',
    roomsSummary: 'Visual Arts classroom · Photo Walk framing spot · Art Gallery',
    badgeColor: '#f472b6',
  },
  'bldgK.fascell': {
    id: 'bldgK.fascell',
    anchor: 'bldgK.approach',
    buildingCode: 'K',
    shortLabel: 'Building K · Fascell Center',
    cardTitle: 'Building K · Fascell Conference Center',
    landmarkCue: 'West of Building 4 · Courtyard breezeway',
    courseTitle: 'Fascell Conference Center',
    roomsSummary: 'Conference suites K422–K425 · Campus talks & study tables',
    badgeColor: '#5eead4',
  },
  'bldgR.conf': {
    id: 'bldgR.conf',
    anchor: 'bldgR.approach',
    buildingCode: 'R',
    shortLabel: 'Building R · 4th Floor',
    cardTitle: 'Building R · Admissions & Conference',
    landmarkCue: 'East campus near Tennis Courts · South glass entry',
    courseTitle: 'Building R · Floor 4 Conference',
    roomsSummary: 'Rooms R404 & R408 · Advising & seminar suites',
    badgeColor: '#a78bfa',
  },
  'bldgG.gym': {
    id: 'bldgG.gym',
    anchor: 'bldgG.approach',
    buildingCode: 'G',
    shortLabel: 'Building G · Gibson Center',
    cardTitle: 'Building G · Theodore R. Gibson Center',
    landmarkCue: 'North of Aquatic Center Pool · Sandstone entrance steps',
    courseTitle: 'Gibson Center · Basketball & Fitness Center',
    roomsSummary: 'Shark basketball arena · Walkable Fitness & Wellness Center (weights & cardio)',
    badgeColor: '#22d3ee',
  },
};

export const SANDWICH_VIGNETTE = {
  id: 'plaza.vignette.sandwich',
  anchor: 'plaza.bench',
  studentId: 'student.plaza.sandwich',
  studentName: 'Tomas',
  line: "I think he's been to this class before.",
  captionLine: '[White ibis eyeing a sandwich on the plaza]',
  altVisitLines: [
    'Wait—is your 11:00 in Building 6 or Building 9? I always mix up the walkways.',
    'Okay, from the top: "Our project measures how students actually cross Fred Shaw Plaza..."',
  ],
};

// Fictional Architecture Instructor encounter (clearly labeled as fictional dialogue)
export const ARCHITECTURE_ENCOUNTER = {
  id: 'architecture.shade.01',
  anchor: 'plaza.coveredWalk',
  speaker: {
    id: 'faculty.architecture.fictional',
    name: 'Prof. Elena Morales',
    title: 'Architecture Instructor (Fictional)',
    fictionNote: 'Fictional character & dialogue',
  },
  observationId: 'journal.architecture.shade',
  observationTitle: 'A roof can shade a wall',
  invitation: 'Can I show you something about this building?',
  casualHello: 'Good afternoon. Plenty of shade under this overhang if you need a minute out of the sun.',
  sunshowerReturn:
    "Back in a Miami sunshower? Notice how the same concrete slab that keeps high sun off the glass also keeps the walkway dry—without walling off the breeze.",
  nodes: {
    question: {
      prompt:
        'Look at the shadow on the wall. What do you think that big slab above us is doing on a sunny afternoon?',
      nightPrompt:
        "It's hard to see the shadow at night, so we can preview afternoon sunlight or look at how this overhang handles a Miami downpour.",
      rainPrompt:
        "You're already feeling what this slab does in a Miami sunshower. We can also preview afternoon sun to see how it handles heat and glare.",
      choices: [
        { id: 'sun', label: 'Keeping direct sun off the wall', next: 'responseSun' },
        { id: 'rain', label: 'Keeping rain off the walkway', next: 'responseRain' },
        { id: 'ac', label: 'Cooling the air like an air conditioner', next: 'responseAc' },
        { id: 'looking', label: "I'm just looking", next: 'responseLooking' },
      ],
    },
    responseSun: {
      text: 'Exactly. Look where the shadow ends. How much of that window is in shade?',
      worldEffect: 'outlineShade',
      awardsObservation: true,
      followups: [
        { label: 'Almost the whole upper glass', next: 'explainComplete' },
        { label: 'Thanks, I see it now', next: 'close' },
      ],
    },
    responseRain: {
      text: "I'd stand here in a downpour too. What else does the slab keep off that window on a clear day?",
      worldEffect: 'none',
      awardsObservation: false,
      followups: [
        { label: 'Direct afternoon sun', next: 'responseSun' },
        { label: 'Just tell me', next: 'explainDirect' },
        { label: 'Maybe later', next: 'close' },
      ],
    },
    responseAc: {
      text: 'The air can still be hot here. Step into the sun and notice what hits your skin—direct sunlight adds radiant heat to glass and concrete even when the air feels the same.',
      worldEffect: 'comparisonSpots',
      awardsObservation: true,
      followups: [
        { label: 'So the overhang blocks direct sun', next: 'explainComplete' },
        { label: 'Got it, thanks', next: 'close' },
      ],
    },
    responseLooking: {
      text: 'Take your time. Try looking back from the plaza.',
      worldEffect: 'none',
      awardsObservation: false,
      quietClose: true,
      followups: [{ label: 'Close', next: 'close' }],
    },
    explainDirect: {
      text: 'On a sunny afternoon, that deep concrete overhang casts a shadow straight down across the recessed wall and windows—cutting direct glare and heat before it hits the glass, while still letting breezes pass through the breezeway.',
      worldEffect: 'outlineShade',
      awardsObservation: true,
      followups: [{ label: 'Good to know', next: 'close' }],
    },
    explainComplete: {
      text: 'Right—Kendall Campus was built around deep concrete overhangs and shaded breezeways so students can cross between classes out of direct sun and sudden Miami rain.',
      worldEffect: 'outlineShade',
      awardsObservation: true,
      followups: [{ label: 'Back to campus', next: 'close' }],
    },
    rainShelterNote: {
      text: "In South Florida, an overhang pulls double duty: it shields the walkway from sudden sunshowers and casts a deep shadow across the wall and windows on bright afternoons.",
      worldEffect: 'outlineShade',
      awardsObservation: true,
      followups: [{ label: 'Back to campus', next: 'close' }],
    },
  },
};

// Crisp annotated SVG illustration of the overhang & shadow (always legible at night / narrow mobile / muted)
export const FACADE_SHADE_SVG = `
<svg class="vk-facade-svg" viewBox="0 0 320 156" role="img" aria-label="Diagram showing high afternoon sun rays blocked by a concrete overhang, casting shade across a recessed building window and walkway">
  <defs>
    <linearGradient id="vkSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e3a5f"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.35"/>
    </linearGradient>
    <linearGradient id="vkShade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.22"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="320" height="156" rx="10" fill="url(#vkSky)"/>
  <!-- Sun & angled afternoon rays -->
  <circle cx="42" cy="26" r="12" fill="#fde047"/>
  <g stroke="#fde047" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.9">
    <line x1="56" y1="32" x2="162" y2="44"/>
    <line x1="52" y1="39" x2="140" y2="132"/>
    <line x1="46" y1="43" x2="108" y2="132"/>
  </g>
  <!-- Building wall & recessed window -->
  <rect x="218" y="24" width="84" height="108" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>
  <rect x="224" y="58" width="52" height="50" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
  <!-- Deep concrete overhang slab -->
  <rect x="158" y="38" width="144" height="12" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.2"/>
  <!-- Shadow zone cast under overhang onto window & walkway -->
  <polygon points="158,50 224,50 224,132 142,132" fill="url(#vkShade)"/>
  <line x1="158" y1="50" x2="142" y2="132" stroke="#fde047" stroke-width="1.6" stroke-dasharray="3 3"/>
  <!-- Walkway ground -->
  <rect x="0" y="132" width="320" height="24" fill="#334155"/>
  <!-- Labels -->
  <text x="12" y="147" fill="#fde047" font-size="10" font-weight="700">Direct sun</text>
  <text x="150" y="147" fill="#5eead4" font-size="10" font-weight="700">Shaded walkway</text>
  <text x="164" y="32" fill="#f8fafc" font-size="10" font-weight="700">Concrete slab</text>
  <text x="230" y="86" fill="#cbd5e1" font-size="9" font-weight="700">Window</text>
  <text x="230" y="98" fill="#5eead4" font-size="9" font-weight="700">in shade</text>
</svg>
`;

export const FREER_MINICLASS = {
  id: 'class.freer.arrival.01',
  anchor: 'bldg6.approach',
  speaker: {
    id: 'faculty.freer',
    name: 'Prof. David Freer',
    title: 'Programming · Building 6 (McCarthy Hall)',
  },
  observationId: 'journal.freer.arrivalRadius',
  goalPos: [1273, 1228],
  defaultRadius: 36,
  minRadius: 12,
  maxRadius: 108,
  openingPrompt: "You made it. Now here's the problem. How did the computer know you made it?",
  openingChoices: [
    {
      id: 'touched',
      label: 'I touched the building',
      response:
        "Good guess—most people start there. Look at the glowing ring on the ground and test whether you can trigger arrival without touching Building 6's wall.",
    },
    {
      id: 'close',
      label: 'I got close enough',
      response:
        "Right instinct. A program rarely waits for exact contact—it checks whether you're within a set distance. Let's draw that invisible boundary on the pavers.",
    },
    {
      id: 'code',
      label: 'Show me the code',
      response:
        "Straight to the source—I like it. Let's turn the invisible check visible on the ground first, then put the exact two lines of JavaScript right beside it.",
    },
  ],
  codeSnippet: `const distance = Math.hypot(player.x - goal.x, player.y - goal.y)\nconst arrived = distance <= radius`,
  radiusChallengePrompt:
    "Can you make the computer think you've arrived while you're still standing there?",
  closingLine: 'Congratulations. You just changed the grading criteria.',
  returnWallPrompt:
    "Good to see you back. Here's a real game-design catch: what happens if a solid building wall runs right through that circle?",
  returnWallChoices: [
    {
      id: 'wall_trigger',
      label: 'You could arrive from the wrong side of the wall',
      response:
        "Exactly—distance alone doesn't know about walls. That's why games pair radius checks with collision geometry or line-of-sight checks.",
    },
    {
      id: 'wall_stuck',
      label: 'The goal could end up unreachable inside a solid',
      response:
        "Spot on—putting a marker at a building's center can make it impossible to reach. We validate approach points outside every wall for that exact reason.",
    },
  ],
};

export const JOURNAL_TEMPLATES = {
  'journal.ibis.sandwich': {
    id: 'journal.ibis.sandwich',
    title: 'Fred Shaw Plaza bench',
    summary: 'Saw a white ibis following a sandwich.',
    detail:
      'A student near the Fred Shaw Plaza bench switched half a sandwich from hand to hand while an American White Ibis tracked every move.',
    actionLabel: 'Pin Building 6',
    actionType: 'none',
  },
  'journal.architecture.shade': {
    id: 'journal.architecture.shade',
    title: 'A roof can shade a wall',
    summary: 'The shaded walkway kept the sun off the windows.',
    detail:
      'Deep concrete overhangs along Kendall Campus shade the recessed walls and windows from direct afternoon sun while sheltering walkways during sudden Miami sunshowers.',
    actionLabel: 'Review overhang note',
    actionType: 'openArchNote',
  },
  'journal.freer.arrivalRadius': {
    id: 'journal.freer.arrivalRadius',
    title: 'How the game knows you arrived',
    summary: 'Prof. Freer showed me why I can finish a race without touching the destination.',
    detail:
      'The game compares Math.hypot(player.x - goal.x, player.y - goal.y) against a finish radius (distance <= radius).',
    actionLabel: 'Try again · Change the finish radius',
    actionType: 'openFreerSandbox',
  },
};

export const PEOPLE_DIRECTORY = {
  'student.plaza.sandwich': {
    id: 'student.plaza.sandwich',
    name: 'Tomas',
    role: 'Student · Fred Shaw Plaza (Fictional)',
    note: 'Shared bench space with an unusually focused white ibis.',
  },
  'faculty.architecture.fictional': {
    id: 'faculty.architecture.fictional',
    name: 'Prof. Elena Morales',
    role: 'Architecture Instructor (Fictional)',
    note: 'Pointed out how concrete overhangs shade Kendall windows and walkways.',
  },
  'faculty.freer': {
    id: 'faculty.freer',
    name: 'Prof. David Freer',
    role: 'Programming · Building 9 Breezeway',
    note: 'Demonstrated how distance <= radius checks arrival in 2D map coordinates.',
  },
};

// Startup validator: checks missing anchors, duplicate IDs, broken dialogue links,
// and verifies walkable anchors + bench exits stay outside building/water colliders.
export function validateMilestone1Content(overlapsAnySolidFn) {
  const errors = [];
  const seenIds = new Set();
  const trackId = (id, label) => {
    if (!id) errors.push(`Missing ID for ${label}`);
    else if (seenIds.has(id)) errors.push(`Duplicate ID: ${id}`);
    else seenIds.add(id);
  };

  trackId(SANDWICH_VIGNETTE.id, 'SANDWICH_VIGNETTE');
  trackId(ARCHITECTURE_ENCOUNTER.id, 'ARCHITECTURE_ENCOUNTER');
  trackId(FREER_MINICLASS.id, 'FREER_MINICLASS');
  Object.values(SCHEDULE_DESTINATIONS).forEach((d) => {
    trackId(d.id, 'SCHEDULE_DESTINATIONS');
    if (!MILESTONE1_ANCHORS[d.anchor]) errors.push(`Missing anchor ${d.anchor} for ${d.id}`);
  });
  Object.values(JOURNAL_TEMPLATES).forEach((j) => trackId(j.id, 'JOURNAL_TEMPLATES'));
  Object.values(PEOPLE_DIRECTORY).forEach((p) => trackId(p.id, 'PEOPLE_DIRECTORY'));

  if (!MILESTONE1_ANCHORS[SANDWICH_VIGNETTE.anchor]) {
    errors.push(`Missing anchor ${SANDWICH_VIGNETTE.anchor}`);
  }
  if (!MILESTONE1_ANCHORS[ARCHITECTURE_ENCOUNTER.anchor]) {
    errors.push(`Missing anchor ${ARCHITECTURE_ENCOUNTER.anchor}`);
  }
  if (!MILESTONE1_ANCHORS[FREER_MINICLASS.anchor]) {
    errors.push(`Missing anchor ${FREER_MINICLASS.anchor}`);
  }

  // Validate dialogue links inside ARCHITECTURE_ENCOUNTER
  const nodes = ARCHITECTURE_ENCOUNTER.nodes;
  for (const [nodeKey, node] of Object.entries(nodes)) {
    const lists = [node.choices || [], node.followups || []];
    for (const list of lists) {
      for (const opt of list) {
        if (opt.next !== 'close' && !nodes[opt.next]) {
          errors.push(`Broken dialogue link in ${nodeKey}: "${opt.next}"`);
        }
      }
    }
  }

  // Validate walkable anchors and safe exits against static solids
  if (typeof overlapsAnySolidFn === 'function') {
    for (const [key, a] of Object.entries(MILESTONE1_ANCHORS)) {
      if (a.walkable && overlapsAnySolidFn(a.pos[0], a.pos[1], 3)) {
        errors.push(`Walkable anchor ${key} overlaps a solid collider at [${a.pos[0]}, ${a.pos[1]}]`);
      }
      if (a.checkExitWalkable && a.exitPos && overlapsAnySolidFn(a.exitPos[0], a.exitPos[1], 3)) {
        errors.push(`Bench exit ${key} overlaps a solid collider at [${a.exitPos[0]}, ${a.exitPos[1]}]`);
      }
      if (a.shadeSpot && overlapsAnySolidFn(a.shadeSpot[0], a.shadeSpot[1], 3)) {
        errors.push(`Shade comparison spot in ${key} overlaps a solid collider`);
      }
      if (a.sunSpot && overlapsAnySolidFn(a.sunSpot[0], a.sunSpot[1], 3)) {
        errors.push(`Sun comparison spot in ${key} overlaps a solid collider`);
      }
    }
  }

  if (errors.length > 0) {
    console.warn('[Vice Kendall Milestone 1 Validation]', errors);
  }
  return errors;
}
