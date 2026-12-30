// Fictional cast. Room and name keys are stable across visits.
const lessons = {
  JavaScript: {
    subject:'code',title:'JavaScript',professor:'Prof. David Freer',male:true,
    heading:'Did we reach the goal?', example:'const arrived = distance <= radius',
    project:'Try the outdoor lab in the Building 9 breezeway. Change the radius without moving and see when the game counts you as arrived.',
    hello:'Think of the ring outside this room. We measure how far you are from its center. JavaScript gives us true when that distance is less than or equal to the radius.',
    question:'The radius is 36 units. You’re exactly 36 units from the center. Has the game counted your arrival?',
    hint:'Look at the equals sign on the board. It includes the edge of the circle.',
    answers:[['Yes, the edge counts.','Exactly. The comparison includes 36.'],['No, I have to step inside.','That would be true with a strict less-than comparison. Here we include the boundary.']],
  },
  Classroom: {
    subject:'studio', title:'Design Studio', professor:'Prof. Solano', male:true,
    heading:'Drawing to scale', example:'1 cm on paper   =   1 m outside',
    project:'Sketch a shaded route from Building 6 to the library.',
    hello:'We’re drawing the plaza at one to one hundred. A centimeter on your page stands for a meter on the ground.',
    question:'The walk from the shade to the first palm measures six centimeters on the plan. How far is that outside?',
    hint:'Start in centimeters. Six times a hundred gives you six hundred centimeters. How many groups of a hundred is that?',
    answers:[['Six meters','Exactly. Now mark where you’d put the next tree so a student never has to walk more than six meters in the sun.'],['Sixty meters','That would take a sixty-centimeter line. Divide the six hundred centimeters by a hundred to get six meters.']],
  },
  ENTEC: {
    subject:'code', title:'Programming', professor:'Prof. Vega',
    heading:'Game loops', example:'distance   =   speed  ×  time',
    project:'Make the campus shuttle travel at the same speed on two phones.',
    hello:'One phone draws sixty frames every second. The other draws thirty. Watch what happens when the shuttle moves a meter each frame.',
    question:'How can we get both shuttles to the same stop at the same time?',
    hint:'Think of your speedometer. It measures distance per unit of time. Each frame only gets a fraction of a second.',
    answers:[['Move one meter each frame.','The faster phone would cover twice the distance. Multiply the speed by the seconds since the last frame.'],['Use the time between frames.','Exactly. At six meters per second, one phone moves ten centimeters per frame and the other moves twenty.']],
  },
  'Arts & Philosophy': {
    subject:'photo', title:'Photography', professor:'Prof. Kim',
    heading:'Framing a photograph', example:'Same place   /   two points of view',
    project:'Make two photographs of the same doorway tell different stories.',
    hello:'I’ve got two pictures of the same entrance. In one the doors look enormous. In the other you barely notice them.',
    question:'Where would you put the camera to make those doors tower over the viewer?',
    hint:'Imagine looking up at the top of the doors from the bottom step.',
    answers:[['Low, looking up.','Yes. Keep a person in the frame for scale. The converging edges do a lot of the work.'],['High, looking down.','That tends to make the doorway feel smaller. Try the bottom step and tilt up until the edges converge.']],
  },
  '6120': {
    subject:'speech', title:'Public Speaking', professor:'Prof. Dorsey', male:true,
    heading:'The opening line', example:'What makes the back row listen?',
    project:'Open a one-minute speech about commuting to Kendall.',
    hello:'Come up to the stage. See the very last row? That’s who we’re speaking to today.',
    question:'Which opening puts the audience right into a commuter’s morning?',
    hint:'Let the audience hear a clock ticking before you explain your subject.',
    answers:[['My topic is parking.','Clear, but abstract. Give it a clock and a consequence. Your class starts in four minutes and you’re still circling.'],['It’s 8:56. I’m on my third lap.','I can see the parking lot already. Now pause. Let the people in the back recognize themselves.']],
  },
};

