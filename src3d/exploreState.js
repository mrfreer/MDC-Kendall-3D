import { classmatesById } from './studentStories.js';
import { SCHEDULE_DESTINATIONS } from './exploreData.js';
// Vice Kendall | Between Classes — Versioned Local Exploration State
// Stored separately under `viceKendall.explore.v1` so existing race records
// (`mdc3d_trip_records_v1`) and field guides (`mdc3d_spotted_birds_v1`,
// `mdc3d_spotted_flora_v1`) remain completely intact and independent.

export const EXPLORE_STORAGE_KEY = 'viceKendall.explore.v1';

const KNOWN_OBSERVATIONS = new Set([
  'journal.ibis.sandwich',
  'journal.architecture.shade',
  'journal.freer.arrivalRadius',
]);

const KNOWN_PEOPLE = new Set([
  ...classmatesById.keys(),
  'student.plaza.sandwich',
  'faculty.architecture.fictional',
  'faculty.freer',
]);

const KNOWN_DESTINATIONS = new Set(Object.keys(SCHEDULE_DESTINATIONS));
const KNOWN_CLASSES = new Set(['JavaScript', '6120', 'ENTEC', 'Classroom', 'Arts & Philosophy']);

function createDefaultState() {
  return {
    version: 1,
    scheduleCardDismissed: false,
    pinnedDestination: null, // null | 'bldg9.class'
    attendedClasses: [],
    benchVisits: 0,
    vignetteState: 'unseen', // 'unseen' | 'seen' | 'revisited'
    observations: [],
    peopleMet: [],
    studentAdvice: {},
    architecture: {
      status: 'unseen', // 'unseen' | 'declined' | 'explained'
      lastChoice: null,
      explanationSeen: false,
      sunshowerRemarkSeen: false,
      visits: 0,
    },
    freer: {
      status: 'not_started', // 'not_started' | 'in_progress' | 'completed'
      step: 0,
      openingChoice: null,
      completed: false,
      experimentUnlocked: false,
      lastRadius: 36,
      returnWallQuestionSeen: false,
    },
  };
}

function sanitizeArray(arr, allowedSet) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const item of arr) {
    if (typeof item === 'string' && allowedSet.has(item) && !out.includes(item)) {
      out.push(item);
    }
  }
  return out;
}

function sanitizeState(raw) {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const arch = raw.architecture && typeof raw.architecture === 'object' ? raw.architecture : {};
  const freer = raw.freer && typeof raw.freer === 'object' ? raw.freer : {};

  const validArchStatus = ['unseen', 'declined', 'explained'].includes(arch.status) ? arch.status : 'unseen';
  const validFreerStatus = ['not_started', 'in_progress', 'completed'].includes(freer.status) ? freer.status : 'not_started';
  const validVignette = ['unseen', 'seen', 'revisited'].includes(raw.vignetteState) ? raw.vignetteState : 'unseen';
  const pinned = typeof raw.pinnedDestination === 'string' && KNOWN_DESTINATIONS.has(raw.pinnedDestination)
    ? raw.pinnedDestination
    : null;

  const clampedRadius = Number.isFinite(Number(freer.lastRadius))
    ? Math.max(12, Math.min(108, Math.round(Number(freer.lastRadius))))
    : 36;

  return {
    version: 1,
    scheduleCardDismissed: Boolean(raw.scheduleCardDismissed),
    pinnedDestination: pinned,
    attendedClasses: sanitizeArray(raw.attendedClasses, KNOWN_CLASSES),
    benchVisits: Number.isFinite(Number(raw.benchVisits)) ? Math.max(0, Math.floor(Number(raw.benchVisits))) : 0,
    vignetteState: validVignette,
    observations: sanitizeArray(raw.observations, KNOWN_OBSERVATIONS),
    peopleMet: sanitizeArray(raw.peopleMet, KNOWN_PEOPLE),
    studentAdvice: Object.fromEntries(Object.entries(raw.studentAdvice || {}).filter(
      ([id, choice]) => classmatesById.has(id) && (choice === 0 || choice === 1)
    )),
    architecture: {
      status: validArchStatus,
      lastChoice: typeof arch.lastChoice === 'string' ? arch.lastChoice : null,
      explanationSeen: Boolean(arch.explanationSeen),
      sunshowerRemarkSeen: Boolean(arch.sunshowerRemarkSeen),
      visits: Number.isFinite(Number(arch.visits)) ? Math.max(0, Math.floor(Number(arch.visits))) : 0,
    },
    freer: {
      status: validFreerStatus,
      step: Number.isFinite(Number(freer.step)) ? Math.max(0, Math.min(6, Math.floor(Number(freer.step)))) : 0,
      openingChoice: typeof freer.openingChoice === 'string' ? freer.openingChoice : null,
      completed: Boolean(freer.completed),
      experimentUnlocked: Boolean(freer.experimentUnlocked),
      lastRadius: clampedRadius,
      returnWallQuestionSeen: Boolean(freer.returnWallQuestionSeen),
    },
  };
}

