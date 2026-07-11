import { BiasOption, DailyBiasRecord, MonthlyBiasRecord, WeeklyBiasRecord } from '../types';

const STORAGE_KEY = 'trading-journal-bias-state';

export interface BiasState {
  monthly: MonthlyBiasRecord[];
  weekly: WeeklyBiasRecord[];
  daily: DailyBiasRecord[];
}

const createDefaultState = (): BiasState => ({
  monthly: [],
  weekly: [],
  daily: [],
});

const getStoredState = (): BiasState => {
  if (typeof window === 'undefined') {
    return createDefaultState();
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return createDefaultState();
  }

  try {
    const parsed = JSON.parse(stored) as BiasState;
    return {
      monthly: parsed.monthly ?? [],
      weekly: parsed.weekly ?? [],
      daily: parsed.daily ?? [],
    };
  } catch {
    return createDefaultState();
  }
};

const saveState = (state: BiasState) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getMonthKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;

const getWeekNumber = (date: Date) => {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};

const getWeekRange = (date: Date) => {
  const monday = new Date(date);
  const day = monday.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  monday.setDate(monday.getDate() + diff);

  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  return {
    weekStart: monday.toISOString().slice(0, 10),
    weekEnd: sunday.toISOString().slice(0, 10),
  };
};

const createRecordId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const createMonthlyRecord = (date: Date, bias: BiasOption, reasoning: string, invalidationPoint: string) => ({
  id: createRecordId(),
  month: date.getMonth(),
  year: date.getFullYear(),
  bias,
  reasoning,
  invalidationPoint,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const createWeeklyRecord = (date: Date, weekNumber: number, weekYear: number, bias: BiasOption, reasoning: string, invalidationPoint: string) => {
  const { weekStart, weekEnd } = getWeekRange(date);

  return {
    id: createRecordId(),
    weekNumber,
    year: weekYear,
    weekStart,
    weekEnd,
    bias,
    reasoning,
    invalidationPoint,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

const createDailyRecord = (dateKey: string, bias: BiasOption, reasoning: string, invalidationPoint: string) => ({
  id: createRecordId(),
  date: dateKey,
  bias,
  reasoning,
  invalidationPoint,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const ensureBiasRecords = (date: Date): BiasState => {
  const state = getStoredState();
  const monthKey = getMonthKey(date);
  const weekNumber = getWeekNumber(date);
  const weekYear = date.getFullYear();
  const dateKey = formatDateKey(date);

  const monthly = state.monthly.find((record) => `${record.year}-${record.month}` === monthKey);
  const weekly = state.weekly.find((record) => record.weekNumber === weekNumber && record.year === weekYear);
  const daily = state.daily.find((record) => record.date === dateKey);

  const nextState = { ...state };

  if (!monthly) {
    nextState.monthly = [
      ...nextState.monthly,
      {
        id: createRecordId(),
        month: date.getMonth(),
        year: date.getFullYear(),
        bias: 'Neutral',
        reasoning: '',
        invalidationPoint: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  if (!weekly) {
    const { weekStart, weekEnd } = getWeekRange(date);
    nextState.weekly = [
      ...nextState.weekly,
      {
        id: createRecordId(),
        weekNumber,
        year: weekYear,
        weekStart,
        weekEnd,
        bias: 'Neutral',
        reasoning: '',
        invalidationPoint: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  if (!daily) {
    nextState.daily = [
      ...nextState.daily,
      {
        id: createRecordId(),
        date: dateKey,
        bias: 'Neutral',
        reasoning: '',
        invalidationPoint: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  saveState(nextState);
  return nextState;
};

export const upsertMonthlyBias = (date: Date, bias: BiasOption, reasoning: string, invalidationPoint: string) => {
  const state = getStoredState();
  const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
  const existing = state.monthly.find((record) => `${record.year}-${record.month}` === monthKey);

  if (existing) {
    const updated = state.monthly.map((record) =>
      record.id === existing.id
        ? { ...record, bias, reasoning, invalidationPoint, updatedAt: new Date().toISOString() }
        : record,
    );
    saveState({ ...state, monthly: updated });
    return;
  }

  saveState({
    ...state,
    monthly: [
      ...state.monthly,
      createMonthlyRecord(date, bias, reasoning, invalidationPoint),
    ],
  });
};

export const upsertWeeklyBias = (date: Date, bias: BiasOption, reasoning: string, invalidationPoint: string) => {
  const state = getStoredState();
  const weekNumber = getWeekNumber(date);
  const weekYear = date.getFullYear();
  const existing = state.weekly.find((record) => record.weekNumber === weekNumber && record.year === weekYear);

  if (existing) {
    const updated = state.weekly.map((record) =>
      record.id === existing.id
        ? { ...record, bias, reasoning, invalidationPoint, updatedAt: new Date().toISOString() }
        : record,
    );
    saveState({ ...state, weekly: updated });
    return;
  }

  saveState({
    ...state,
    weekly: [
      ...state.weekly,
      createWeeklyRecord(date, weekNumber, weekYear, bias, reasoning, invalidationPoint),
    ],
  });
};

export const upsertDailyBias = (date: Date, bias: BiasOption, reasoning: string, invalidationPoint: string) => {
  const state = getStoredState();
  const dateKey = formatDateKey(date);
  const existing = state.daily.find((record) => record.date === dateKey);

  if (existing) {
    const updated = state.daily.map((record) =>
      record.id === existing.id
        ? { ...record, bias, reasoning, invalidationPoint, updatedAt: new Date().toISOString() }
        : record,
    );
    saveState({ ...state, daily: updated });
    return;
  }

  saveState({
    ...state,
    daily: [...state.daily, createDailyRecord(dateKey, bias, reasoning, invalidationPoint)],
  });
};

export const updateMonthlyBias = (
  id: string,
  bias: BiasOption,
  reasoning: string,
  invalidationPoint: string,
) => {
  const state = getStoredState();
  const updated = state.monthly.map((record) =>
    record.id === id
      ? { ...record, bias, reasoning, invalidationPoint, updatedAt: new Date().toISOString() }
      : record,
  );
  saveState({ ...state, monthly: updated });
};

export const updateWeeklyBias = (
  id: string,
  bias: BiasOption,
  reasoning: string,
  invalidationPoint: string,
) => {
  const state = getStoredState();
  const updated = state.weekly.map((record) =>
    record.id === id
      ? { ...record, bias, reasoning, invalidationPoint, updatedAt: new Date().toISOString() }
      : record,
  );
  saveState({ ...state, weekly: updated });
};

export const updateDailyBias = (id: string, bias: BiasOption, reasoning: string, invalidationPoint: string) => {
  const state = getStoredState();
  const updated = state.daily.map((record) =>
    record.id === id
      ? { ...record, bias, reasoning, invalidationPoint, updatedAt: new Date().toISOString() }
      : record,
  );
  saveState({ ...state, daily: updated });
};

export const getBiasState = () => getStoredState();
