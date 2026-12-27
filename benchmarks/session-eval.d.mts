interface SessionResult {
  mode: string;
  id: string;
  turns: {
    agent: string;
    task: string;
    kind: string;
    success: boolean;
    tokens: number;
    baselineTokens: number;
  }[];
}

export function evaluateSessions(): {
  encoding: string;
  passed: boolean;
  results: SessionResult[];
  totalTokens: number;
  baselineTokens: number;
};

export function passesSessionRatchet(results: SessionResult[]): boolean;
