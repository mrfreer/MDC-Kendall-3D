// Massive Randomized Dialogue Pools for MDC Kendall 3D:
// 1. 75+ Hilarious Authentic Miami "Bro" English, Spanglish & Spanish Student Comments
// 2. 40+ Articulate, Verified MDC Kendall, Miami Dade College & Miami History/Ecology Facts
// 3. Miami TTS Pronunciation Normalizer ("SW 104" -> "Southwest 104th", etc.)

export function normalizeMiamiSpeech(text) {
  return text
    .replace(/\bSW\s+(\d+)\s*(St|Street)\b/gi, (_, num) => `Southwest ${ordinal(num)} Street`)
    .replace(/\bSW\s+(\d+)\s*(Ave|Avenue)\b/gi, (_, num) => `Southwest ${ordinal(num)} Avenue`)
    .replace(/\bSW\s+(\d+)\s*(Pl|Place)\b/gi, (_, num) => `Southwest ${ordinal(num)} Place`)
    .replace(/\bSW\s+(\d+)(st|nd|rd|th)?\b/gi, (_, num) => `Southwest ${ordinal(num)}`)
    .replace(/\bBldg\b\.?/gi, 'Building')
    .replace(/\bRm\b\.?/gi, 'Room')
    .replace(/\bMDC\b/g, 'M D C')
    .replace(/\b305\b/g, 'three oh five')
    .replace(/\b826\b/g, 'the Palmetto');
}