const groups = {
  Gibson:[
    ['Lydia','I’m writing up a feature about students who go straight from practice to a night class.','news'],
    ['Dante','I’m checking our shot chart. I want to see if we actually shoot better from the left corner.','stats'],
    ['Simone','I’m recording how a single bounce sounds from the top row and down on the court.','music'],
    ['Enzo','I’m testing a fast shutter speed so I can catch the ball halfway through the net.','photo'],
  ],
  Classroom: [
    ['Camila','I’m drawing the shade under the flags. My ruler keeps sliding off this little desk.'],
    ['Dev','My plan has the glass pyramid in the right spot. I forgot the steps around it.'],
    ['Mila','I drew the shortcut I take when it rains. I’m trying to show where the roof ends.'],
    ['Javier','I’m measuring benches in backpack lengths until I can borrow a tape measure.'],
    ['Lucie','I’m testing whether a second row of palms would shade the whole walk.'],
    ['Hugo','I made a tiny model of this room. All the chairs keep rolling to one side.'],
    ['Aya','I’m sketching the view from the library doors back toward the plaza.'],
    ['Sebas','I traced my route to class. Apparently I take a detour just to walk under the trees.'],
  ],
  ENTEC: [
    ['Noel','I’m animating the shuttle doors. They close before the last person gets off.'],
    ['Priya','My campus map runs beautifully until I draw every parked car.'],
    ['Jonas','I’m timing my little shuttle with a stopwatch. My phone keeps going to sleep.'],
    ['Anaïs','I’m making a day and night cycle. Yesterday sunset lasted three seconds.'],
    ['Samir','I’ve got two players sharing one keyboard. They keep stealing each other’s turns.'],
    ['Lola','I’m teaching a virtual ibis to find shade when the sun comes out.'],
    ['Diego','I programmed these rolling chairs. Mine kept rolling all the way to the parking lot.'],
    ['Elaine','I’m trying to make the bus slow down gently when it reaches a stop.'],
  ],
  'Arts & Philosophy': [
    ['Sol','I’m printing two views of the gallery. One looks empty until you spot a reflection.'],
    ['Eli','I shot the sculpture through the legs of a bench. It looks like a different campus.'],
    ['Rosa','I’m comparing portraits taken before and after an evening class.'],
    ['Andrés','I’m using the plaza trusses to frame the students walking underneath.'],
    ['Talia','My photo essay follows the shadows across a single classroom wall.'],
    ['Felix','I’m trying to get a whole story into a picture of somebody’s shoes.'],
  ],
  '6120': [
    ['June','I’m timing the silence after my opening line. Two seconds feels like a year.'],
    ['Pablo','I want to open with the exact sound my car makes when it finally starts.'],
    ['Lena','I’m practicing a speech about catching the first bus to campus.'],
    ['Quinn','I’m sitting here to see what size type you can read from this row.'],
    ['Asha','I’m trying to tell a story about getting lost without listing every building.'],
    ['Mateo','I keep saying “basically.” My partner’s counting for me.'],
    ['Mae','I’m recording my introduction twice to hear where I rush.'],
    ['Rey','I’m giving a talk about students who work nights. I just finished a shift.'],
  ],
  Library: [
    ['Jade','I’m comparing two interviews about the long break between morning and night classes.','news'],
    ['Tomás','I’m checking how often my survey missed students who only come in the evening.','stats'],
    ['Sofia','I’ve got six photos of the same heron. I’m using a field guide to check the markings.','bio'],
    ['Micah','I’m editing out the air conditioner behind an interview. Headphones make it so obvious.','music'],
    ['Carmen','I’m writing a story about a note tucked into a library book.','writing'],
    ['Ravi','I’m tracing a bug that only shows up when two people reserve the same study room.','code'],
    ['Leah','I’m looking through old campus photos for a building that used to stand here.','photo'],
    ['Bruno','I’m working out the cost of printing a hundred copies of our student magazine.','business'],
    ['Esme','I’m comparing the shapes of leaves I found on the walk from the parking lot.','bio'],
    ['Owen','I’m sketching a folding stand so my laptop sits closer to eye level.','makers'],
  ],
  K422:[['Cora','I’m rehearsing our welcome for the commuter panel.','speech'],['Hector','I’m checking the projector before we show our photos.','photo'],['Dalia','I’m counting which time slots actually work for student volunteers.','stats'],['Drew','I’m preparing questions for the student government panel.','news']],
  K423:[['Nora','Our group is planning a used textbook exchange.','business'],['Emil','I’m checking our book prices against last term.','stats']],
  K424:[['Alba','I’m sketching folding signs for our club table.','studio'],['Saul','I’m testing a hinge for the display.','makers']],
  K425:[['Faye','I’m reading my short story to the workshop.','writing'],['Eric','I’m practicing how to introduce each reader.','speech']],
  R404:[['Iris','I’m preparing a pitch for a student-run repair desk.','business'],['Zane','I’m showing our prototype for the check-in screen.','code']],
  R408:[['Alina','I’m writing a guide to finding advising on your first visit.','news'],['Marco','I’m testing the directions with a few transfer students.','stats']],
  JavaScript:[
    ['Val','I’m checking whether standing right on the ring counts as finishing.'],
    ['Jon','I keep testing my code at 35, 36 and 37 units.'],
    ['Salma','I drew the radius on my map so I can see why the test passes.'],
    ['Max','My checkpoint used to trigger on the other side of the wall.'],
    ['Keisha','I’m making a finish marker that changes color when you get close.'],
    ['Omar','I’m trying to explain Math.hypot with the tiles on the floor.'],
    ['Noor','My bug was a missing equals sign. I walked the whole plaza before I saw it.'],
    ['Rafa','I’m adding a checkpoint outside the library.'],
  ],
  'AI Center':[
    ['Kira','We’re training a vision model to identify South Florida palms and birds right off campus photos.','code'],
    ['Devon','Our cybersecurity team just simulated a full network defense drill on that curved LED wall.','code'],
    ['Tessa','I’m testing a small autonomous rover for our robotics showcase next Friday.','makers'],
    ['Mateo R.','We’re using AI daylighting models to compare Hilario Candela’s overhangs against new Miami designs.','studio'],
    ['Sienna','This royal-blue donut couch is honestly the best seat on Kendall Campus between labs.','news'],
    ['Lucas','We’re hooking up live campus weather sensors to our dashboard in the right glass pod.','stats'],
  ],
  'Food Court':[
    ['Gaby','I always tell myself I’ll just grab a cafecito from La Cantina, then I smell Chick-fil-A waffle fries.','news'],
    ['Nico','Those green ceiling baffles actually keep the lunch rush surprisingly chill in here.','studio'],
    ['Carmen S.','Two pastelitos de guayaba before a 3-hour lab is basically a Kendall survival strategy.','business'],
    ['Tariq','We meet at this table every Tuesday after calculus—best AC on campus.','stats'],
    ['Elena G.','I’m editing our club flyer while waiting for my spicy chicken sandwich.','writing'],
    ['Danny','Bro, if you beat the 12:15 rush at Chick-fil-A, you already won the day.','code'],
    ['Izzy','Gaby and I split the fries every time. She gets the crispy ones.','news'],
    ['André','I promised Danny I’d help him debug his game after lunch.','code'],
  ],
  Bookstore:[
    ['Priya S.','Wait—remember to drop your backpack in the blue Bag Drop lockers before walking through the aisles!','news'],
    ['Javi','I came in for one blue Scantron and somehow left with an MDC Sharks hoodie.','business'],
    ['Lina M.','Checking whether my biology lab manual is in stock before the second week starts.','bio'],
    ['Chris','Honestly the Kendall Bookstore has the cleanest Sharks hats on any MDC campus.','studio'],
  ],
  'MDC Historical Gallery':[
    ['Elena V.','Look at the 1967 Hilario Candela blueprint—those angled concrete fins outside Building M were designed to block the harsh Miami afternoon sun naturally.','studio'],
    ['Marcus','I didn\'t realize Miami Dade College opened back in 1960 with just over a thousand students—now it\'s one of the largest colleges in the country.','news'],
    ['Gabriela','That archival issue of The Reporter in the vitrine is from Building M\'s own newsroom! Generations of Miami journalists got their start right down this hall.','writing'],
    ['Julian','The painting of Fred Shaw Memorial Plaza at golden hour really captures why everyone hangs out by the pavilion between classes.','photo'],
  ],
  'Fitness Center':[
    ['Sofia V.','Halfway through my 5K on these LifeFitness treadmills before heading over to the pool!','bio'],
    ['Elena M.','Running inside with the AC blasting beats 94 degrees and 85% humidity outside every time.','news'],
    ['Ricky G.','Two more sets on the seated cable row—I’m signing up for the Ultimate Fitness Challenge board!','stats'],
    ['Manny D.','Spotter duty between sets. Nothing beats getting a lift in right next to the basketball court.','business'],
    ['Carlos M.','Working legs on the Smith machine before Physics—don’t forget to re-rack the 45s!','code'],
    ['Diego R.','Just hit a PR on incline press. SharkFit energy is unbeatable before a 2 PM lecture.','makers'],
    ['Alex P.','Finishing bicep curls by the blue column, then grabbing a cafecito over at Building 8!','studio'],
  ],
};

export function indoorRoster(courses) {
  const rooms={};
  let index=0;
  for(const [room,rows] of Object.entries(groups)) {
    const lesson=lessons[room];
    const students=rows.map(([name,project,subject])=>{
      const course=courses[subject || lesson.subject];
      const hello=room==='Library' ? 'Hey, give me a second to save this. What’s up?' :
        lesson ? 'Hey, I’m '+name+'. We’re in '+lesson.title+' with '+lesson.professor+'.' :
        'Hi, I’m '+name+'. We’re meeting in '+room+' today.';
      return {id:'inside.'+room+'.'+name,name,course:room==='JavaScript'?{...course,title:lesson.title,professor:lesson.professor,
        lesson:'He’ll have you stand outside the ring, then change one number so you finish without moving.',
        tip:'Try one test right on the boundary. That’s where I found my mistake.'}:course,hello,project,index:index++};
    });
    const teacher=lesson && {id:room==='JavaScript'?'faculty.freer':'instructor.'+room,name:lesson.professor,index:index++,
      course:{...lesson,professor:room==='JavaScript'?'Building 6':room,options:lesson.answers},lesson,
      hello:lesson.hello,project:lesson.project};
    rooms[room]={students,teacher};
  }
  return rooms;
}
