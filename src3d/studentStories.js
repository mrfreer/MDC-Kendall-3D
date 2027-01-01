import { indoorRoster } from './indoorStories.js';
// Fictional classmates and instructors. Keep save keys independent of display names.
// Each seminar has a shared decision. Classmates bring different work to it.
const courses = {
  code: {
    title: 'Programming', professor: 'Prof. Vega',
    lesson: 'She hands us a broken game on Fridays. Last week a shark kept swimming right through the scoreboard.',
    tip: 'She makes you draw one frame on paper. I finally saw I was moving the shark twice.',
    question: 'How would you teach somebody the controls?',
    options: [
      ['Let me play first.', 'I’ll give you one empty room and a ball to chase. No instructions until you ask.', 'That practice room worked. My cousin figured it out before I could explain it.'],
      ['Show me one example.', 'A little ghost player doing the first move! I can animate that.', 'I added your demo. My cousin keeps trying to beat the ghost.'],
    ],
  },
  studio: {
    title: 'Design Studio', professor: 'Prof. Solano',
    lesson: 'He had us sit outside Building 6 with tracing paper. Every fifteen minutes we outlined the shadow of the concrete fins.',
    tip: 'Bring clips for the paper. Half the class spent the first ten minutes chasing sketches across the plaza.',
    question: 'I get one more change to my courtyard model. What would you add?',
    options: [
      ['More shade over the seats.', 'I’ll try a longer overhang and check where the shadow lands.', 'Your overhang kept the model benches shaded all afternoon. I took photos every hour.'],
      ['A shortcut to the library.', 'I’ll move the planter and keep the diagonal path open.', 'We tested your library shortcut with little paper people. It cleared the bottleneck.'],
    ],
  },
  news: {
    title: 'Reporting', professor: 'Prof. Bell',
    lesson: 'She sent us out to find a story before the end of class. I came back with three parking complaints and a recipe for flan.',
    tip: 'Her trick is to wait after someone answers. The interesting part usually comes right after the pause.',
    question: 'Who would you interview for a story about the morning rush?',
    options: [
      ['The first person in Lot 2.', 'I’m setting my alarm for an hour earlier. This better be good.', 'That first driver in Lot 2? They get here early to practice trumpet in the car.'],
      ['Someone who takes the bus.', 'I could ride along and start the story at their stop.', 'I took your advice. Two students on that bus run a whole study group on the ride.'],
    ],
  },
  bio: {
    title: 'Field Biology', professor: 'Dr. Baptiste',
    lesson: 'She asked how many birds we passed on the walk to class. I said two. Then we walked back together and counted eleven.',
    tip: 'Start with one patch of grass. Every time I tried to watch the whole courtyard I missed what was right by my shoes.',
    question: 'Where should we do the next bird count?',
    options: [
      ['Watch the fountain.', 'I can sit on the bench and tally visits without getting in their way.', 'Your fountain spot was perfect. One ibis came back three times. I recognized the bent feather.'],
      ['Try the lake by the entrance.', 'Good call. I’ll take binoculars and stay back from the bank.', 'At the lake I watched a heron stand still for nine minutes. I barely made it to lab.'],
    ],
  },
  photo: {
    title: 'Photography', professor: 'Prof. Kim',
    lesson: 'We had to make twelve different pictures from the same bench. She caught me moving it about six inches.',
    tip: 'She said to look at the corners of the frame first. Saved me from turning a palm tree into somebody’s hat.',
    question: 'Which shot would you put on the wall in Building M?',
    options: [
      ['The empty plaza at sunrise.', 'I’ll get here before the carts come through. I want those long shadows.', 'I got the sunrise shot. The palm shadows look like stripes across the whole plaza.'],
      ['The crowd between classes.', 'Slow shutter, one person standing still. I know exactly where to set up.', 'Your crowd idea worked. Everybody blurred except one guy reading under an umbrella.'],
    ],
  },
  speech: {
    title: 'Public Speaking', professor: 'Prof. Dorsey',
    lesson: 'He took away my slides halfway through rehearsal. Turns out I know the speech if I stop reading it.',
    tip: 'He lets us do the first thirty seconds over. That’s the part I practice on the drive here.',
    question: 'How should I open a speech about commuting?',
    options: [
      ['Tell your worst parking story.', 'The day I followed someone to their car just so they could put a book away? Absolutely.', 'They laughed at my parking story. Somebody in the back yelled, “That was me!”'],
      ['Ask who left home before seven.', 'I’ll put my hand up first. I’m curious how many of us there are.', 'Almost the whole room raised a hand. I didn’t feel so alone on the drive in today.'],
    ],
  },
  stats: {
    title: 'Statistics', professor: 'Dr. Shah',
    lesson: 'He asked if our survey proved everyone loves coffee. We’d interviewed the entire sample in line at the bistro.',
    tip: 'Before you open a spreadsheet, he wants one sentence about who you missed. Mine was a pretty long sentence.',
    question: 'Where should we redo the survey?',
    options: [
      ['Try the library doors.', 'I’ll catch people coming out so I don’t make anyone late.', 'We tried the library. Way more tea drinkers than we expected.'],
      ['Ask at different times.', 'I’ll take the early shift if my partner gets the evening classes.', 'Your timing idea changed the whole chart. The evening crowd brought drinks from home.'],
    ],
  },
  music: {
    title: 'Music Production', professor: 'Prof. Laurent',
    lesson: 'She gave us a recorder and ten minutes to collect sounds around campus. Someone came back with a whole minute of a vending machine.',
    tip: 'She makes us listen with our eyes shut. Now I can hear the little echo under the Building 2 walkway.',
    question: 'What should I record for the start of my sound piece?',
    options: [
      ['Footsteps under the flags.', 'I’ll wait for a break between classes so the pace builds up.', 'The footsteps came out great. You can hear the moment a whole class gets out.'],
      ['Water in the fountain.', 'I’ll get close to the splashes east of Building 9 and fade into the walkway.', 'I used the fountain east of Building 9. My sister knew where I was from the first two seconds.'],
    ],
  },
  writing: {
    title: 'Creative Writing', professor: 'Prof. Peña',
    lesson: 'She asked us to write a scene without naming the place. Half the class guessed Kendall as soon as I mentioned the flags.',
    tip: 'She circles the one line she remembers the next day. Usually it’s the one I almost cut.',
    question: 'My main character finds a notebook on a bench. What’s inside?',
    options: [
      ['A map with one building missing.', 'Oh, that’s good. They’re standing right where the building should be.', 'I used your missing building. Three people asked if the map was real.'],
      ['A letter to a future student.', 'Maybe they recognize the handwriting halfway through.', 'I finished that letter. It’s from the character’s mom on her first day here.'],
    ],
  },
  makers: {
    title: 'Prototyping', professor: 'Prof. Okafor',
    lesson: 'He keeps a shelf of failed prints in the lab. My tiny chair with three and a half legs is right in the middle.',
    tip: 'He wants a cardboard version before we use the printer. I can ruin five cardboard ones in the time it takes to print one.',
    question: 'We get one last print in Building N. What should we make?',
    options: [
      ['A clip for loose charger cords.', 'I can test that on my backpack before I leave.', 'Your cable clip survived a week in my bag. Now my whole table wants one.'],
      ['A folding phone stand.', 'I’ll angle it so I can see the screen over a textbook.', 'I tried the stand in the library. It folds flat enough to use as a bookmark.'],
    ],
  },
  business: {
    title: 'Entrepreneurship', professor: 'Prof. Ruiz',
    lesson: 'She gave us two minutes to pitch a business to somebody walking to class. My first customer kept walking.',
    tip: 'She made me cut the pitch down to one question. Now people actually stop to answer.',
    question: 'What would get you to stop at a student pop-up?',
    options: [
      ['A place to swap textbooks.', 'I’ll start a shelf by course number. Nobody remembers those long titles.', 'We tried your swap shelf. The first book went to somebody in my old lab section.'],
      ['A bike repair table.', 'I know somebody with a portable pump. We could start small.', 'We set up the bike table. A skateboarder ended up teaching us how to change a wheel.'],
    ],
  },
};

