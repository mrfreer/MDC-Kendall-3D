// Hidden 1984 IBM 5151 Green-Phosphor CRT Terminal ("MDCC-DOS v2.11")
// Tucked inside Building 2 (Learning Commons) and Building 6 (Prof. Freer's JS Lab).
// Features authentic retro DOS commands, a 1984 ASCII Kendall map, live 2027 feed bridge,
// and the playable PARKING.EXE Kendall Lot 10 survival mini-game!
import './retroTerminal.css';

const BEST_PARKING_KEY = 'mdc.kendall.parking_exe.best.v1';

const ASCII_MAP = [
  '+----------------------------------------------+',
  '|  MIAMI-DADE COMMUNITY COLLEGE · SOUTH (1984) |',
  '|            11011 SW 104TH STREET             |',
  '+----------------------------------------------+',
  '| [SOCCER]         [G: GIBSON]       [TENNIS]  |',
  '| [L: GARAGE]  [8: CAFE/BOOKS] [POOL]  [R:BUS] |',
  '| [M: ARTS] [K] [6: FREER*] [9: ENG]  [LOT 10] |',
  '|          [5] [100] FRED SHAW PLAZA  (FULL!!) |',
  '| [LOT 2]     [3: SCI] [2: LIBRARY*]  [1: ADM] |',
  '|           ~~~ SOUTH LAKES (DUCKS!) ~~~       |',
  '+=========== SW 104TH ST (TRAFFIC!) ===========+',
  ' * = 1984 IBM 5151 CRT TERMINAL LOCATIONS',
];

const PARKING_SCENES = [
  {
    title: 'STEP 1/4 · SW 104TH STREET TURN LANE (7:48 AM)',
    intro: 'Brake lights stretch all the way back to SW 107th Ave. Your COP 2800 exam in Building 6 starts at 8:00 AM sharp. A warm La Cantina cafecito rests in your cupholder.',
    choices: [
      {
        key: '1',
        label: '[1] Dive into LOT 10 (closest to Bldg 2 & 9 — ruthless competition)',
        outcome: (rng) => rng() < 0.55
          ? { text: 'MIRACLE ON 104TH! Someone pulls out right by Row C... wait, no, a lifted truck beat you to it. You circle twice before finding a tight spot near the pines.', dt: 5, pat: -18, cafe: -5 }
          : { text: 'JACKPOT!! A morning nursing student waves you into a shaded palm spot in Lot 10!', dt: 2, pat: +8, cafe: 0 },
      },
      {
        key: '2',
        label: '[2] Swing around to BUILDING L PARKING GARAGE (safer bet, steady walk)',
        outcome: () => ({ text: 'Smart Miami veteran move. Levels 1–3 are packed, so you spiral up to Level 4 under the Kendall sun. Spot secured!', dt: 4, pat: -4, cafe: 0 }),
      },
      {
        key: '3',
        label: '[3] Head straight to LOT 2 by Building M (guaranteed open, long trek)',
        outcome: () => ({ text: 'Wide open pavement by Building M! Your car is safe from door dings, though Building 6 looks half a mile away.', dt: 5, pat: +5, cafe: 0 }),
      },
    ],
  },
  {
    title: 'STEP 2/4 · THE KENDALL WILDLIFE CHECKPOINT',
    intro: 'Just as you step out of the car and lock up, a procession of 7 Muscovy ducks and a 3-foot green iguana calmly block the sidewalk ramp.',
    choices: [
      {
        key: '1',
        label: '[1] Yield politely to the Muscovy ducks (true Kendall etiquette)',
        outcome: () => ({ text: 'The lead Muscovy duck nods with quiet respect. Passing students smile. Good campus karma earned!', dt: 2, pat: +10, cafe: 0, karma: 1 }),
      },
      {
        key: '2',
        label: '[2] Take the grassy shortcut around the royal palms',
        outcome: (rng) => rng() < 0.5
          ? { text: 'Clean footwork! You dodge the morning dew and shave a whole minute off your walk.', dt: 1, pat: +2, cafe: -8 }
          : { text: 'WHOA — sprinkler head just kicked on! Shoes dampened, cafecito lid nearly popped!', dt: 2, pat: -12, cafe: -20 },
      },
      {
        key: '3',
        label: '[3] Follow a classmate who claims to know an "indoor AC shortcut"',
        outcome: () => ({ text: 'You weave through Building 2 air conditioning — icy 68°F heaven, even if it zig-zagged a bit.', dt: 2, pat: +6, cafe: 0 }),
      },
    ],
  },
  {
    title: 'STEP 3/4 · SUDDEN SOUTH FLORIDA SUNSHOWER',
    intro: 'Out of a perfectly blue sky, one lone Miami cloud parks directly over Fred Shaw Plaza and unleashes a 90-second tropical downpour!',
    choices: [
      {
        key: '1',
        label: '[1] Hug the covered Brutalist concrete breezeway past Building 2 & 8',
        outcome: () => ({ text: 'Bless Hilario Candela and those 1967 covered walkways! Dry shoes, piping-hot cafecito.', dt: 2, pat: +6, cafe: 0 }),
      },
      {
        key: '2',
        label: '[2] Sprint straight across Fred Shaw Plaza and gamble it stops',
        outcome: (rng) => rng() < 0.45
          ? { text: 'Classic Miami: the rain literally stops halfway across the plaza and a tiny rainbow appears!', dt: 1, pat: +8, cafe: -5 }
          : { text: 'Drenched in 14 seconds flat, but you made serious ground toward Building 6!', dt: 1, pat: -15, cafe: -25 },
      },
      {
        key: '3',
        label: '[3] Duck under the Starbucks / Shark Tank awning for 60 seconds',
        outcome: () => ({ text: 'You stay bone dry and catch your breath while the cloud drifts toward US-1.', dt: 2, pat: +4, cafe: +5 }),
      },
    ],
  },
  {
    title: 'STEP 4/4 · FINAL STRETCH TO BUILDING 6',
    intro: 'Building 6 is right ahead! Outside the concrete stairs, a student club table is handing out warm guava pastelitos for free.',
    choices: [
      {
        key: '1',
        label: '[1] Snag a guava pastelito on the fly (legendary Miami move)',
        outcome: () => ({ text: 'Flaky, warm, unstoppable. Worth every single second — you slide into your lab chair with a pastelito!', dt: 2, pat: +15, cafe: +10, pastelito: true }),
      },
      {
        key: '2',
        label: '[2] Full athletic sprint straight up the stairs into Prof. Freer\'s lab',
        outcome: () => ({ text: 'You burst through the Building 6 doors like a Kendall Shark on game day!', dt: 1, pat: -5, cafe: -12 }),
      },
      {
        key: '3',
        label: '[3] Stroll in calmly with cafecito in hand like you were never rushing',
        outcome: () => ({ text: 'Pure South Florida composure. Nobody even suspects you circled Lot 10.', dt: 2, pat: +8, cafe: 0 }),
      },
    ],
  },
];