export class ExploreStateStore {
  constructor() {
    this.storageAvailable = true;
    this.listeners = new Set();
    this.state = this._load();
  }

  _load() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        this.storageAvailable = false;
        return createDefaultState();
      }
      const raw = window.localStorage.getItem(EXPLORE_STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return sanitizeState(parsed);
    } catch {
      // Recover cleanly from corrupted JSON or blocked storage (memory-only play)
      try {
        window.localStorage.setItem('__vk_probe__', '1');
        window.localStorage.removeItem('__vk_probe__');
      } catch {
        this.storageAvailable = false;
      }
      return createDefaultState();
    }
  }

  _save() {
    if (this.storageAvailable) {
      try {
        window.localStorage.setItem(EXPLORE_STORAGE_KEY, JSON.stringify(this.state));
      } catch {
        this.storageAvailable = false;
      }
    }
    for (const fn of this.listeners) {
      try { fn(this.state); } catch {}
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get() {
    return this.state;
  }

  dismissScheduleCard() {
    if (this.state.scheduleCardDismissed) return;
    this.state.scheduleCardDismissed = true;
    this._save();
  }

  setPinnedDestination(destId) {
    const next = destId && KNOWN_DESTINATIONS.has(destId) ? destId : null;
    if (this.state.pinnedDestination === next) return;
    this.state.pinnedDestination = next;
    this._save();
  }

  markClassAttended(roomId) {
    if (!KNOWN_CLASSES.has(roomId)) return false;
    let changed = false;
    if (!this.state.attendedClasses.includes(roomId)) {
      this.state.attendedClasses.push(roomId);
      changed = true;
    }
    if (roomId === 'JavaScript' && !this.state.freer.completed) {
      this.state.freer.status = 'completed';
      this.state.freer.completed = true;
      changed = true;
    }
    if (changed) this._save();
    return changed;
  }

  markObservation(obsId) {
    if (!KNOWN_OBSERVATIONS.has(obsId)) return false;
    if (this.state.observations.includes(obsId)) return false;
    this.state.observations.push(obsId);
    this._save();
    return true;
  }

  hasObservation(obsId) {
    return this.state.observations.includes(obsId);
  }

  markPersonMet(personId) {
    if (!KNOWN_PEOPLE.has(personId)) return false;
    if (this.state.peopleMet.includes(personId)) return false;
    this.state.peopleMet.push(personId);
    this._save();
    return true;
  }

  recordStudentAdvice(id, choice) {
    if (!classmatesById.has(id) || ![0, 1].includes(choice)) return;
    this.state.studentAdvice[id] = choice;
    this._save();
  }

  recordBenchSit() {
    this.state.benchVisits += 1;
    this._save();
  }

  setVignetteState(next) {
    if (!['unseen', 'seen', 'revisited'].includes(next)) return;
    if (this.state.vignetteState === next) return;
    this.state.vignetteState = next;
    this._save();
  }

  updateArchitecture(patch) {
    Object.assign(this.state.architecture, patch);
    this._save();
  }

  updateFreer(patch) {
    Object.assign(this.state.freer, patch);
    this._save();
  }
}
