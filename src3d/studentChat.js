const happenings = {
  soccer: ['The Sharks are playing up at the soccer stadium.', 'I’m going to watch from the sideline. Head north past the academic buildings toward the fields.'],
  hispanic: ['It’s Hispanic Heritage Month here in Fred Shaw Plaza.', 'Look for the cafecito and pastelitos booth by the stage. There’s a dance booth and an art display too.'],
  black_history: ['The Black History Month celebration is on in the plaza.', 'I’d start with the 1960 Trailblazers exhibit, then head over to the jazz and spoken word booth.'],
  haitian: ['The Haitian Heritage Month celebration is happening right here.', 'Follow the music to the Kompa booth. The fine art and Caribbean food booths are close by.'],
  stem_expo: ['The STEM Expo is running near Building N.', 'Go west past McCarthy Hall toward the makerspace. Look for the drones and the little printed sharks.'],
};
const eventReactions = {
  soccer: ['I can hear the crowd from here.', 'I’m trying to catch the second half.', 'My friend is saving me a spot.'],
  hispanic: ['I came for the music and stayed for the pastelitos.', 'My friends are over by the art booth.', 'I promised I’d try the dance steps after class.'],
  black_history: ['I want to catch the spoken word set.', 'The student art is worth a look.', 'I’ve been reading about the first class at MDC.'],
  haitian: ['I’ve got the rhythm stuck in my head.', 'I’m meeting somebody by the art booth.', 'The food booth is my next stop.'],
  stem_expo: ['I want to see those drones up close.', 'Somebody printed a whole shark!', 'I’m going to ask how long the prototypes took.'],
};
const breaks = [
  ['I usually go to the Talking Place by McCarthy Hall.', 'Look for the blue tables on the terracotta tiles. You can see the plaza without being right in the middle of it.'],
  ['I grab something at Finn’s Bistro between classes.', 'It’s in Building 100. Look for the orange and blue umbrellas south of McCarthy Hall.'],
  ['I like the covered walk along Building 2.', 'Head south from the plaza until you see the rows of flags. It’s my favorite way to get out of the sun.'],
  ['I watch the ibises by the Building 9 fountain.', 'Try the bench facing the fountain east of Building 9. You can sit there and watch the water and the birds go by.'],
];

