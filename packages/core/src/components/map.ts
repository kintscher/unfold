import { z } from 'zod';
import { defineComponent } from '../define';

export const map = defineComponent({
  name: 'map',
  description:
    'Show 1–10 places on an interactive map, optionally connected as a route in visiting order. Use for itineraries, trip plans, "where is…" questions and sets of locations.',
  guidance:
    'Use precise coordinates in decimal degrees (4 decimals). Set route before listing places, and list places in visiting order when route is true.',
  schema: z.object({
    title: z.string().describe('Short map title, max ~6 words.'),
    subtitle: z.string().optional().describe('One line of context, e.g. "A walking day, about 9 km".'),
    route: z.boolean().optional().describe('Connect the places in order with a line (itineraries). Omit for unordered places.'),
    places: z
      .array(
        z.object({
          name: z.string().describe('Place name, e.g. "Pantheon".'),
          lat: z.number().describe('Latitude in decimal degrees, -90 to 90.'),
          lng: z.number().describe('Longitude in decimal degrees, -180 to 180.'),
          description: z.string().optional().describe('One short line on why it is worth it.'),
          time: z.string().optional().describe('Short time label such as "9:00". Only for itineraries.'),
        }),
      )
      .describe('1–10 places, in visiting order when route is true.'),
    source: z.string().optional().describe('Where the information comes from, if relevant.'),
  }),
});
