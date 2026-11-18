import type { OpenAlexService, OpenAlexWork } from '../contracts';
import { CODES, OPENALEX_POOL } from '@/data/seed';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Mock OpenAlex search over a fixed pool of illustrative works. NOT connected to api.openalex.org. */
export const mockOpenAlex: OpenAlexService = {
  live: false,
  async search(query: string) {
    await wait(700);
    const terms = query.toLowerCase().replace(/["()]/g, ' ').split(/\s+|\bAND\b|\bOR\b/i).filter((t) => t && !['and', 'or', 'not', 'africa'].includes(t));
    const all: OpenAlexWork[] = OPENALEX_POOL.map((p, i) => ({
      openAlexId: `W49${String(10000000 + i * 7331)}`,
      doi: `10.0000/aep.mock.${p.year}.${i + 1}`,
      venue: p.venue,
      citedBy: p.cited,
      fields: {
        title: p.title, authors: p.authors, year: String(p.year), country: p.country, sector: CODES.INT_SECTOR[p.int],
        intervention: CODES.INT[p.int], outcome: CODES.OUT[p.out], population: p.pop, studyDesign: p.design,
      },
    }));
    if (!terms.length) return all;
    return all.filter((w) => {
      const hay = Object.values(w.fields).join(' ').toLowerCase();
      return terms.some((t) => hay.includes(t));
    });
  },
};
