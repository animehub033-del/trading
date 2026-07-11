export type BiasOption = 'Bullish' | 'Bearish' | 'Neutral';

export interface BaseBiasRecord {
  id: string;
  bias: BiasOption;
  reasoning: string;
  invalidationPoint: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBiasRecord extends BaseBiasRecord {
  month: number;
  year: number;
}

export interface WeeklyBiasRecord extends BaseBiasRecord {
  weekNumber: number;
  year: number;
  weekStart: string;
  weekEnd: string;
}

export interface DailyBiasRecord extends BaseBiasRecord {
  date: string;
}