// Order mirrors the seven tables, three groups, then three walking routes.
const roster = [
  ['ines','Inés','code','I’ve been chasing the same bug since breakfast.','I’m building a map for new students. Every time you get to Building 9 it congratulates you twice.'],
  ['malik','Malik','studio','Careful with the page. That ink takes forever to dry.','I’m sketching the view from this table. The umbrella pole keeps splitting my drawing in half.'],
  ['ari','Ari','news','We’re trying to settle on a headline. Got a second?','My assignment is a profile of a commuter. My first draft somehow turned into a review of the Turnpike.'],
  ['nico','Nico','speech','I’m practicing a speech on these two. They’ve heard it four times.','I’ve got three minutes to explain why the drive here feels longer on exam days. My intro alone takes two.'],
  ['celia','Celia','photo','We’re picking prints for critique. Nobody agrees.','I’m shooting the same corner of the plaza every hour. By noon the whole place changes color.'],
  ['maya','Maya','bio','Hey, can you still see that ibis from over there?','I’m drawing a little map of where the birds go when the tables fill up. They seem to know our schedule.'],
  ['leo','Leo','stats','We’re arguing about our survey results. In a friendly way.','We got forty answers in ten minutes. I thought we were done until I looked at where we’d been standing.'],
  ['dani','Dani','writing','Pull up a chair. We’re trading story ideas.','I need a mystery that fits on one page. So far I’ve used half the page describing somebody’s backpack.'],
  ['andre','André','music','Give me a sec to save this recording. Okay, what’s up?','I’m cutting together a minute of campus sounds. There’s a golf cart in every single take.'],
  ['luz','Luz','makers','My sketchbook’s falling apart. It’s basically a folder now.','I’m designing something you can carry in a pocket. My first model barely fit in the glove box.'],
  ['tess','Tess','business','We just pitched each other our worst business ideas.','Mine was a service that remembers where you parked. My friend pointed out I could just take a picture.'],
  ['joel','Joel','code','We’re comparing final projects. Mine’s still a little rough.','I made a game where you rescue a lost backpack before your next class. My best time is embarrassingly slow.'],
  ['yara','Yara','photo','Want to help me pick a shot?','I’m editing a series about people waiting. The best one is a guy holding a door for somebody way too far away.'],
  ['ben','Ben','stats','I’ve got blue ink all over my hand from this graph.','I’m tracking what people drink before class. My partner put melted ice in its own category.'],
  ['zuri','Zuri','speech','You caught us rehearsing. I could use a fresh audience.','I want to talk about students who go straight from class to work. My uniform’s in my bag right now.'],
  ['vale','Vale','studio','We’re looking at the stage from every angle.','I’m making a scale model of Fred Shaw Plaza. The benches were easy. Those white trusses took my whole weekend.'],
  ['omar','Omar','music','We’re figuring out where the sound carries in this plaza.','I recorded a clap by the stage and another under the walkway. You’d swear they were in different cities.'],
  ['nina','Nina','news','Hey! We’re looking for someone with a good first-day story.','I’m writing about getting lost. My first morning I went to the right room number on the wrong campus.'],
  ['ramon','Ramón','makers','We’re planning our next trip to the lab.','Our group is working on hinges. I’ve started opening every door really slowly to see how it works.'],
  ['bea','Bea','bio','See that patch of shade? We’ve been watching it for a while.','We’re comparing how often birds visit the shady side of the plaza. I’ve learned I also prefer the shady side.'],
  ['jules','Jules','writing','We’re swapping first lines before workshop.','Mine starts with a student missing the last bus. I keep changing what they find on the walk back.'],
  ['rafa','Rafa','business','Hey, we’re getting ideas for a pop-up.','We have to design a business that fits on one folding table. My partner has already claimed half of it.'],
  ['imani','Imani','code','I’ve got a minute before lab. What’s up?','I’m working on a co-op puzzle. My little brother found a way to win without the second player.'],
  ['alex','Alex','photo','I’m on my way to critique. Wish me luck.','I took portraits of students with whatever they keep in their trunks. Somebody had a full drum kit.'],
  ['ren','Ren','studio','Hey! I’m taking the long way to studio today.','I’m counting how many steps you can take under cover before getting wet. The gap by the plaza is tricky.'],
  ['lina','Lina','music','I’m headed to a listening session. Walk with me after?','I need a sound that says class just ended. I’ve got a recording of thirty laptop lids closing at once.'],
  ['dion','Dion','news','I’m between interviews. You’ve got good timing.','I’m writing about where students go during a three-hour gap. One person goes home to walk their dog.'],
  ['alma','Alma','writing','Hey, I’m trying to remember a line before I lose it.','We’re writing a story that happens entirely under these flags. Nobody’s allowed to leave until the last sentence.'],
  ['kai','Kai','makers','I’m on my way to pick up a print. Fingers crossed.','I made a tiny version of the plaza stage. Getting the roof to stay up was a whole project by itself.'],
  ['sasha','Sasha','bio','Hey! I was just checking the trees for nests.','I’m learning bird calls. I got one stuck in my head during a quiz and couldn’t remember which bird it was.'],
  ['luis','Luis','business','I’ve got a pitch in a few minutes. Want the short version?','I want to help commuters trade things they forgot at home. I’ve borrowed three different chargers this week.'],
  ['nia','Nia','stats','Hey! I’m timing my walk between buildings.','I’m comparing the fastest route with the one people actually take. Turns out a little shade is worth a lot of extra steps.'],
  ['mari','Mari','speech','I was practicing out loud again, wasn’t I?','My speech is about the things we keep in our cars. I brought a spare pair of shoes as a visual aid.'],
];

export const classmates = roster.map(([key, name, subject, hello, project], index) => ({
  id: 'courtyard.' + key, name, course: courses[subject], hello, project, index,
}));
export const indoorPeople = indoorRoster(courses);
const indoorCast = Object.values(indoorPeople).flatMap(({students,teacher})=>
  teacher ? [...students,teacher] : students);
export const classmatesById = new Map([...classmates,...indoorCast].map(person => [person.id, person]));