export class RetroTerminal {
  constructor(game) {
    this.game = game;
    this.bestScore = this._loadBest();
  }

  _loadBest() {
    try {
      return JSON.parse(localStorage.getItem(BEST_PARKING_KEY) || 'null');
    } catch {
      return null;
    }
  }

  _saveBest(record) {
    this.bestScore = record;
    try {
      localStorage.setItem(BEST_PARKING_KEY, JSON.stringify(record));
    } catch {}
  }

  _beep(freq = 880, dur = 0.055, vol = 0.04) {
    try {
      if (this.game?.audio?.muted) return;
      const ctx = this.game?.audio?.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }

  offer(targets) {
    const p = this.game.player;
    const suite = p.interiors?.active;
    if (!suite?.terminals?.length) return;
    const localPos = p.interiors.local(p.pos);
    for (const term of suite.terminals) {
      const dist = Math.hypot(localPos.x - term.x, localPos.z - term.z);
      if (dist > 2.8) continue;
      targets.push({
        id: `term_${term.id}`,
        kind: 'terminal',
        label: 'Use 1984 Computer Terminal',
        mobileLabel: '1984 PC',
        data: { term, suite },
        priority: 44,
      });
    }
    targets.sort((a, b) => b.priority - a.priority);
  }

  open({ term, suite }) {
    const game = this.game;
    const ui = game.m1Ui;
    const p = game.player;
    const panel = ui.panelEl;
    if (!suite || !term) return;

    game._clearAllInputs();
    ui.activeOverlay = 'classmate';
    game.root.classList.add('vk-in-chat');
    game._renderContextPrompt();
    panel.classList.add('open', 'vk-chat', 'mdc-crt');
    panel.setAttribute('aria-label', term.label);

    // Smoothly frame the physical 1984 IBM CRT monitor right on the carrel desk!
    const camera = p.camera;
    const fov = camera.fov;
    const nx = Math.sin(term.yaw), nz = Math.cos(term.yaw);
    const screenWorld = suite.group.localToWorld(p.pos.clone().set(term.x, term.y, term.z));
    const camWorld = suite.group.localToWorld(
      p.pos.clone().set(term.x + nx * 1.32, term.y + 0.14, term.z + nz * 1.32)
    );
    ui.restoreChatCamera = () => {
      panel.classList.remove('mdc-crt');
      p.avatar.visible = p.cameraMode !== 'first';
      camera.clearViewOffset();
      camera.fov = fov;
      camera.updateProjectionMatrix();
    };
    ui.frameStudent = () => {
      p.avatar.visible = false;
      const w = game.root.clientWidth, h = game.root.clientHeight;
      const wide = w >= 720 && w >= h;
      camera.position.copy(camWorld);
      camera.lookAt(screenWorld.x, screenWorld.y - 0.04, screenWorld.z);
      camera.fov = wide ? 44 : 58;
      camera.setViewOffset(w, h, wide ? Math.min(0.24 * w, 260) : 0, wide ? 0 : h * 0.22, w, h);
    };

    const close = () => {
      this._beep(420, 0.06, 0.03);
      ui.closeActiveOverlay();
    };

    panel.innerHTML = `
      <div class="crt-bezel-top">
        <span class="crt-badge"><span class="crt-led"></span>IBM 5151 · MDCC SOUTH CAMPUS (1984)</span>
        <button type="button" class="crt-power">POWER OFF [ESC]</button>
      </div>
      <div class="crt-screen">
        <div class="crt-output" role="log" aria-live="polite"></div>
        <div class="crt-choices" style="display:none"></div>
        <form class="crt-prompt-row">
          <span class="crt-cwd">C:\\KENDALL&gt;</span>
          <input id="crt-cmd-input" name="command" type="text" autocomplete="off" spellcheck="false" placeholder="Type HELP, MAP, or PARKING.EXE..." aria-label="1984 terminal command" />
        </form>
      </div>
      <div class="crt-quickbar">
        <button type="button" class="crt-chip featured" data-cmd="PARKING.EXE">RUN PARKING.EXE</button>
        <button type="button" class="crt-chip" data-cmd="HELP">HELP</button>
        <button type="button" class="crt-chip" data-cmd="DIR">DIR</button>
        <button type="button" class="crt-chip" data-cmd="HISTORY">HISTORY</button>
        <button type="button" class="crt-chip" data-cmd="MAP">MAP</button>
        <button type="button" class="crt-chip" data-cmd="LIVE">LIVE 2027</button>
        <button type="button" class="crt-chip" data-cmd="RUN SHARKS.BAS">SHARKS.BAS</button>
        <button type="button" class="crt-chip" data-cmd="WHOAMI">WHOAMI</button>
      </div>
    `;

    const outEl = panel.querySelector('.crt-output');
    const choicesEl = panel.querySelector('.crt-choices');
    const formEl = panel.querySelector('.crt-prompt-row');
    const inputEl = panel.querySelector('#crt-cmd-input');
    const cwdEl = panel.querySelector('.crt-cwd');
    panel.querySelector('.crt-power').onclick = close;

    let parkingState = null;

    const print = (text = '', cls = '') => {
      const pLine = document.createElement('div');
      pLine.className = 'crt-line' + (cls ? ` ${cls}` : '');
      pLine.textContent = text;
      outEl.append(pLine);
      outEl.scrollTop = outEl.scrollHeight;
    };

    const printBlock = (lines, cls = '') => {
      for (const ln of lines) print(ln, cls);
    };

    const renderParkingChoices = () => {
      choicesEl.innerHTML = '';
      if (!parkingState) {
        choicesEl.style.display = 'none';
        cwdEl.textContent = 'C:\\KENDALL>';
        inputEl.placeholder = 'Type HELP, MAP, or PARKING.EXE...';
        return;
      }
      const scene = PARKING_SCENES[parkingState.step];
      if (!scene) {
        choicesEl.style.display = 'none';
        return;
      }
      choicesEl.style.display = 'flex';
      cwdEl.textContent = 'CHOICE [1-3]>';
      inputEl.placeholder = 'Enter 1, 2, or 3 (or click above)';
      for (const ch of scene.choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'crt-choice-btn';
        btn.textContent = ch.label;
        btn.onclick = () => advanceParking(ch.key);
        choicesEl.append(btn);
      }
    };

    const startParkingGame = () => {
      this._beep(660, 0.06);
      setTimeout(() => this._beep(990, 0.08), 75);
      parkingState = {
        step: 0,
        minutesLeft: 12,
        patience: 100,
        cafecito: 100,
        karma: 0,
        pastelito: false,
      };
      print('');
      print('=====================================================', 'bright');
      print('  PARKING.EXE v1.984 · LOT 10 EXAM SURVIVAL SIMULATOR', 'bright');
      print('=====================================================', 'bright');
      if (this.bestScore) {
        print(`HIGH SCORE: ${this.bestScore.rank} (${this.bestScore.minutesLeft} min to spare)`, 'dim');
      }
      const first = PARKING_SCENES[0];
      print('');
      print(first.title, 'warn');
      print(first.intro);
      print(`STATUS: ${parkingState.minutesLeft} MIN TO EXAM | PATIENCE ${parkingState.patience}% | CAFECITO ${parkingState.cafecito}%`, 'dim');
      renderParkingChoices();
    };

    const advanceParking = (choiceKey) => {
      if (!parkingState) return;
      const scene = PARKING_SCENES[parkingState.step];
      const choice = scene?.choices.find((c) => c.key === String(choiceKey).trim());
      if (!choice) {
        print('Invalid choice. Enter 1, 2, or 3 (or EXIT to abort PARKING.EXE).', 'warn');
        return;
      }
      this._beep(760, 0.045);
      print(`> ${choice.label}`, 'dim');
      const res = choice.outcome(Math.random);
      parkingState.minutesLeft -= res.dt;
      parkingState.patience = Math.max(0, Math.min(100, parkingState.patience + res.pat));
      parkingState.cafecito = Math.max(0, Math.min(100, parkingState.cafecito + res.cafe));
      if (res.karma) parkingState.karma += res.karma;
      if (res.pastelito) parkingState.pastelito = true;

      print(res.text);
      print(
        `STATUS: ${Math.max(0, parkingState.minutesLeft)} MIN LEFT | PATIENCE ${parkingState.patience}% | CAFECITO ${parkingState.cafecito}%`,
        'dim'
      );

      parkingState.step++;
      if (parkingState.step < PARKING_SCENES.length) {
        const next = PARKING_SCENES[parkingState.step];
        print('');
        print(next.title, 'warn');
        print(next.intro);
        renderParkingChoices();
        return;
      }

      // Game Complete — Award authentic Kendall rank!
      const mins = parkingState.minutesLeft;
      let rank = 'FASHIONABLY MIAMI-TIME';
      let epilogue = 'You slip into Building 6 two minutes past 8:00 AM. Prof. Freer smiles: "Traffic on 104th?"';
      if (mins >= 4 && parkingState.cafecito >= 80) {
        rank = 'LOT 10 GRANDMASTER';
        epilogue = 'LEGENDARY! Seated early in Building 6 with a full cafecito and time to review your Java notes!';
      } else if (mins >= 2 && parkingState.pastelito) {
        rank = 'PASTELITO & EXAM LEGEND';
        epilogue = 'You made the 8:00 AM bell WITH a warm guava pastelito. Peak MDC Kendall mastery!';
      } else if (mins >= 1) {
        rank = 'KENDALL CAMPUS VETERAN';
        epilogue = 'Right on time! You slide into your Building 6 desk just as the exam starts.';
      }

      print('');
      print('-----------------------------------------------------', 'bright');
      print(`ARRIVAL COMPLETE · RANK: ${rank}`, 'bright');
      print(epilogue);
      print(`FINAL: ${mins >= 0 ? `${mins} min early` : `${Math.abs(mins)} min late`} | Patience ${parkingState.patience}% | Cafecito ${parkingState.cafecito}%`, 'warn');
      print('-----------------------------------------------------', 'bright');
      print('Type PARKING.EXE to play again, or HELP for DOS commands.', 'dim');

      this._beep(523, 0.06);
      setTimeout(() => this._beep(659, 0.06), 75);
      setTimeout(() => this._beep(1046, 0.11), 150);

      if (!this.bestScore || mins > this.bestScore.minutesLeft) {
        this._saveBest({ rank, minutesLeft: mins, patience: parkingState.patience });
      }
      parkingState = null;
      renderParkingChoices();
    };

    const runCommand = async (rawCmd) => {
      const cmd = String(rawCmd || '').trim();
      if (!cmd) return;
      const upper = cmd.toUpperCase();

      if (parkingState) {
        if (upper === 'EXIT' || upper === 'QUIT' || upper === 'Q') {
          parkingState = null;
          print('Aborted PARKING.EXE. Returned to C:\\KENDALL>', 'dim');
          renderParkingChoices();
          return;
        }
        advanceParking(upper);
        return;
      }

      print(`C:\\KENDALL> ${cmd}`, 'dim');
      this._beep(840, 0.035, 0.025);

      if (upper === 'HELP' || upper === '?') {
        printBlock([
          'MDCC-DOS v2.11 COMMANDS:',
          '  PARKING.EXE      - Play Lot 10 8:00 AM Parking Survival',
          '  DIR              - List files on A:\\KENDALL floppy',
          '  HISTORY          - Real MDC Kendall history (1960-Today)',
          '  MAP              - 1984 ASCII map of Kendall South Campus',
          '  LIVE             - Bridge to live 2027 Kendall events feed',
          '  RUN SHARKS.BAS   - Run vintage MDC Sharks BASIC program',
          '  TYPE README.TXT  - Read 1984 Lab SysOp welcome file',
          '  TYPE FREER.MSG   - Secret message left in Building 6',
          '  WHOAMI           - Inspect your current campus session',
          '  CLS / EXIT       - Clear screen or power down terminal',
        ]);
      } else if (upper === 'DIR' || upper === 'LS') {
        printBlock([
          ' Volume in drive A is KENDALL_84',
          ' Directory of A:\\KENDALL',
          '',
          'README   TXT      512  09-04-84   8:15a',
          'HISTORY  TXT    1,967  09-04-84   8:16a',
          'MAP      ASC    1,040  09-04-84   8:20a',
          'PARKING  EXE   14,208  09-05-84   7:59a',
          'SHARKS   BAS      384  09-06-84   2:10p',
          'FREER    MSG      640  01-01-27   9:00a',
          '        6 File(s)     342,016 bytes free',
        ]);
      } else if (upper === 'HISTORY' || upper === 'TYPE HISTORY.TXT') {
        printBlock([
          '=== MIAMI DADE COLLEGE · KENDALL CAMPUS TIMELINE ===',
          '1960 : Dade County Junior College founded ("Democracy\'s College")',
          '1967 : South Campus opens at 11011 SW 104th St, designed by',
          '       architect Hilario Candela (Pancoast, Ferendino & Grafton)',
          '       with Brutalist waffle slabs, pilotis & pine rockland.',
          '1970s: Fred Shaw Memorial Plaza & The Reporter student paper thrive.',
          '1984 : Early IBM PC & green-phosphor terminals arrive in South',
          '       Campus labs — laying roots for today\'s ENTEC programs.',
          '2003 : Renamed Miami Dade College; expands into 4-year degrees.',
          'TODAY: Building 8 AI Innovation Center & Building 6 Coding Labs.',
        ]);
      } else if (upper === 'MAP' || upper === 'TYPE MAP.ASC') {
        printBlock(ASCII_MAP, 'ascii');
      } else if (upper === 'TYPE README.TXT' || upper === 'README') {
        printBlock([
          '--- README.TXT (MDCC SOUTH CAMPUS COMPUTER LAB, 1984) ---',
          'Welcome, Shark! Please do not rest Cuban cafecito cups',
          'on top of the IBM 5151 monitor vents. Always save your',
          'BASIC & Pascal assignments to Drive B before the 3:15 PM',
          'Miami thunderstorm flickers the lights!',
          'Try typing PARKING.EXE for a realistic morning simulation.',
        ]);
      } else if (upper === 'TYPE FREER.MSG' || upper === 'FREER' || upper === 'FREER.MSG') {
        printBlock([
          '--- FREER.MSG (TIME-CAPSULE NOTE · BUILDING 6) ---',
          'Hey explorer! You actually found the hidden 1984 terminal!',
          'Whether you took COP 2800, JavaScript, or just wandered',
          'in between classes — thanks for hanging out at Kendall.',
          'Remember: every great program starts with curiosity and',
          'one stubborn bug you refused to give up on. — Prof. Freer',
        ], 'bright');
      } else if (upper === 'PARKING' || upper === 'PARKING.EXE' || upper === 'RUN PARKING.EXE') {
        startParkingGame();
      } else if (upper === 'RUN SHARKS.BAS' || upper === 'SHARKS.BAS' || upper === 'SHARKS') {
        printBlock([
          '10 REM MDC KENDALL SHARKS SPIRIT LOOP (1984)',
          '20 PRINT "GO SHARKS!!  ><(((º>   MIAMI DADE COLLEGE"',
          'RUN',
          '',
          '        /|',
          '   ___ / |____     GO MDC KENDALL SHARKS!!',
          '  /  o        \\__  BUILDING 2 · 6 · 8 · 9 · GIBSON',
          '  \\__________/  \\  SW 104TH STREET · EST. 1960',
          '          \\|',
          'BREAK IN LINE 20 (OK)',
        ], 'bright');
      } else if (upper === 'WHOAMI') {
        const charName = game.player?.charDef?.name || 'Kendall Student';
        const timeStr = game.atmosphere?.getClockLabel?.() || 'Afternoon';
        const birds = game.life?.discoveredBirds?.size || 0;
        const plants = game.life?.discoveredFlora?.size || 0;
        printBlock([
          `USER     : ${charName.toUpperCase()}`,
          `TERMINAL : ${term.label.toUpperCase()}`,
          `CAMPUS   : MDC KENDALL (11011 SW 104TH ST)`,
          `CLOCK    : ${timeStr}`,
          `JOURNAL  : ${birds} WILDLIFE · ${plants} NATIVE PLANTS DISCOVERED`,
        ]);
      } else if (upper === 'LIVE' || upper === 'LIVE 2027' || upper === 'NEWS') {
        print('DIALING 2400-BAUD TIME BRIDGE TO MDC KENDALL LIVE FEED...', 'dim');
        try {
          const res = await fetch('/api/kendall-live.json');
          const data = await res.json();
          const evs = (data?.events || []).slice(0, 3);
          const rep = (data?.reporter || [])[0];
          print('CONNECTED! LIVE EVENTS TRANSMITTED FROM PRESENT-DAY KENDALL:', 'bright');
          if (evs.length) {
            evs.forEach((ev) => print(` * [${ev.building || 'KENDALL'}] ${ev.title} (${ev.dateLabel || 'Upcoming'})`));
          } else {
            print(' * Quiet week on the Kendall calendar — enjoy the plaza!');
          }
          if (rep?.title) print(`THE REPORTER HEADLINE: "${rep.title}"`, 'warn');
        } catch {
          print('MODEM CARRIER LOST — OFFLINE MODE (TRY AGAIN ONLINE!)', 'warn');
        }
      } else if (upper === 'CLS' || upper === 'CLEAR') {
        outEl.innerHTML = '';
      } else if (upper === 'EXIT' || upper === 'QUIT' || upper === 'BYE') {
        close();
      } else {
        print(`Bad command or file name: "${cmd}". Type HELP or PARKING.EXE.`, 'warn');
      }
    };

    formEl.onsubmit = (e) => {
      e.preventDefault();
      const val = inputEl.value;
      inputEl.value = '';
      runCommand(val);
    };

    panel.querySelectorAll('.crt-chip').forEach((btn) => {
      btn.onclick = () => {
        if (parkingState) {
          parkingState = null;
          renderParkingChoices();
        }
        runCommand(btn.dataset.cmd);
        inputEl.focus();
      };
    });

    // Authentic 1984 IBM PC quick boot banner
    this._beep(1000, 0.08, 0.035);
    printBlock([
      'IBM PERSONAL COMPUTER BIOS (C) 1984',
      '640K RAM OK  ·  DRIVE A: KENDALL_84  ·  VIDEO: 5151 MONOCHROME',
      '-------------------------------------------------------------',
      `MDCC-DOS v2.11 · ${term.label.toUpperCase()}`,
      'Type HELP for commands, or run PARKING.EXE to survive Lot 10!',
      '',
    ], 'bright');
    setTimeout(() => inputEl.focus(), 60);
  }
}
