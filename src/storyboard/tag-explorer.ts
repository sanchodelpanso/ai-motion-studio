import type { ShotEngine } from './api.ts';

export const TAG_COUNT = 100;
/** Conservative cadence for TubeBuddy's undocumented endpoint: 15 requests per minute. */
export const TAG_SCORE_INTERVAL_MS = 4000;

export interface TagGenerateRequest {
  engine: ShotEngine;
  model: string;
  effort?: string;
  count?: number;
}

export interface TagGeneration {
  tags: string[];
  engine: string;
  model: string;
  seconds: number;
  cost?: number;
}

export interface TagScoreRequest {
  tag: string;
  channelId: string;
  channelToken: string;
  region?: string;
  language?: string;
}

export interface TagScore {
  Tag: string;
  SearchVolume: number | null;
  Competition: number | null;
  Score: number | null;
  Volume: number | null;
  Trending: number | null;
  DateUpdated?: string;
  ScoreDescription?: string;
  WeightedScore: number | null;
  WeightedScoreRating?: string;
  WeightedCompetition: number | null;
  MedianViews: number | null;
  MedianChannelViews: number | null;
  LowestViews: number | null;
  SearchVolumeEstimate: number | null;
}

const cleanTag = (value: unknown) => typeof value === 'string'
  ? value.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
  : '';

/** Model output as unique, practical YouTube search phrases in its original order. */
export function normalizeTags(raw: unknown, limit = TAG_COUNT): string[] {
  const object = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const values = Array.isArray(object.tags) ? object.tags : [];
  const seen = new Set<string>(), tags: string[] = [];
  for (const value of values) {
    const tag = cleanTag(value);
    const key = tag.toLocaleLowerCase();
    if (tag.length < 2 || tag.length > 70 || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length === limit) break;
  }
  return tags;
}

/** The highest-ranked tags that fit YouTube's 500-character comma-separated tag field. */
export function tagsWithinLimit(tags: string[], limit = 500): string[] {
  const out: string[] = [];
  let length = 0;
  for (const tag of tags) {
    const extra = tag.length + (out.length ? 2 : 0);
    if (length + extra > limit) continue;
    out.push(tag);
    length += extra;
  }
  return out;
}

/** Where the TubeBuddy channel ID (this device) and channel token (this session only) are kept in the browser. */
export const TUBEBUDDY_CHANNEL_KEY = 'cs-motion.tubebuddy.channel';
export const TUBEBUDDY_TOKEN_KEY = 'cs-motion.tubebuddy.token';
