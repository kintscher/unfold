import { choices, map, quiz, steps } from '@unfold-ui/core';
import { defineScenario, textScenario, type Scenario } from '../define';

/** Steps, Choices and Quiz: the interactive components. Order matters (first match wins). */
export const stepsChoicesQuizScenarios: Scenario[] = [
  // Score replies must come before the quiz scenarios: the score message also contains "quiz" and the quiz title.
  textScenario({
    id: 'which-first-score',
    match: /i scored.*which came first/i,
    text: 'Nice. These work because history overlaps more than it feels like it should: Oxford was already teaching before Tenochtitlan was founded, and sharks swam the oceans for some 60 million years before the first trees grew. Want another round on a different topic?',
  }),
  textScenario({
    id: 'quiz-score',
    match: /i scored/i,
    text: "Thanks for playing. Space trivia is full of surprises: Saturn overtook Jupiter on moons only recently, and Venus beats Mercury on heat despite being farther from the Sun. Want another round on a different topic?",
  }),

  // The Zürich weekend flow: each option of the Zürich choices below sends one of these prompts.
  defineScenario(map, {
    id: 'zurich-sunset',
    match: /sunset viewpoint walk in z(?:ü|u|ue)rich/i,
    intro: 'Here’s a walk from the ETH terrace down to the lake that saves the best light for last.',
    input: {
      title: 'Zürich’s viewpoints at sunset',
      subtitle: 'Five stops from the old town to the lake, about 3.5 km on foot',
      route: true,
      places: [
        { name: 'Polyterrasse', lat: 47.3761, lng: 8.5465, description: 'The ETH terrace, with the old town and the Grossmünster towers below.' },
        { name: 'Lindenhof', lat: 47.373, lng: 8.5408, description: 'A shady hilltop over the Limmat, on the site of a Roman fort.' },
        { name: 'Grossmünster', lat: 47.3701, lng: 8.5439, description: 'Climb the Karlsturm for a view over the rooftops to the lake.' },
        { name: 'Quaibrücke', lat: 47.3669, lng: 8.5431, description: 'Where the Limmat leaves the lake, with the Alps on a clear day.' },
        { name: 'Zürichhorn', lat: 47.3539, lng: 8.5522, description: 'A lakeside park looking west across the water: the sunset spot.' },
      ],
      source: 'Viewpoint locations from OpenStreetMap',
    },
    outro: 'Start about 90 minutes before sunset, which ranges from about 16:35 in December to 21:25 in June. The Polybahn funicular from Central saves you the climb to the first stop.',
  }),
  textScenario({
    id: 'zurich-food',
    match: /food and chocolate weekend in z(?:ü|u|ue)rich/i,
    text: '**Saturday:** start with Luxemburgerli at Sprüngli on Paradeplatz, then have Zürcher Geschnetzeltes with rösti at the Zeughauskeller for lunch. In the evening, share a cheese fondue in the Niederdorf.\n\n**Sunday:** take the train along the lake to the Lindt Home of Chocolate in Kilchberg, with its giant chocolate fountain and a tasting tour.\n\nOne tip: Luxemburgerli keep only a few days, so buy them last if you want to take some home.',
  }),
  textScenario({
    id: 'zurich-art',
    match: /art and old town weekend in z(?:ü|u|ue)rich/i,
    text: '**Saturday:** start at the Swiss National Museum next to the main station, then walk into the old town for the Chagall windows in the Fraumünster and the twin towers of the Grossmünster.\n\n**Sunday:** spend the morning at the Kunsthaus, one of Switzerland’s largest art museums, then walk down to the lake for lunch.',
  }),
  textScenario({
    id: 'zurich-mountains',
    match: /mountain weekend near z(?:ü|u|ue)rich/i,
    text: '**Saturday:** take the S10 from the main station up the Uetliberg, follow the Planet Trail along the ridge to Felsenegg, and ride the cable car down to Adliswil.\n\n**Sunday:** go further. The Rigi, the “Queen of the Mountains”, is about two hours away by train and cogwheel railway, with lakes in every direction on a clear day.',
  }),

  // The Lisbon weekend flow: each option of the Lisbon choices below sends one of these prompts.
  defineScenario(map, {
    id: 'lisbon-sunset',
    match: /sunset viewpoint walk in lisbon/i,
    intro: 'Here’s a walk across Lisbon’s hills that saves the best view for last.',
    input: {
      title: 'Lisbon’s miradouros at sunset',
      subtitle: 'Five viewpoints, east to west, about 3.5 km on foot',
      route: true,
      places: [
        { name: 'Miradouro da Senhora do Monte', lat: 38.7191, lng: -9.1329, description: 'The highest viewpoint in the old city, facing the castle.' },
        { name: 'Miradouro da Graça', lat: 38.7164, lng: -9.1316, description: 'Pine shade, a kiosk café and the Baixa spread out below.' },
        { name: 'Miradouro de Santa Luzia', lat: 38.7117, lng: -9.1301, description: 'Azulejo panels and a pergola over Alfama’s rooftops.' },
        { name: 'São Pedro de Alcântara', lat: 38.7155, lng: -9.144, description: 'A garden terrace looking back across to the castle.' },
        { name: 'Miradouro de Santa Catarina', lat: 38.7095, lng: -9.1477, description: 'Faces west over the river and the 25 de Abril Bridge: the sunset spot.' },
      ],
      source: 'Viewpoint locations from OpenStreetMap',
    },
    outro: 'Start about two hours before sunset, which ranges from about 17:20 in December to 21:05 in June. Tram 28 links Graça, Santa Luzia and Chiado if your legs give out.',
  }),
  textScenario({
    id: 'lisbon-food',
    match: /food and wine weekend in lisbon/i,
    text: '**Saturday:** start at Pastéis de Belém for custard tarts warm from the oven, then have lunch at the Time Out Market in Cais do Sodré. In the evening, order petiscos (small plates) and a glass of vinho verde in an Alfama tasca.\n\n**Sunday:** browse the Mercado de Campo de Ourique in the morning, then book a tasting of Douro and Alentejo wines at a wine bar in Príncipe Real.\n\nOne tip: the bread, olives and cheese a tasca puts on your table aren’t free. Send them back if you don’t want them.',
  }),
  textScenario({
    id: 'lisbon-history',
    match: /tiles and history weekend in lisbon/i,
    text: '**Saturday:** start at the National Tile Museum, set in a convent founded in 1509, then walk up through Alfama to São Jorge Castle.\n\n**Sunday:** take the tram to Belém for the Jerónimos Monastery and the Belém Tower, both UNESCO World Heritage sites built in the Age of Discovery.',
  }),
  textScenario({
    id: 'lisbon-surf',
    match: /surf weekend near lisbon/i,
    text: '**Easy option:** Carcavelos, about 25 minutes by train from Cais do Sodré, with surf schools right on the beach.\n\n**Across the river:** Costa da Caparica has miles of beach breaks and fewer crowds.\n\n**For the best waves:** Ericeira, Europe’s first World Surfing Reserve, is under an hour’s drive north.',
  }),

  defineScenario(quiz, {
    id: 'which-first',
    match: /which came first/i,
    intro: 'Five pairs. For each one, pick the thing that came first. Some of these are famously counterintuitive.',
    input: {
      title: 'Which came first?',
      questions: [
        {
          question: 'Which came first: Oxford University or the Aztec city of Tenochtitlan?',
          options: ['Tenochtitlan', 'Oxford University'],
          answer: 1,
          explanation: 'Teaching at Oxford is recorded by 1096, more than two centuries before Tenochtitlan was founded in 1325.',
        },
        {
          question: 'Which came first: Nintendo or the end of the Ottoman Empire?',
          options: ['Nintendo', 'The end of the Ottoman Empire'],
          answer: 0,
          explanation: 'Nintendo began making playing cards in Kyoto in 1889. The Ottoman sultanate was abolished in 1922.',
        },
        {
          question: 'Which came first: sharks or trees?',
          options: ['Trees', 'Sharks'],
          answer: 1,
          explanation: 'Sharks appear about 450 million years ago. The earliest trees grew about 385 million years ago.',
        },
        {
          question: 'Which came first: the fax machine or the American Civil War?',
          options: ['The fax machine', 'The Civil War'],
          answer: 0,
          explanation: 'Alexander Bain patented an early fax design in 1843, 18 years before the Civil War began in 1861.',
        },
        {
          question: 'Did Cleopatra live closer in time to the Great Pyramid or to the Moon landing?',
          options: ['The Great Pyramid', 'The Moon landing'],
          answer: 1,
          explanation: 'The Great Pyramid was built around 2560 BC, about 2,500 years before Cleopatra died in 30 BC. The Moon landing came about 2,000 years after her.',
        },
      ],
    },
    outro: 'Send me your score when you’re done.',
  }),

  defineScenario(quiz, {
    id: 'quiz',
    match: /quiz/i,
    intro: 'Here are five questions about our cosmic neighborhood. Pick an answer to see how you did.',
    input: {
      title: 'The solar system',
      questions: [
        {
          question: 'Which planet has the most confirmed moons?',
          options: ['Jupiter', 'Neptune', 'Uranus', 'Saturn'],
          answer: 3,
          explanation: 'Saturn pulled far ahead of Jupiter after waves of new discoveries in 2023 and 2025.',
        },
        {
          question: 'Which planet is the hottest?',
          options: ['Mercury', 'Venus', 'Mars', 'Jupiter'],
          answer: 1,
          explanation:
            'Venus’s thick carbon-dioxide atmosphere traps heat, keeping its surface around 465 °C, hotter than Mercury even though Mercury is closer to the Sun.',
        },
        {
          question: 'How long does sunlight take to reach Earth?',
          options: ['About 8 minutes', 'About 8 seconds', 'About 8 hours', 'About a day'],
          answer: 0,
          explanation: 'Light covers the roughly 150 million km from the Sun in about 8 minutes and 20 seconds.',
        },
        {
          question: 'Which planet spins on its side?',
          options: ['Neptune', 'Saturn', 'Uranus', 'Mars'],
          answer: 2,
          explanation: 'Uranus’s axis is tilted about 98 degrees, most likely from a giant collision early in its history.',
        },
        {
          question: 'Where is the tallest volcano in the solar system?',
          options: ['Hawaii', 'Venus', 'Jupiter’s moon Io', 'Mars'],
          answer: 3,
          explanation: 'Olympus Mons on Mars rises about 22 km, roughly two and a half times the height of Everest above sea level.',
        },
      ],
    },
    outro: 'Take your time. Each answer comes with a short explanation, and you can send me your score at the end.',
  }),

  defineScenario(steps, {
    id: 'steps',
    match: /pour.?over|brew/i,
    intro: 'Here’s a simple, reliable method for one cup with a V60-style dripper.',
    input: {
      title: 'Pour-over coffee',
      subtitle: 'One cup: 18 g coffee, 300 g water at 93–96 °C',
      steps: [
        {
          title: 'Rinse the filter',
          detail: 'Rinse the paper filter in the dripper with hot water to remove any papery taste and preheat everything. Discard the water.',
          duration: '20 s',
        },
        {
          title: 'Grind the coffee',
          detail: 'Grind 18 g of beans medium-fine, about the texture of table salt, right before brewing.',
          duration: '30 s',
        },
        {
          title: 'Let it bloom',
          detail: 'Start a timer and pour about 40 g of water to wet all the grounds. Wait while the trapped gas escapes.',
          duration: '45 s',
        },
        {
          title: 'Pour in stages',
          detail: 'Pour slowly in small circles to 180 g, pause briefly, then continue to 300 g. Avoid the filter walls.',
          duration: '1 min',
        },
        {
          title: 'Let it draw down',
          detail: 'Give the dripper a gentle swirl to level the bed and let it drain. Aim to finish around 3:00 to 3:30.',
          duration: '1.5 min',
        },
        {
          title: 'Taste and adjust',
          detail: 'Sour or thin means grind finer next time. Bitter or harsh means grind coarser.',
        },
      ],
      total: 'about 4 min',
    },
    outro: 'The bloom matters most: once the gas has escaped, the later pours extract evenly.',
  }),

  defineScenario(steps, {
    id: 'rubik',
    match: /rubik/i,
    intro: 'This is the standard beginner’s method: solve the cube layer by layer with a handful of short move sequences.',
    input: {
      title: 'Solve a Rubik’s Cube',
      subtitle: 'Notation: R = right face clockwise, R′ = counter-clockwise. U top, F front, L left, D bottom.',
      steps: [
        {
          title: 'Make the white cross',
          detail: 'Bring the four white edge pieces to the white face so each one’s second color also matches the center beside it.',
        },
        {
          title: 'Insert the white corners',
          detail: 'Turn white to the bottom. Put each white corner above its slot and repeat R U R′ U′ until it drops in, white side down.',
        },
        {
          title: 'Fill the middle layer',
          detail: 'Match a top edge without yellow to its center, then send it right with U R U′ R′ U′ F′ U F, or left with U′ L′ U L U F U′ F′.',
        },
        {
          title: 'Make the yellow cross',
          detail: 'With yellow on top, repeat F R U R′ U′ F′. The pattern goes from a dot to an L to a line to a cross.',
        },
        {
          title: 'Match the yellow edges',
          detail: 'Swap top edges with R U R′ U R U2 R′ U until every edge matches the center beside it.',
        },
        {
          title: 'Place the yellow corners',
          detail: 'Cycle the corners with U R U′ L′ U R′ U′ L until each sits in its correct spot, even if it is twisted.',
        },
        {
          title: 'Twist the last corners',
          detail: 'Hold an unsolved corner at the front right of the top and repeat R′ D′ R D until yellow faces up; turn U for the next one. The cube looks scrambled midway, so keep going.',
        },
      ],
      source: 'Beginner’s method: Rubik’s 7-step solution guide, ruwix.com',
    },
    outro: 'Learn one stage at a time. Most people need a few attempts before the last two steps click.',
  }),

  defineScenario(choices, {
    id: 'zurich',
    match: /weekend in z(?:ü|u|ue)rich/i,
    intro: 'Zürich packs a lot into a weekend: the old town, the lake and the mountains are all close. Pick a mood and I’ll plan it.',
    input: {
      question: 'What kind of Zürich weekend?',
      options: [
        { label: 'Food & chocolate', description: 'Fondue, Geschnetzeltes and Luxemburgerli', prompt: 'Plan a food and chocolate weekend in Zürich' },
        { label: 'Art & old town', description: 'Chagall windows, the Kunsthaus and the National Museum', prompt: 'Plan an art and old town weekend in Zürich' },
        { label: 'Mountains', description: 'Uetliberg and the Rigi, both a train ride away', prompt: 'Plan a mountain weekend near Zürich' },
        { label: 'Sunset viewpoints', description: 'From the ETH terrace to the lake at golden hour', prompt: 'Plan a sunset viewpoint walk in Zürich' },
      ],
    },
    outro: 'Pick one and I’ll build it.',
  }),

  defineScenario(choices, {
    id: 'lisbon',
    match: /weekend in lisbon/i,
    intro: 'Lisbon does a lot of different weekends well. Pick a mood and I’ll plan it.',
    input: {
      question: 'What kind of Lisbon weekend?',
      options: [
        { label: 'Food & wine', description: 'Custard tarts, petiscos and vinho verde', prompt: 'Plan a food and wine weekend in Lisbon' },
        { label: 'Tiles & history', description: 'Azulejos, Alfama and the Age of Discovery', prompt: 'Plan a tiles and history weekend in Lisbon' },
        { label: 'Surf', description: 'Beginner-friendly beaches a train ride away', prompt: 'Plan a surf weekend near Lisbon' },
        { label: 'Sunset viewpoints', description: 'The best miradouros, ending at golden hour', prompt: 'Plan a sunset viewpoint walk in Lisbon' },
      ],
    },
    outro: 'Pick one and I’ll build it.',
  }),

  defineScenario(choices, {
    id: 'choices',
    match: /what can you (show|do)/i,
    intro: 'Here are a few things I can show you, each built as a different kind of component.',
    input: {
      question: 'Where should we start?',
      options: [
        {
          label: 'A day in Rome',
          description: 'A walking route through the landmarks, on a live map',
          prompt: 'Plan a day of sightseeing in Rome',
        },
        {
          label: 'Solar system quiz',
          description: 'Five questions with instant feedback and a score',
          prompt: 'Quiz me on the solar system',
        },
        {
          label: 'Python vs Go vs Rust',
          description: 'A side-by-side comparison for a new backend',
          prompt: 'Compare Python, Go and Rust for a new backend service',
        },
        {
          label: 'The Burj Khalifa',
          description: 'One big number, and what it means',
          prompt: 'How tall is the Burj Khalifa?',
        },
      ],
    },
    outro: 'Pick one and I’ll build it.',
  }),
];