function ordinal(nStr) {
  const n = Number(nStr);
  if (!Number.isFinite(n)) return nStr;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

// Fisher-Yates Shuffled Deck (guarantees zero immediate repeats across dozens of chats!)
export class ShuffledDeck {
  constructor(items) {
    this.source = items.slice();
    this.bag = [];
  }
  next() {
    if (this.bag.length === 0) {
      this.bag = this.source.slice();
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop();
  }
}

// 78+ Authentic, Hilarious Miami / MDC Kendall Student Lines (Spanish + Spanglish + "Bro" English)
export const STUDENT_CHATTER_POOL = [
  // --- MIAMI ENGLISH & SPANGLISH (Balanced humor + occasional "bro" punchlines) ---
  { lang: 'en', text: 'Bro, I drove around Lot 2 for twenty minutes like I was in NASCAR just to park a mile from Building 3.' },
  { lang: 'en', text: 'Southwest 104th Street traffic at 7:45 AM is literally a boss fight.' },
  { lang: 'en', text: 'Pero like, why is Building 2 literally Antarctica inside and the Amazon rainforest the second you step outside?' },
  { lang: 'en', text: 'Bro, it is ninety-four degrees with eighty-five percent humidity and half the campus is still wearing hoodies.' },
  { lang: 'en', text: 'Don\'t make eye contact with that Muscovy duck by the lake, bro. He pays tuition here, he is NOT moving.' },
  { lang: 'en', text: 'I swear I left my house with plenty of time, then I hit one red light on Southwest 104th and now I\'m ten minutes late.' },
  { lang: 'en', text: 'Bro, if I don\'t get a Cuban colada from Building 100 in the next three minutes my GPA is cooked.' },
  { lang: 'en', text: 'Wait, how did I enter Building 3 on the east side and somehow come out facing Building 6? That cross-shaped building is a maze!' },
  { lang: 'en', text: 'It rained for literally four minutes while the sun was shining and now the sidewalk is steaming like a sauna.' },
  { lang: 'en', text: 'Pero like, my hair lasted approximately twelve seconds outside before the Miami humidity won.' },
  { lang: 'en', text: 'Parking Garage L Level 4 has no shade, no mercy, and steering wheels hot enough to sear a steak.' },
  { lang: 'en', text: 'Did you see that white ibis just steal half a pastelito right off a bench? Zero shame, bro!' },
  { lang: 'en', text: 'Those green parakeets in the Royal Palms are louder than my professor\'s microphone.' },
  { lang: 'en', text: 'Literally the best breeze on campus is under the Building 2 breezeway. Instant five-degree drop.' },
  { lang: 'en', text: 'I brought a jacket specifically for the Building 2 library and I still regret not bringing a parka.' },
  { lang: 'en', text: 'Not gonna lie, if you cut through Fred Shaw Plaza right now the fountain mist actually hits different.' },
  { lang: 'en', text: 'My friend took the Palmetto AND Kendall Drive to get here—he deserves extra credit just for surviving.' },
  { lang: 'en', text: 'Wait, did someone just zoom past Building 8 on a neon scooter? That\'s peak 305 energy right there.' },
  { lang: 'en', text: 'Bro, I tried to share a cafecito with my study group and accidentally drank four of the tiny cups myself. I can hear colors now.' },
  { lang: 'en', text: 'Pero like, why does every single class I need end up being in Building 9 when my previous class is in Building M?' },
  { lang: 'en', text: 'Walking from Lot 2 to Building R in August honestly counts as a varsity sport.' },
  { lang: 'en', text: 'I\'m telling you, the Ducks at the Soccer Stadium run a better defense than half the league.' },
  { lang: 'en', text: 'Bro, I forgot my SharkCard in my car on the top floor of Garage L. Pray for my calves.' },
  { lang: 'en', text: 'Seriously, grab a guava and cheese pastelito before noon or they\'re all gone.' },
  { lang: 'en', text: 'I thought I saw a palm tree move—nope, just thirty green parakeets having a whole town hall meeting up there.' },
  { lang: 'en', text: 'Pero like, you haven\'t lived the Kendall experience until you sprint between drops in a 2 PM sunshower.' },
  { lang: 'en', text: 'I\'m majoring in Computer Science in Building 9, which basically means I live on espresso and Stack Overflow.' },
  { lang: 'en', text: 'That glass cantilever on Building R looks like a spaceship landed right next to the 1960s concrete buildings!' },
  { lang: 'en', text: 'Bro, never underestimate a Kendall Muscovy duck. One hissed at my backpack and I gave him the whole sidewalk.' },
  { lang: 'en', text: 'My sunglasses fogged up the instant I walked out of Building 6. Peak South Florida humidity.' },
  { lang: 'en', text: 'Let\'s study outside in Fred Shaw Plaza—just watch out for falling palm fronds and dramatic squirrels.' },
  { lang: 'en', text: 'Bro, I parked so far back in Lot 12 I think I technically parked in another zip code.' },
  { lang: 'en', text: 'Pero like, how is the Starbucks line at Building 100 always twelve people deep even at 2:17 PM on a Tuesday?' },
  { lang: 'en', text: 'Bro, my abuela packed me three croquetas in foil and honestly I\'m the richest student on campus today.' },
  { lang: 'en', text: 'If you walk out to the Environmental Center boardwalk it feels like you teleported straight into the Everglades.' },
  { lang: 'en', text: 'I pressed V for first-person and looked straight up at the Royal Palms—actual Miami postcard vibes.' },
  { lang: 'en', text: 'My car AC finally got cold right as I turned onto Southwest 104th Street into the Main Entrance. Classic Miami.' },
  { lang: 'en', text: 'Did you hear that professor by Fred Shaw Plaza? She dropped like three mind-blowing Miami history facts!' },
  { lang: 'en', text: 'Bro, I tried to identify a tree for botany class and almost called a Gumbo-Limbo a palm tree. Good thing the copper bark gave it away!' },
  { lang: 'en', text: 'Pero like, golden hour in Kendall with the pink sky and palm silhouettes is literally GTA Vice City in real life.' },

  // --- AUTHENTIC MIAMI SPANISH (CUBAN / COLOMBIAN / VENEZUELAN / CARIBBEAN) ---
  { lang: 'es', text: '¡Oye asere, qué calor hace hoy! Uno sale del Building 2 y parece que abrió la puerta de un horno.' },
  { lang: 'es', text: 'Dale, vamos pa\'l Building 100 por una colada bien cargada antes de que nos cierre la clase.' },
  { lang: 'es', text: '¿Viste el tráfico en la Southwest 104? Me tomé dos cafecitos esperando a que cambiara la luz.' },
  { lang: 'es', text: '¡Mira qué linda está la tarde en Fred Shaw Plaza! Con esta brisa ni se siente tanto el bochorno.' },
  { lang: 'es', text: 'Asere, en el Lot 2 hoy no cabía ni un alfiler. Tuve que caminar como diez cuadras bajo el sol.' },
  { lang: 'es', text: '¡Ay, cuidado con ese pato en la acera! Los patos de Kendall no se quitan ni aunque pase un carrito de golf.' },
  { lang: 'es', text: 'Chamo, el aire acondicionado de la biblioteca está tan frío que me traje suéter y todo con noventa y cuatro grados afuera.' },
  { lang: 'es', text: '¡Oye, qué bulla tienen las cotorras verdes en esas palmas reales! Parecen comadres hablando.' },
  { lang: 'es', text: 'Mi hermano, sin un cortadito y un pastelito de guayaba yo no paso el examen de Cálculo hoy.' },
  { lang: 'es', text: '¿Pero qué pasa con el clima de Miami? Llueve con sol cinco minutos y después sube un vapor del asfalto increíble.' },
  { lang: 'es', text: 'Parce, qué bacano se ve el campus al atardecer con las luces de neón y las palmeras moviéndose.' },
  { lang: 'es', text: '¡Qué bola, asere! ¿Ya encontraste todos los pájaros del campus? Me falta ver la garza en el lago del Building E.' },
  { lang: 'es', text: 'O sea, yo pensé que Building 3 era chiquito hasta que me perdí buscando el laboratorio de química.' },
  { lang: 'es', text: '¡Dale Sharks! Hoy la piscina del Aquatic Center se ve riquísima pa\' tirarse de cabeza.' },
  { lang: 'es', text: 'Mira ese flamboyán rojo encendido, ¡no hay árbol más bonito en todo Miami en el verano!' },
  { lang: 'es', text: 'Ay mi madre, dejé la calculadora en el carro en el cuarto piso del Garage L. ¡A correr se ha dicho!' },
  { lang: 'es', text: '¡Nítido! Acabo de conseguir cupo en Building R para la clase que quería, qué alivio tan grande.' },
  { lang: 'es', text: 'Oye, ¿escuchaste al profe de historia hablando de la Freedom Tower? Qué orgullo ser parte de Miami Dade College.' },
  { lang: 'es', text: '¡Qué rico huele a café cubano cuando pasas cerca del patio de Building 100!' },
  { lang: 'es', text: 'Asere, los ibis blancos caminan por la grama como si fueran dueños de Kendall entero.' },
  { lang: 'es', text: 'Pana, si vas pa\'l Environmental Center te vas a enamorar del puentecito de madera sobre el lago.' },
  { lang: 'es', text: '¡No me digas que volviste a perder la SharkCard! Corre pa\' Public Safety en el Building 5 antes de que cierren.' },
  { lang: 'es', text: 'A mí me encanta el contraste entre el concreto brutalista de los años sesenta y el cristal moderno del Building R.' },
  { lang: 'es', text: '¡Wepa! Pon Radio Kendall tres cero cinco que esa marimba con clave te sube el ánimo al instante.' },
  { lang: 'es', text: 'Chica, salí peinada de mi casa y llegué a Kendall hecha una leona por esta humedad del ochenta por ciento.' },
  { lang: 'es', text: '¡Oye! El árbol ese de corteza roja pelada se llama almácigo, o Gumbo-Limbo. ¡Parece un turista quemado en la playa!' },
  { lang: 'es', text: 'Dale bro, súbete al carrito de golf y vamos a darle la vuelta completa por Bamboo Drive.' },
  { lang: 'es', text: 'Qué tranquilidad se respira bajo la sombra de los robles vivos cuando el sol de las dos de la tarde está rajando piedras.' },
  { lang: 'es', text: '¡Mira pa\' arriba! Ahí van las gaviotas planeando con la brisa que entra desde Biscayne Bay.' },
  { lang: 'es', text: 'Asere, yo vine a estudiar dos horas en el Learning Commons y terminé hablando media hora en Fred Shaw Plaza.' },
  { lang: 'es', text: '¿Sabías que la palma Coontie que crece aquí es más vieja que los dinosaurios? Me lo contó el profe de botánica.' },
  { lang: 'es', text: '¡Qué clase de atardecer rosado! Esto parece un episodio clásico de Miami Vice en el mismísimo Kendall.' },
  { lang: 'es', text: 'Hermano, el que maneja por la Southwest 104 a las cinco de la tarde saca maestría en paciencia.' },
  { lang: 'es', text: 'Oye, en el Building M siempre hay exposiciones de arte brutales y los de The Reporter están cazando noticias.' },
  { lang: 'es', text: '¡Dale que tú puedes! Con una colada de Kendall y buena vibra se saca A en todos los finales.' },
  { lang: 'es', text: 'Mira las trinitarias fucsias en la plaza, ¡le dan un color increíble a todo el campus!' },
];

// 42+ Articulate, Verified History, Architecture, & Ecology Facts for Strolling MDC Professors (Zero Bro-Speak!)
export const PROFESSOR_FACTS_POOL = [
  // --- MDC KENDALL CAMPUS HISTORY & ARCHITECTURE ---
  { lang: 'en', text: 'Kendall Campus began offering classes in 1964 and officially opened this permanent 185-acre home—originally known as South Campus—in 1967.' },
  { lang: 'en', text: 'Look up at these monumental concrete waffle slabs: Kendall Campus was designed in the 1960s by Cuban-American architect Hilario Candela and is celebrated on the Docomomo US register of Tropical Brutalism.' },
  { lang: 'en', text: 'Architect Hilario Candela grew up in Cuba and adapted traditional shaded courtyards into Kendall\'s expansive concrete breezeways, keeping students cool without sealing them off from the outdoors.' },
  { lang: 'en', text: 'Building 2\'s famous covered breezeway spans roughly forty thousand square feet—designed as an open-air civic living room protecting students from both blazing Miami sun and sudden tropical downpours.' },
  { lang: 'en', text: 'Fred Shaw Plaza honors beloved Kendall Campus academic dean and poetry enthusiast Fred Shaw, who passed away in 1972 and is also memorialized by the annual Fred Shaw Poetry Contest.' },
  { lang: 'en', text: 'Notice how Kendall Campus keeps automobiles along the perimeter roads and outer lots, preserving the entire central academic core as a peaceful pedestrian garden.' },
  { lang: 'en', text: 'Building R, our Academic Support Center designed by Perkins and Will, pairs contemporary Floridian Modernism and Low-E solar glass with a dramatic cantilever echoing the campus\'s mid-century overhangs.' },
  { lang: 'en', text: 'Kendall Campus\'s Environmental Center safeguards a rare living fragment of Miami\'s critically endangered Pine Rockland ecosystem—less than two percent of which survives outside Everglades National Park.' },
  { lang: 'en', text: 'Building M houses The Reporter, Miami Dade College\'s award-winning student newspaper, alongside our Black Box Theatre and campus art gallery.' },
  { lang: 'en', text: 'Kendall itself was named after Henry John Broughton Kendall, an 1880s director of the Florida Land and Mortgage Company who managed tracts of pine land southwest of early Miami.' },
  { lang: 'en', text: 'The cross-shaped design of Building 3, our Science and Mathematics hall, maximizes natural daylight and cross-ventilation across every wing of laboratories.' },
  { lang: 'en', text: 'Building 6, Alfred L. McCarthy Hall, anchors our Architecture and Education programs right beside the shaded open-air courtyard known as the Talking Place.' },
  { lang: 'en', text: 'Kendall Campus\'s Landscape Technology Nursery trains students hands-on in subtropical horticulture, sustainable urban forestry, and native Florida plant conservation.' },

  // --- MIAMI DADE COLLEGE INSTITUTIONAL HISTORY ---
  { lang: 'en', text: 'Miami Dade College opened in September 1960 as Dade County Junior College on a former World War II naval air station, becoming the very first integrated junior college in the state of Florida.' },
  { lang: 'en', text: 'When Dade County Junior College welcomed its first 1,428 students in 1960, tuition was free to county residents—including seven pioneering Black students and thousands of newly arrived Cuban exiles.' },
  { lang: 'en', text: 'Within just a few years of opening in 1960, Dade County Junior College became the fastest-growing institution of higher education in the United States.' },
  { lang: 'en', text: 'Dr. Eduardo Padrón arrived in the United States as a fifteen-year-old Cuban refugee, began his career here as an economics professor, and led MDC as president from 1995 to 2019.' },
  { lang: 'en', text: 'For championing open-door higher education and immigrant opportunity, longtime MDC President Eduardo Padrón was awarded the Presidential Medal of Freedom in 2016.' },
  { lang: 'en', text: 'Today, Miami Dade College spans eight campuses across Miami-Dade County and has educated more than two million students since 1960.' },
  { lang: 'en', text: 'In 2005, Downtown Miami\'s historic 1925 Freedom Tower was donated to Miami Dade College and meticulously restored to house MDC\'s Museum of Art and Design.' },
  { lang: 'en', text: 'From 1962 to 1974, the Freedom Tower served as the Cuban Refugee Center—nicknamed El Refugio and the Ellis Island of the South—welcoming hundreds of thousands of refugees.' },
  { lang: 'en', text: 'Every November, Miami Dade College hosts the Miami Book Fair in Downtown Miami, widely recognized as one of the premier literary festivals in the nation.' },
  { lang: 'en', text: 'Miami Dade College also presents the renowned Miami Film Festival each spring, showcasing independent cinema from Ibero-America, the Caribbean, and around the world.' },
  { lang: 'en', text: 'In 2003, Miami-Dade Community College formally became Miami Dade College as it began offering four-year baccalaureate degrees in high-demand fields across South Florida.' },
  { lang: 'en', text: 'MDC\'s Honors College—with a vibrant cohort right here in Kendall\'s Building 8—regularly sends graduates to top research universities across the country.' },
  { lang: 'en', text: 'Miami Dade College also stewards the historic 1926 Tower Theater on Calle Ocho in Little Havana, one of Miami\'s oldest cultural landmarks.' },

  // --- MIAMI & SOUTH FLORIDA HISTORY & GEOGRAPHY ---
  { lang: 'en', text: 'Miami holds a unique distinction in American history: it is the only major U.S. city founded by a woman, visionary landowner Julia Tuttle, who helped incorporate the city in July 1896.' },
  { lang: 'en', text: 'After the Great Freeze of 1894–95 devastated northern Florida citrus groves, Julia Tuttle sent fresh orange blossoms to Henry Flagler—persuading him to extend the Florida East Coast Railway south to Miami.' },
  { lang: 'en', text: 'Long before European arrival, the Indigenous Tequesta people thrived along Biscayne Bay and the Miami River for over two thousand years, leaving behind the remarkable Miami Circle at Brickell Point.' },
  { lang: 'en', text: 'Ever wonder how Miami\'s streets stay so orderly? The entire county grid—including Southwest 104th Street right outside our entrance—radiates outward from Flagler Street and Miami Avenue downtown.' },
  { lang: 'en', text: 'Directly beneath our shoes lies porous Miami oolitic limestone, forming the Biscayne Aquifer—the shallow underground reservoir that supplies nearly all of Miami-Dade\'s fresh drinking water.' },
  { lang: 'en', text: 'Author and conservationist Marjory Stoneman Douglas transformed how the world viewed South Florida in 1947 by proving the Everglades was not a swamp, but a slow-moving River of Grass.' },
  { lang: 'en', text: 'Built in 1825 on Key Biscayne, the Cape Florida Lighthouse is the oldest standing structure in Miami-Dade County, guiding ships past the treacherous Florida Reef for two centuries.' },
  { lang: 'en', text: 'Miami Beach\'s famed Art Deco Historic District, built largely in the 1930s after the 1926 hurricane, preserves the largest collection of Tropical Art Deco architecture in the world.' },
  { lang: 'en', text: 'Just down the road from Kendall lies Fairchild Tropical Botanic Garden, founded in 1938 by plant explorer David Fairchild, who introduced mangos, avocados, and thousands of tropical species to Florida.' },
  { lang: 'en', text: 'South Florida is the only place in the continental United States where both American alligators and American crocodiles coexist naturally in the wild.' },

  // --- SOUTH FLORIDA BOTANY & WILDLIFE FACTS ---
  { lang: 'en', text: 'Look closely at our Cuban Royal Palms: their concrete-smooth gray trunks and flexible green crownshafts evolved to bend and shed heavy fronds cleanly during Caribbean hurricanes.' },
  { lang: 'en', text: 'The Gumbo-Limbo tree is affectionately called the tourist tree for its sunburned peeling copper-red bark—yet its resilient wood was historically prized for carving vintage carousel horses.' },
  { lang: 'en', text: 'The low Coontie palm growing near our Environmental Center is Florida\'s only native cycad—a living fossil older than the dinosaurs that rescued the rare Atala butterfly from extinction.' },
  { lang: 'en', text: 'South Florida Slash Pines depend on periodic natural fires to clear dense understory shrubs and allow their seedlings to sprout in sunlit limestone soil.' },
  { lang: 'en', text: 'Miami\'s boisterous green Monk Parakeets are native to South America; small flocks established themselves in South Florida decades ago and now build elaborate communal stick nests atop palms and light poles.' },
  { lang: 'en', text: 'Southern Live Oaks are evergreen giants whose sprawling horizontal limbs often dip down to touch the earth for support before sweeping skyward again.' },
];

// Rare 54°F Miami Cold Front Student Chatter (peak South Florida winter drama!)
export const COLD_FRONT_CHATTER_POOL = [
  { lang: 'en', text: 'Bro, it is literally fifty-four degrees outside—why did Miami Dade College not call a snow day?!' },
  { lang: 'en', text: 'I have been waiting eleven months to wear this puffer jacket and scarf on campus. Best day of the year!' },
  { lang: 'en', text: 'Watch your head walking under the oak trees—National Weather Service actually issued a Falling Iguana Advisory!' },
  { lang: 'en', text: 'Pero like, I saw two green iguanas stiff on their backs by the lake. Don\'t worry, they just thaw out once the sun hits them!' },
  { lang: 'en', text: 'Fifty-four degrees with zero humidity?! I feel like I could walk from Lot 2 to Building R twice and not even sweat.' },
  { lang: 'en', text: 'Hot cafecito from Building 100 hits ten times harder when you can actually wear a hoodie without melting.' },
  { lang: 'en', text: 'Half of Kendall Campus looks like they\'re about to climb Mount Everest right now and it\'s fifty-four degrees.' },
  { lang: 'en', text: 'Wait—Building 2 still has the AC blasting on a fifty-four degree day? Classic MDC Kendall.' },
  { lang: 'es', text: '¡Ay mi madre, cincuenta y cuatro grados en Kendall! ¡Ponte abrigo que está cayendo hielo afuera!' },
  { lang: 'es', text: 'Oye asere, ten cuidado debajo de los árboles que hoy las iguanas se quedan tiesas del frío.' },
  { lang: 'es', text: '¡Por fin pude estrenar las botas y la chaqueta de invierno! En Miami esto solo pasa dos días al año.' },
  { lang: 'es', text: 'Hoy sí provoca un cafecito bien caliente en Fred Shaw Plaza—ni una gota de humedad, qué delicia.' },
  { lang: 'es', text: '¿Cómo es posible que con este frío polar sigan dando clase en el Building 6? ¡Deberían cancelar todo!' },
  { lang: 'en', text: 'No sweat, clear blue sky, crisp breeze—this is the legendary forty-eight hours of Miami winter.' },
];

// Sudden Miami 3 PM Sunshower Chatter (huddling under covered walkways!)
export const SUNSHOWER_CHATTER_POOL = [
  { lang: 'en', text: 'It was blazing blue sky thirty seconds ago! Get under the Building 2 breezeway!' },
  { lang: 'en', text: 'Of course I left my umbrella in the trunk on Level 4 of Garage L.' },
  { lang: 'en', text: 'Shout-out to architect Hilario Candela for giving us forty thousand square feet of covered walkways!' },
  { lang: 'en', text: 'Give it five minutes—this Kendall sunshower will stop and there\'ll be a huge rainbow over the South Lakes.' },
  { lang: 'es', text: '¡Corre pa\'l techo que está cayendo un aguacero con sol y todo!' },
  { lang: 'es', text: 'Clásico de Miami: llueve cinco minutos durísimo y después sale el arcoíris.' },
  { lang: 'en', text: 'My shoes are soaked and the sun is literally still out. Only in the 305.' },
  { lang: 'es', text: 'Menos mal que aquí todos los edificios tienen pasillos techados pa\' escampar.' },
];

// Authentic Post-Covid Quiet Night-Class Kendall Chatter (after 7 PM!)
export const NIGHT_CAMPUS_CHATTER_POOL = [
  { lang: 'en', text: 'Campus gets so quiet after seven now—honestly feels like our own private park compared to the midday rush.' },
  { lang: 'en', text: 'Back before 2020, Fred Shaw Plaza and Building 2 used to stay packed until ten. Now it\'s just us night-class regulars!' },
  { lang: 'en', text: 'Half of our 6:30 PM lab came straight off a full shift on the Palmetto. Night Sharks are built different.' },
  { lang: 'en', text: 'Best part about an evening class at Kendall? Zero circling in Garage L—you can park right on Level 1.' },
  { lang: 'en', text: 'Walk past the Aquatic Center pool right now—the underwater turquoise glow against the night sky looks unreal.' },
  { lang: 'en', text: 'When the daytime crowds head home, you can actually hear the tree frogs and breeze through the royal palms.' },
  { lang: 'es', text: 'Qué tranquilo se pone Kendall de noche—parece otro campus cuando terminan las clases de la tarde.' },
  { lang: 'es', text: '¿Clase hasta las nueve y cuarto? Tranquilo, al menos ahora el parqueo está completamente vacío.' },
  { lang: 'es', text: 'Antes de la pandemia esto estaba lleno hasta las diez de la noche, ahora somos el club secreto del turno nocturno.' },
  { lang: 'en', text: 'Nothing beats stepping out of a 9 PM lecture into warm Miami night air with the lights reflecting off Building M.' },
];
