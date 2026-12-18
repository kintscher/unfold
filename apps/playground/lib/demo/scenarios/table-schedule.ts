import { schedule, table } from '@unfold-ui/core';
import { defineScenario, textScenario, type Scenario } from '../define';

/** The Monday after today, as YYYY-MM-DD, so "Add to calendar" lands in the coming week. */
function nextMonday(from = new Date()): string {
  const d = new Date(Date.UTC(from.getFullYear(), from.getMonth(), from.getDate()));
  d.setUTCDate(d.getUTCDate() + (((8 - d.getUTCDay()) % 7) || 7));
  return d.toISOString().slice(0, 10);
}

/** Table and Schedule. Order matters (first match wins). */
export const tableScheduleScenarios: Scenario[] = [
  textScenario({
    id: 'table-atlanta',
    match: /tell me more about atlanta/i,
    text: 'Hartsfield–Jackson Atlanta has been the world’s busiest airport almost every year since 1998; the one exception was 2020, when Guangzhou briefly overtook it. Its secret is geography and a single giant hub: Delta runs its largest operation there, and most of the US population lives within a two-hour flight, so tens of millions of passengers connect without ever leaving the airport.',
  }),
  textScenario({
    id: 'table-other-airport',
    match: /tell me more about .*\((?:DXB|DFW|HND|LHR|DEN|IST|ORD|DEL|PVG)\)/i,
    text: 'Demo mode only has a scripted follow-up for **Atlanta**. Add an API key to `.env` and pick a real model to ask about any row.',
  }),
  defineScenario(table, {
    id: 'table',
    match: /busiest airports?/i,
    intro: 'Atlanta is still on top, and the ten busiest airports together handled about 855 million passengers in 2024.',
    input: {
      title: 'World’s busiest airports, 2024',
      subtitle: 'Total passengers, in millions',
      columns: [
        { label: 'Airport', type: 'text' },
        { label: 'Country', type: 'tag' },
        { label: 'Passengers', type: 'number', suffix: 'M', decimals: 1, bar: true },
        { label: 'vs 2023', type: 'delta', suffix: '%', decimals: 1 },
      ],
      rows: [
        ['Atlanta (ATL)', 'US', '108.1', '3.3'],
        ['Dubai (DXB)', 'UAE', '92.3', '6.1'],
        ['Dallas/Fort Worth (DFW)', 'US', '87.8', '7.4'],
        ['Tokyo Haneda (HND)', 'Japan', '85.9', '9.1'],
        ['London Heathrow (LHR)', 'UK', '83.9', '5.9'],
        ['Denver (DEN)', 'US', '82.4', '5.8'],
        ['Istanbul (IST)', 'Türkiye', '80.1', '5.3'],
        ['Chicago O’Hare (ORD)', 'US', '80.0', '8.3'],
        ['Delhi (DEL)', 'India', '77.8', '7.8'],
        ['Shanghai Pudong (PVG)', 'China', '76.8', '41.3'],
      ],
      sortBy: 2,
      sortDirection: 'desc',
      source: 'ACI World, 2024 world airport traffic rankings',
    },
    outro: 'Shanghai Pudong is the big mover: it climbed 11 places into the top ten as international travel to China recovered. Click a column to re-sort, or a row to ask about it.',
  }),
  defineScenario(schedule, {
    id: 'schedule',
    match: /system[- ]design interview|plan my week/i,
    intro: 'Here is a week that fits around a full-time job: short weekday evenings for the building blocks, and longer weekend sessions for full practice designs and a mock interview.',
    input: {
      title: 'System-design prep week',
      subtitle: 'Around a 9-to-5: weekday evenings and the weekend',
      startDate: nextMonday(),
      days: [
        {
          label: 'Mon',
          blocks: [{ title: 'Scaling basics', start: '19:00', end: '20:30', kind: 'Concepts', detail: 'Load balancers, caches and CDNs, and when each one pays off.' }],
        },
        {
          label: 'Tue',
          blocks: [{ title: 'Databases and sharding', start: '19:00', end: '20:30', kind: 'Concepts', detail: 'Replication, partition keys and hot spots.' }],
        },
        {
          label: 'Wed',
          blocks: [{ title: 'Design a URL shortener', start: '19:00', end: '20:30', kind: 'Practice', detail: 'IDs, redirects, a 100:1 read-heavy cache.' }],
        },
        {
          label: 'Thu',
          blocks: [{ title: 'Queues and streams', start: '19:00', end: '20:30', kind: 'Concepts', detail: 'Log-based queues, back-pressure, delivery guarantees.' }],
        },
        {
          label: 'Fri',
          blocks: [{ title: 'Estimation drills', start: '19:00', end: '19:45', kind: 'Practice', detail: 'Latency numbers and back-of-envelope QPS.' }],
        },
        {
          label: 'Sat',
          blocks: [
            { title: 'Design a news feed', start: '10:00', end: '12:00', kind: 'Practice', detail: 'Fan-out on write vs read, ranking, pagination.' },
            { title: 'Mock interview', start: '14:00', end: '15:00', kind: 'Mock', detail: '45 minutes with a peer, then 15 minutes of notes.' },
          ],
        },
        {
          label: 'Sun',
          blocks: [
            { title: 'Design a chat service', start: '10:00', end: '11:30', kind: 'Practice', detail: 'WebSockets, presence, delivery receipts, storage.' },
            { title: 'Review weak spots', start: '17:00', end: '18:00', kind: 'Concepts', detail: 'Redo the part of the mock that felt shakiest.' },
          ],
        },
      ],
      note: 'Talk out loud while you practise: the interview grades your reasoning as much as the final diagram.',
    },
    outro: 'Tick blocks off as you go, or add the week to your calendar. Want me to swap any topic for one your target company is known to ask?',
  }),
];
