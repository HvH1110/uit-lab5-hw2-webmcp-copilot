import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { StagedAppeal } from '../agent/webmcpRegistry';

export interface PendingAppealRequest {
  reelId: string;
  authorTag: string;
  summary: string;
}

export interface CopilotState {
  selectedReelId: string;
  stagedAppeals: StagedAppeal[];
  pendingConsent: PendingAppealRequest | null;
}

export type CopilotAction =
  | { type: 'SELECT_REEL'; reelId: string }
  | { type: 'REQUEST_CONSENT'; payload: PendingAppealRequest }
  | { type: 'CANCEL_CONSENT' }
  | { type: 'STAGE_APPEAL'; appeal: StagedAppeal };

const initialState: CopilotState = {
  selectedReelId: 'himass-pgs-g3',
  stagedAppeals: [],
  pendingConsent: null,
};

export function copilotReducer(
  state: CopilotState,
  action: CopilotAction
): CopilotState {
  switch (action.type) {
    case 'SELECT_REEL':
      return { ...state, selectedReelId: action.reelId };
    case 'REQUEST_CONSENT':
      return { ...state, pendingConsent: action.payload };
    case 'CANCEL_CONSENT':
      return { ...state, pendingConsent: null };
    case 'STAGE_APPEAL':
      return {
        ...state,
        pendingConsent: null,
        stagedAppeals: [action.appeal, ...state.stagedAppeals],
      };
    default:
      return state;
  }
}

const CopilotStateContext = createContext<CopilotState | null>(null);
const CopilotDispatchContext = createContext<Dispatch<CopilotAction> | null>(null);

export function CopilotProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(copilotReducer, initialState);

  return (
    <CopilotStateContext.Provider value={state}>
      <CopilotDispatchContext.Provider value={dispatch}>
        {children}
      </CopilotDispatchContext.Provider>
    </CopilotStateContext.Provider>
  );
}

export function useCopilotState(): CopilotState {
  const ctx = useContext(CopilotStateContext);
  if (!ctx) throw new Error('useCopilotState must be used inside CopilotProvider');
  return ctx;
}

export function useCopilotDispatch(): Dispatch<CopilotAction> {
  const ctx = useContext(CopilotDispatchContext);
  if (!ctx) throw new Error('useCopilotDispatch must be used inside CopilotProvider');
  return ctx;
}
