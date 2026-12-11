import { useEffect } from 'react';
import { z } from 'zod';
import { sanitizeUntrustedInput } from './sanitizePrompt';

export interface WebMcpInteractionRequest {
  type?: 'confirm';
  reason: string;
  prompt?: string;
}

export interface WebMcpClient {
  requestUserInteraction(req: WebMcpInteractionRequest): Promise<boolean>;
}

export interface RegisteredWebMcpTool {
  name: string;
  description: string;
  readOnlyHint: boolean;
  inputSchema: Record<string, unknown>;
  execute: (params: unknown, client: WebMcpClient) => Promise<unknown>;
}

export interface NavigatorModelContext {
  registerTool(tool: RegisteredWebMcpTool): void;
  unregisterTool(name: string): void;
}

export interface StagedAppeal {
  id: string;
  reelId: string;
  authorTag: string;
  summary: string;
  status: 'staged';
  stagedAt: string;
}

export interface EvidenceTelemetryRecord {
  reelId: string;
  player: 'Himass' | 'TanVuu';
  fps: number;
  verticalRecoilDeg: number;
  syncOffsetMs: number;
  banTimestamp: string;
  handcamTimestamp: string;
}

export const EVIDENCE_ARCHIVE: Record<string, EvidenceTelemetryRecord> = {
  'himass-pgs-g3': {
    reelId: 'himass-pgs-g3',
    player: 'Himass',
    fps: 60.0,
    verticalRecoilDeg: 14.2,
    syncOffsetMs: 0,
    banTimestamp: '2026-09-23T14:00:00.000Z',
    handcamTimestamp: '2026-09-23T13:58:12.000Z',
  },
  'tanvuu-q-r7': {
    reelId: 'tanvuu-q-r7',
    player: 'TanVuu',
    fps: 59.6,
    verticalRecoilDeg: 14.4,
    syncOffsetMs: 1,
    banTimestamp: '2026-09-23T14:00:00.000Z',
    handcamTimestamp: '2026-09-23T13:59:04.000Z',
  },
};

const ReelIdSchema = z.object({
  reelId: z.string().min(1),
});

export const DraftAppealSchema = z.object({
  reelId: z.string().min(1),
  authorTag: z.string().trim().min(2).max(40),
  summary: z.string().trim().min(10).max(500),
});

function getNavigatorModelContext(): NavigatorModelContext | null {
  if (typeof navigator === 'undefined') return null;
  if (!('modelContext' in navigator)) return null;
  const ctx = (navigator as Navigator & { modelContext?: NavigatorModelContext })
    .modelContext;
  return ctx ?? null;
}

export function buildWebMcpTools(deps: {
  onStageAppeal: (appeal: StagedAppeal) => void;
}): RegisteredWebMcpTool[] {
  const timelineTimestamps: number[] = [];
  const MAX_REQUESTS_PER_MINUTE = 100;

  return [
    {
      name: 'queryEvidenceTelemetry',
      description: 'Inspects fps stability, vertical recoil angle & sync offset metrics',
      readOnlyHint: true,
      inputSchema: {
        type: 'object',
        properties: { reelId: { type: 'string' } },
        required: ['reelId'],
      },
      execute: async (rawParams) => {
        const { reelId } = ReelIdSchema.parse(rawParams);
        const rec = EVIDENCE_ARCHIVE[reelId];
        if (!rec) {
          throw new Error(`Unknown reelId: ${reelId}`);
        }
        const badge =
          rec.fps >= 59.4 ? 'NOMINAL' : rec.fps >= 55 ? 'MARGINAL' : 'DESYNC';
        return {
          reelId: rec.reelId,
          player: rec.player,
          fps: rec.fps,
          verticalRecoilDeg: rec.verticalRecoilDeg,
          syncOffsetMs: rec.syncOffsetMs,
          badge,
        };
      },
    },
    {
      name: 'compareBanTimeline',
      description: 'Compares anti-cheat ban records (Sept 23, 2026) vs 60fps handcam POV',
      readOnlyHint: true,
      inputSchema: {
        type: 'object',
        properties: { reelId: { type: 'string' } },
        required: ['reelId'],
      },
      execute: async (rawParams) => {
        const now = Date.now();
        while (
          timelineTimestamps.length > 0 &&
          now - (timelineTimestamps[0] ?? 0) > 60_000
        ) {
          timelineTimestamps.shift();
        }
        if (timelineTimestamps.length >= MAX_REQUESTS_PER_MINUTE) {
          throw new Error('Rate limit exceeded: 100 req/min maximum for compareBanTimeline');
        }
        timelineTimestamps.push(now);

        const { reelId } = ReelIdSchema.parse(rawParams);
        const rec = EVIDENCE_ARCHIVE[reelId];
        if (!rec) {
          throw new Error(`Unknown reelId: ${reelId}`);
        }
        return {
          reelId: rec.reelId,
          player: rec.player,
          banTimestamp: rec.banTimestamp,
          handcamTimestamp: rec.handcamTimestamp,
          syncOffsetMs: rec.syncOffsetMs,
          consistent: rec.fps >= 59.4 && Math.abs(rec.syncOffsetMs) <= 2,
        };
      },
    },
    {
      name: 'draftCommunityAppeal',
      description: 'Stages a community appeal payload after strict Zod validation and human consent',
      readOnlyHint: false,
      inputSchema: {
        type: 'object',
        properties: {
          reelId: { type: 'string' },
          authorTag: { type: 'string' },
          summary: { type: 'string' },
        },
        required: ['reelId', 'authorTag', 'summary'],
      },
      execute: async (rawParams, client) => {
        const parsed = DraftAppealSchema.parse(rawParams);
        const check = sanitizeUntrustedInput(parsed.summary);
        if (check.flagged) {
          throw new Error(
            `Blocked untrusted input (${check.reasons.join('; ')})`
          );
        }

        const confirmed = await client.requestUserInteraction({
          type: 'confirm',
          reason: `Generate & stage community appeal for ${parsed.reelId}`,
          prompt: `Stage appeal by ${parsed.authorTag}: "${check.sanitized}"?`,
        });

        if (!confirmed) {
          throw new Error('Action canceled by user');
        }

        const staged: StagedAppeal = {
          id: `appeal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          reelId: parsed.reelId,
          authorTag: parsed.authorTag,
          summary: check.sanitized,
          status: 'staged',
          stagedAt: new Date().toISOString(),
        };
        deps.onStageAppeal(staged);
        return staged;
      },
    },
  ];
}

export function useWebMcpToolkit(deps: {
  onStageAppeal: (appeal: StagedAppeal) => void;
}) {
  const { onStageAppeal } = deps;

  useEffect(() => {
    const ctx = getNavigatorModelContext();
    if (!ctx) return undefined;

    const tools = buildWebMcpTools({ onStageAppeal });
    for (const tool of tools) {
      ctx.registerTool(tool);
    }

    return () => {
      for (const tool of tools) {
        ctx.unregisterTool(tool.name);
      }
    };
  }, [onStageAppeal]);
}
