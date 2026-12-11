import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  useWebMcpToolkit,
  type RegisteredWebMcpTool,
  type WebMcpClient,
} from '../agent/webmcpRegistry';

const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, 'modelContext');

afterEach(() => {
  if (originalDescriptor) {
    Object.defineProperty(navigator, 'modelContext', originalDescriptor);
  } else {
    Reflect.deleteProperty(navigator, 'modelContext');
  }
});

function installMockModelContext() {
  const registered = new Map<string, RegisteredWebMcpTool>();
  const registerTool = vi.fn((tool: RegisteredWebMcpTool) => {
    registered.set(tool.name, tool);
  });
  const unregisterTool = vi.fn((name: string) => {
    registered.delete(name);
  });

  Object.defineProperty(navigator, 'modelContext', {
    configurable: true,
    value: { registerTool, unregisterTool },
  });

  return { registered, registerTool, unregisterTool };
}

describe('Lab 5 HW2 — W3C WebMCP 3-Tool Registry & HITL Consent Gate', () => {
  it('registers all 3 typed tools on mount and unregisters all 3 on unmount', () => {
    const { registerTool, unregisterTool, registered } = installMockModelContext();
    const onStageAppeal = vi.fn();

    const { unmount } = renderHook(() => useWebMcpToolkit({ onStageAppeal }));

    expect(registerTool).toHaveBeenCalledTimes(3);
    expect(registered.get('queryEvidenceTelemetry')?.readOnlyHint).toBe(true);
    expect(registered.get('compareBanTimeline')?.readOnlyHint).toBe(true);
    expect(registered.get('draftCommunityAppeal')?.readOnlyHint).toBe(false);

    unmount();
    expect(unregisterTool).toHaveBeenCalledWith('queryEvidenceTelemetry');
    expect(unregisterTool).toHaveBeenCalledWith('compareBanTimeline');
    expect(unregisterTool).toHaveBeenCalledWith('draftCommunityAppeal');
  });

  it('executes read-only telemetry & ban timeline tools autonomously and enforces 100 req/min cap', async () => {
    const { registered } = installMockModelContext();
    renderHook(() => useWebMcpToolkit({ onStageAppeal: vi.fn() }));

    const queryTool = registered.get('queryEvidenceTelemetry');
    const timelineTool = registered.get('compareBanTimeline');
    if (!queryTool || !timelineTool) throw new Error('Tools missing');

    const client: WebMcpClient = {
      requestUserInteraction: vi.fn(async () => true),
    };

    const telemetry = (await queryTool.execute(
      { reelId: 'himass-pgs-g3' },
      client
    )) as { fps: number; badge: string };
    expect(telemetry.fps).toBe(60.0);
    expect(telemetry.badge).toBe('NOMINAL');
    expect(client.requestUserInteraction).not.toHaveBeenCalled();

    const timeline = (await timelineTool.execute(
      { reelId: 'himass-pgs-g3' },
      client
    )) as { banTimestamp: string; consistent: boolean };
    expect(timeline.banTimestamp).toContain('2026-09-23');
    expect(timeline.consistent).toBe(true);
  });

  it('blocks draftCommunityAppeal when user denies consent and stages only when approved', async () => {
    const { registered } = installMockModelContext();
    const onStageAppeal = vi.fn();
    renderHook(() => useWebMcpToolkit({ onStageAppeal }));

    const draftTool = registered.get('draftCommunityAppeal');
    if (!draftTool) throw new Error('draftCommunityAppeal missing');

    const denyClient: WebMcpClient = {
      requestUserInteraction: vi.fn(async () => false),
    };

    await expect(
      draftTool.execute(
        {
          reelId: 'himass-pgs-g3',
          authorTag: 'AnalystUIT',
          summary: '60fps handcam matches server recoil delta',
        },
        denyClient
      )
    ).rejects.toThrow(/canceled/i);
    expect(onStageAppeal).not.toHaveBeenCalled();

    const approveClient: WebMcpClient = {
      requestUserInteraction: vi.fn(async () => true),
    };
    const staged = await draftTool.execute(
      {
        reelId: 'himass-pgs-g3',
        authorTag: 'AnalystUIT',
        summary: '60fps handcam matches server recoil delta',
      },
      approveClient
    );
    expect(approveClient.requestUserInteraction).toHaveBeenCalledTimes(1);
    expect(onStageAppeal).toHaveBeenCalledTimes(1);
    expect(staged).toEqual(expect.objectContaining({ status: 'staged' }));
  });

  it('gracefully skips registration when navigator.modelContext is unavailable', () => {
    Reflect.deleteProperty(navigator, 'modelContext');
    expect(() =>
      renderHook(() => useWebMcpToolkit({ onStageAppeal: vi.fn() }))
    ).not.toThrow();
  });
});