export function openStudentChat(ui, student) {
  const { game, panelEl: panel, store } = ui;
  const { name, course, id, project, hello, index } = student.person;
  ui.closeActiveOverlay();
  game._clearAllInputs();
  ui.activeOverlay = 'classmate';
  game.courtyard.speaker = student;
  game.studentTag.hidden = true;
  game.root.classList.add('vk-in-chat');
  const { camera, player } = game;
  const pos = student.group.position;
  const facing = Math.atan2(player.pos.x - pos.x, player.pos.z - pos.z);
  // Shoot seated conversations across the open corner between adjacent chairs.
  const side = Math.sin(facing - student.yaw) < 0 ? -1 : 1;
  const angle = student.seated ? student.yaw + side * 0.84 : student.indoor
    ? student.yaw + Math.max(-1.2,Math.min(1.2,Math.atan2(Math.sin(facing-student.yaw),Math.cos(facing-student.yaw))))
    : facing;
  const distance = student.indoor ? (student.seated ? 1.05 : 1.24) : student.seated ? 1.36 : 1.48;
  const eye = pos.y + (student.seated ? 1.19 : 1.55);
  const original = { position: camera.position.clone(), rotation: camera.quaternion.clone(), fov: camera.fov };
  ui.restoreChatCamera = () => {
    camera.clearViewOffset();
    camera.position.copy(original.position);
    camera.quaternion.copy(original.rotation);
    camera.fov = original.fov;
    camera.updateProjectionMatrix();
    player.avatar.visible = player.cameraMode !== 'first' && !player.binoculars;
  };
  ui.frameStudent = () => {
    const w = game.root.clientWidth, h = game.root.clientHeight;
    if (!w || !h) return;
    player.avatar.visible = false;
    camera.position.set(pos.x + Math.sin(angle) * distance, eye + 0.21, pos.z + Math.cos(angle) * distance);
    camera.lookAt(pos.x, eye - 0.18, pos.z);
    camera.fov = 43;
    const wide = w >= 640 && w >= h;
    camera.setViewOffset(w, h, wide ? Math.min(w * 0.25, 248) : 0, wide ? 0 : h * (student.indoor ? .125 : .19), w, h);
  };
  ui.frameStudent();
  game.courtyard.speakerAngle = angle;
  const first = store.markPersonMet(id);
  const prior = store.get().studentAdvice[id];
  panel.classList.add('open', 'vk-chat');
  panel.setAttribute('aria-label', 'Conversation with ' + name);
  game._renderContextPrompt();

  function show(line, choices) {
    panel.innerHTML = `
      <div class="vk-panel-head">
        <div><div class="vk-panel-kicker"></div><div class="vk-panel-title"></div></div>
        <button class="vk-close-btn" type="button" aria-label="End conversation">See you</button>
      </div>
      <div class="vk-panel-body" aria-live="polite"><p class="vk-quote"></p></div>
      <div class="vk-panel-actions"></div>`;
    panel.querySelector('.vk-panel-title').textContent = name;
    panel.querySelector('.vk-panel-kicker').textContent = course.title + '  ·  ' + course.professor;
    panel.querySelector('.vk-quote').textContent = '“' + line + '”';
    panel.querySelector('.vk-close-btn').onclick = () => ui.closeActiveOverlay();
    const actions = panel.querySelector('.vk-panel-actions');
    choices.forEach(([label, action], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'vk-btn';
      button.dataset.reply = i + 1;
      button.textContent = label;
      button.onclick = action;
      actions.append(button);
    });
    actions.firstChild.focus({preventScroll:true});
    panel.scrollTop = 0;
    game.courtyard.talkTime = Math.min(7, 1 + line.length / 22);
  }

  let more = ['Can I ask something else?', () => topics('Sure, what’s on your mind?')];
  const campus = ['What’s happening on campus?', () => {
    const news = happenings[game.events.activeEvent?.id];
    const [line, directions] = news || breaks[index % breaks.length];
    const reaction = eventReactions[game.events.activeEvent?.id];
    const detail = reaction && !student.indoor ? ' ' + reaction[index % reaction.length] : '';
    show((student.indoor ? line.replace('right here','in Fred Shaw Plaza').replace('here in','in') : line) + detail, [['How do I find it?', () => show(directions, [hangout, more])], more]);
  }];
  const hangout = ['Where do you go between classes?', () => {
    const [place, detail] = breaks[(index + 1) % breaks.length];
    const rain = game.atmosphere.currentId === 'sunshower' ? 'In this rain? I’d stay under the flags by Building 2.' : place + ' ' + detail;
    show(rain, [more]);
  }];
  const lesson=student.person.lesson;
  if(lesson) {
    more=['Back to the lesson',start];
    const again=['Try the question again',quiz];
    const back=more;
    const task=lesson.subject==='photo'
      ? ['Photography assignment · '+game.photos.roll.length+' / 6',()=>game.photos.critique(ui,show,back,project)]
      : ['What should I practice?',()=>show(project,[again,back])];
    function quiz() {
      const replies=lesson.answers.map(([answer,response],i)=>[answer,()=>{
        store.recordStudentAdvice(id,i);
        show(response,[task,again,back]);
      }]);
      show(lesson.question,[...replies,['Give me a hint',()=>show(lesson.hint,[again,back])],back]);
    }
    function start() {
      const current=store.get().studentAdvice[id];
      const intro=current!==undefined ? 'Last time you said “'+lesson.answers[current][0]+'” '+lesson.answers[current][1] : hello;
      const options=[['Let me try the question',quiz],['Explain that again',()=>show(hello,[again,task])]];
      if(lesson.subject==='photo') options.unshift(task);
      else options.push(task);
      show(intro,[...options,campus]);
    }
    start();
    return;
  }
  const prof = ['What’s ' + course.professor + ' like?', () => {
    show(course.lesson, [['Any advice for that class?', () => show(course.tip, [assignment, more])], assignment, more]);
  }];
  const assignment = ['What are you working on?', () => {
    show(project, [['Want a second opinion?', ask], prof, more]);
  }];
  function ask() {
    const choice = store.get().studentAdvice[id];
    if (choice !== undefined) {
      show(course.options[choice][prior === undefined ? 1 : 2], [prof, campus, more]);
      return;
    }
    show(course.question, course.options.map(([label, reply], i) => [label, () => {
      store.recordStudentAdvice(id, i);
      show(reply, [prof, campus, more]);
    }]));
  }
  function topics(line) {
    show(line, [assignment, prof, campus, hangout]);
  }
  topics(first ? hello : prior !== undefined ? course.options[prior][2] : 'Hey, good to see you again! ' + hello);
}
