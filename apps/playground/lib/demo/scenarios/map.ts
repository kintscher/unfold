import { map } from '@unfold-ui/core';
import { defineScenario, type Scenario } from '../define';

export const mapScenarios: Scenario[] = [
  defineScenario(map, {
    id: 'magellan',
    match: /magellan|first voyage around|circumnavigat/i,
    intro: 'Magellan’s fleet left Spain in 1519 to reach the Spice Islands by sailing west. Three years later, one ship made it home.',
    input: {
      title: 'The first voyage around the world',
      subtitle: 'Magellan and Elcano, 1519–1522',
      route: true,
      places: [
        { name: 'Sanlúcar de Barrameda', lat: 36.7761, lng: -6.3535, description: 'Five ships set sail for the Spice Islands.', time: 'Sep 1519' },
        { name: 'Tenerife', lat: 28.4672, lng: -16.2508, description: 'Last supplies before crossing the Atlantic.', time: 'Sep 1519' },
        { name: 'Rio de Janeiro', lat: -22.911, lng: -43.1729, description: 'Two weeks of rest and trade in Guanabara Bay.', time: 'Dec 1519' },
        { name: 'Puerto San Julián', lat: -49.307, lng: -67.7298, description: 'Five months of winter, a mutiny and the wreck of the Santiago.', time: 'Mar 1520' },
        { name: 'Strait of Magellan', lat: -53.1626, lng: -70.9078, description: '38 days through the strait into a calm new ocean: the Pacific.', time: 'Oct 1520' },
        { name: 'Guam', lat: 13.293, lng: 144.6611, description: 'First landfall after more than three months on the open Pacific.', time: 'Mar 1521' },
        { name: 'Mactan', lat: 10.311, lng: 124.0151, description: 'Magellan is killed fighting Lapulapu’s warriors.', time: 'Apr 1521' },
        { name: 'Tidore', lat: 0.6787, lng: 127.4006, description: 'The Spice Islands at last: the holds are filled with cloves.', time: 'Nov 1521' },
        { name: 'Cape of Good Hope', lat: -34.3581, lng: 18.4719, description: 'Elcano takes the Victoria, the last ship, around Africa.', time: 'May 1522' },
        { name: 'Sanlúcar de Barrameda', lat: 36.7761, lng: -6.3535, description: '18 survivors return, the first people to sail around the world.', time: 'Sep 1522' },
      ],
      source: 'Fundación Elkano; National Geographic; History.com',
    },
    outro: 'Of the roughly 240 to 270 men who sailed, 18 came back on the Victoria in September 1522. Magellan himself died halfway, in the Philippines.',
  }),
  defineScenario(map, {
    id: 'map',
    match: /rome/i,
    intro: "Here's a one-day walking route through Rome's classics, ordered so you never double back.",
    input: {
      title: 'A day in Rome',
      subtitle: 'Ancient Rome in the morning, the Vatican at sunset',
      route: true,
      places: [
        { name: 'Colosseum', lat: 41.8902, lng: 12.4922, description: 'Beat the queues with a pre-booked first entry.', time: '9:00' },
        { name: 'Roman Forum', lat: 41.8925, lng: 12.4853, description: 'Walk the Via Sacra through the heart of the ancient city.', time: '10:30' },
        { name: 'Pantheon', lat: 41.8986, lng: 12.4769, description: 'Nearly 1,900 years old, with the open oculus overhead.', time: '12:30' },
        { name: 'Piazza Navona', lat: 41.8992, lng: 12.4731, description: "Lunch near Bernini's Fountain of the Four Rivers.", time: '13:30' },
        { name: 'Trevi Fountain', lat: 41.9009, lng: 12.4833, description: 'Toss a coin over your shoulder to return to Rome.', time: '15:00' },
        { name: 'Spanish Steps', lat: 41.906, lng: 12.4828, description: 'Climb the 135 steps for a view over the rooftops.', time: '16:00' },
        { name: "St. Peter's Basilica", lat: 41.9022, lng: 12.4539, description: 'Arrive near sunset, when the light on the dome is best.', time: '17:30' },
      ],
      source: 'Opening times vary by season; check before you go',
    },
    outro: "It's about 8 km on foot, so save the taxi for the last stretch across the Tiber to St. Peter's.",
  }),
];
