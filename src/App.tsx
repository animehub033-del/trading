import { useEffect, useMemo, useRef, useState } from 'react';
import { BiasSelector } from './components/BiasSelector';
import { Card } from './components/Card';
import { useMouseGlow } from './hooks/useMouseGlow';
import {
  ensureBiasRecords,
  getBiasState,
  upsertDailyBias,
  upsertMonthlyBias,
  upsertWeeklyBias,
  type BiasState,
} from './lib/biasStore';
import type { BiasOption } from './types';

const biasOptions: BiasOption[] = ['Bullish', 'Bearish', 'Neutral'];
const assetOptions = ['EUR/USD', 'BTC/USD', 'AAPL', 'Gold', 'US500', 'EUR/JPY'];
const timeframeOptions = ['5m', '15m', '1h', '4h', 'Daily', 'Weekly'];
const setupOptions = ['Breakout', 'Pullback', 'Trend Continuation', 'Reversal', 'Range', 'Custom'];
const confirmationTriggerOptions = ['Market Structure Shift', 'BOS', 'CHOCH', 'FVG Fill', 'Volume Confirmation', 'VWAP', 'Liquidity Sweep', 'Displacement Candle', 'Other'];
const directionOptions = ['Long', 'Short', 'Neutral'];
const tradeStatusOptions = ['Open', 'TP', 'SL', 'BE', 'Manual Exit'];
const managementActionOptions = ['Moved Stop', 'Partial Exit', 'Added Position', 'Reduced Position', 'Manual Close', 'Other'];
const emotionOptions = ['Confident', 'Patient', 'Fear', 'Greed', 'FOMO', 'Overtrading', 'Discipline', 'Hesitation', 'Custom'];

const isRecordComplete = (bias: BiasOption | undefined) => Boolean(bias && bias !== 'Neutral');

const formatDate = (value: string | Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en', options).format(new Date(value));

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
    start: monday,
    end: sunday,
  };
};

const App = () => {
  const [today, setToday] = useState(() => new Date());
  const [records, setRecords] = useState<BiasState>(() => getBiasState());
  const lastPeriodKeyRef = useRef<string | null>(null);
  const [monthlyDraft, setMonthlyDraft] = useState<BiasOption>('Neutral');
  const [monthlyReasoning, setMonthlyReasoning] = useState('');
  const [monthlyInvalidation, setMonthlyInvalidation] = useState('');
  const [weeklyDraft, setWeeklyDraft] = useState<BiasOption>('Neutral');
  const [weeklyReasoning, setWeeklyReasoning] = useState('');
  const [weeklyInvalidation, setWeeklyInvalidation] = useState('');
  const [dailyDraft, setDailyDraft] = useState<BiasOption>('Neutral');
  const [dailyReasoning, setDailyReasoning] = useState('');
  const [dailyInvalidation, setDailyInvalidation] = useState('');
  const [monthlyEditing, setMonthlyEditing] = useState(false);
  const [weeklyEditing, setWeeklyEditing] = useState(false);
  const [dailyEditing, setDailyEditing] = useState(false);
  const [activePage, setActivePage] = useState<'dashboard' | 'market-bias'>('market-bias');
  const [hasRedirectedAfterCompletion, setHasRedirectedAfterCompletion] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const previousCompletedCountRef = useRef<number | null>(null);
  const [showDashboardTooltip, setShowDashboardTooltip] = useState(false);
  const [asset, setAsset] = useState(assetOptions[0]);
  const [customAsset, setCustomAsset] = useState('');
  const [timeframe, setTimeframe] = useState(timeframeOptions[0]);
  const [tradeTime, setTradeTime] = useState('');
  const [setup, setSetup] = useState(setupOptions[0]);
  const [customSetup, setCustomSetup] = useState('');
  const [direction, setDirection] = useState(directionOptions[0]);
  const [entryPrice, setEntryPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [lotSize, setLotSize] = useState('');
  const [riskPercent, setRiskPercent] = useState('');
  const [plannedRR, setPlannedRR] = useState('');
  const [tradeStatus, setTradeStatus] = useState(tradeStatusOptions[0]);
  const [percentageCaptured, setPercentageCaptured] = useState('');
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([]);
  const [selectedActions, setSelectedActions] = useState<string[]>([]);
  const [executionNotes, setExecutionNotes] = useState('');
  const [duration, setDuration] = useState('');
  const [profitLoss, setProfitLoss] = useState('');
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [customEmotion, setCustomEmotion] = useState('');
  const [reflection, setReflection] = useState('');
  const { glowStyle: progressGlowStyle, handleMouseMove: handleProgressMouseMove, handleMouseLeave: handleProgressMouseLeave } = useMouseGlow();

  const monthLabel = useMemo(
    () => formatDate(today, { month: 'long', year: 'numeric' }),
    [today],
  );

  const fullDateLabel = useMemo(
    () => formatDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    [today],
  );

  const weeklyRange = useMemo(() => getWeekRange(today), [today]);
  const currentWeekLabel = useMemo(
    () => `${getWeekNumber(today)} · ${formatDate(weeklyRange.start, { day: 'numeric', month: 'short' })} - ${formatDate(weeklyRange.end, { day: 'numeric', month: 'short' })}`,
    [today, weeklyRange.end, weeklyRange.start],
  );

  const monthlyRecord = records.monthly.find(
    (record) => record.month === today.getMonth() && record.year === today.getFullYear(),
  );
  const weeklyRecord = records.weekly.find(
    (record) => record.weekNumber === getWeekNumber(today) && record.year === today.getFullYear(),
  );
  const dailyRecord = records.daily.find((record) => record.date === today.toISOString().slice(0, 10));

  const completedCount = useMemo(() => {
    const monthly = isRecordComplete(monthlyRecord?.bias) ? 1 : 0;
    const weekly = isRecordComplete(weeklyRecord?.bias) ? 1 : 0;
    const daily = isRecordComplete(dailyRecord?.bias) ? 1 : 0;
    return monthly + weekly + daily;
  }, [dailyRecord?.bias, monthlyRecord?.bias, weeklyRecord?.bias]);

  const progressPercentage = useMemo(() => Math.round((completedCount / 3) * 100), [completedCount]);
  const isFullyComplete = completedCount === 3;

  useEffect(() => {
    const interval = window.setInterval(() => {
      setToday((current) => {
        const next = new Date();
        return current.getDate() === next.getDate() && current.getMonth() === next.getMonth() && current.getFullYear() === next.getFullYear()
          ? current
          : next;
      });
    }, 60000);

    return () => window.clearInterval(interval);
  }, []);

  const currentPeriodKey = useMemo(() => `${today.getFullYear()}-${today.getMonth()}-${getWeekNumber(today)}-${today.toISOString().slice(0, 10)}`, [today]);

  useEffect(() => {
    if (!lastPeriodKeyRef.current) {
      lastPeriodKeyRef.current = currentPeriodKey;
      setRecords(getBiasState());
      return;
    }

    if (lastPeriodKeyRef.current !== currentPeriodKey) {
      const initialized = ensureBiasRecords(today);
      setRecords(initialized);
      lastPeriodKeyRef.current = currentPeriodKey;
    }
  }, [currentPeriodKey, today]);

  useEffect(() => {
    if (previousCompletedCountRef.current === null) {
      previousCompletedCountRef.current = completedCount;
      return;
    }

    const justReachedCompletion = completedCount === 3 && previousCompletedCountRef.current < 3;

    if (!justReachedCompletion || hasRedirectedAfterCompletion || activePage !== 'market-bias') {
      previousCompletedCountRef.current = completedCount;
      return;
    }

    setIsTransitioning(true);
    const timer = window.setTimeout(() => {
      setActivePage('dashboard');
      setHasRedirectedAfterCompletion(true);
      setIsTransitioning(false);
    }, 1300);

    previousCompletedCountRef.current = completedCount;
    return () => window.clearTimeout(timer);
  }, [activePage, completedCount, hasRedirectedAfterCompletion]);

  useEffect(() => {
    if (monthlyRecord) {
      setMonthlyDraft(monthlyRecord.bias);
      setMonthlyReasoning(monthlyRecord.reasoning ?? '');
      setMonthlyInvalidation(monthlyRecord.invalidationPoint ?? '');
    }
  }, [monthlyRecord?.id, monthlyRecord?.bias, monthlyRecord?.reasoning, monthlyRecord?.invalidationPoint]);

  useEffect(() => {
    if (weeklyRecord) {
      setWeeklyDraft(weeklyRecord.bias);
      setWeeklyReasoning(weeklyRecord.reasoning ?? '');
      setWeeklyInvalidation(weeklyRecord.invalidationPoint ?? '');
    }
  }, [weeklyRecord?.id, weeklyRecord?.bias, weeklyRecord?.reasoning, weeklyRecord?.invalidationPoint]);

  useEffect(() => {
    if (dailyRecord) {
      setDailyDraft(dailyRecord.bias);
      setDailyReasoning(dailyRecord.reasoning ?? '');
      setDailyInvalidation(dailyRecord.invalidationPoint ?? '');
    }
  }, [dailyRecord?.id, dailyRecord?.bias, dailyRecord?.reasoning, dailyRecord?.invalidationPoint]);

  useEffect(() => {
    if (!monthlyRecord) {
      return;
    }

    const isNewRecord =
      monthlyRecord.bias === 'Neutral' &&
      !monthlyRecord.reasoning?.trim() &&
      !monthlyRecord.invalidationPoint?.trim() &&
      monthlyRecord.createdAt === monthlyRecord.updatedAt;

    setMonthlyEditing(isNewRecord);
  }, [monthlyRecord?.id, monthlyRecord?.bias, monthlyRecord?.reasoning, monthlyRecord?.invalidationPoint, monthlyRecord?.createdAt, monthlyRecord?.updatedAt]);

  useEffect(() => {
    if (!weeklyRecord) {
      return;
    }

    const isNewRecord =
      weeklyRecord.bias === 'Neutral' &&
      !weeklyRecord.reasoning?.trim() &&
      !weeklyRecord.invalidationPoint?.trim() &&
      weeklyRecord.createdAt === weeklyRecord.updatedAt;

    setWeeklyEditing(isNewRecord);
  }, [weeklyRecord?.id, weeklyRecord?.bias, weeklyRecord?.reasoning, weeklyRecord?.invalidationPoint, weeklyRecord?.createdAt, weeklyRecord?.updatedAt]);

  useEffect(() => {
    if (!dailyRecord) {
      return;
    }

    const isNewRecord =
      dailyRecord.bias === 'Neutral' &&
      !dailyRecord.reasoning?.trim() &&
      !dailyRecord.invalidationPoint?.trim() &&
      dailyRecord.createdAt === dailyRecord.updatedAt;

    setDailyEditing(isNewRecord);
  }, [dailyRecord?.id, dailyRecord?.bias, dailyRecord?.reasoning, dailyRecord?.invalidationPoint, dailyRecord?.createdAt, dailyRecord?.updatedAt]);

  const persistMonthly = (nextBias: BiasOption, reasoning: string, invalidation: string) => {
    if (!monthlyRecord) {
      return;
    }
    upsertMonthlyBias(today, nextBias, reasoning, invalidation);
    setRecords(getBiasState());
    setMonthlyEditing(false);
  };

  const persistWeekly = (nextBias: BiasOption, reasoning: string, invalidation: string) => {
    if (!weeklyRecord) {
      return;
    }
    upsertWeeklyBias(today, nextBias, reasoning, invalidation);
    setRecords(getBiasState());
    setWeeklyEditing(false);
  };

  const persistDaily = (nextBias: BiasOption, reasoning: string, invalidation: string) => {
    if (!dailyRecord) {
      return;
    }
    upsertDailyBias(today, nextBias, reasoning, invalidation);
    setRecords(getBiasState());
    setDailyEditing(false);
  };

  const handleMonthlyBiasChange = (nextBias: BiasOption) => {
    if (!monthlyEditing) {
      return;
    }
    setMonthlyDraft(nextBias);
  };

  const handleMonthlyReasoningChange = (value: string) => {
    setMonthlyReasoning(value);
  };

  const handleMonthlyReasoningBlur = () => {
    // Save is triggered explicitly via the Save button.
  };

  const handleMonthlyInvalidationChange = (value: string) => {
    setMonthlyInvalidation(value);
  };

  const handleMonthlyInvalidationBlur = () => {
    // Save is triggered explicitly via the Save button.
  };

  const handleWeeklyBiasChange = (nextBias: BiasOption) => {
    if (!weeklyEditing) {
      return;
    }
    setWeeklyDraft(nextBias);
  };

  const handleWeeklyReasoningChange = (value: string) => {
    setWeeklyReasoning(value);
  };

  const handleWeeklyReasoningBlur = () => {
    // Save is triggered explicitly via the Save button.
  };

  const handleWeeklyInvalidationChange = (value: string) => {
    setWeeklyInvalidation(value);
  };

  const handleWeeklyInvalidationBlur = () => {
    // Save is triggered explicitly via the Save button.
  };

  const handleDailyBiasChange = (nextBias: BiasOption) => {
    if (!dailyEditing) {
      return;
    }
    setDailyDraft(nextBias);
  };

  const handleDailyReasoningChange = (value: string) => {
    setDailyReasoning(value);
  };

  const handleDailyReasoningBlur = () => {
    // Save is triggered explicitly via the Save button.
  };

  const handleDailyInvalidationChange = (value: string) => {
    setDailyInvalidation(value);
  };

  const handleDailyInvalidationBlur = () => {
    // Save is triggered explicitly via the Save button.
  };

  const handleNavigate = (itemId: 'dashboard' | 'market-bias') => {
    if (itemId === 'dashboard' && !isFullyComplete) {
      setShowDashboardTooltip(true);
      return;
    }

    setActivePage(itemId);
  };

  const readOnlyBias = (label: string, bias: BiasOption | undefined) => (
    <div className="dashboard-bias-item">
      <span>{label}</span>
      <strong>{bias ?? 'Neutral'}</strong>
    </div>
  );

  const handleEmotionToggle = (emotion: string) => {
    setSelectedEmotions((current) =>
      current.includes(emotion)
        ? current.filter((item) => item !== emotion)
        : [...current, emotion],
    );
  };

  const handleTriggerToggle = (trigger: string) => {
    setSelectedTriggers((current) =>
      current.includes(trigger)
        ? current.filter((item) => item !== trigger)
        : [...current, trigger],
    );
  };

  const handleActionToggle = (action: string) => {
    setSelectedActions((current) =>
      current.includes(action)
        ? current.filter((item) => item !== action)
        : [...current, action],
    );
  };

  useEffect(() => {
    if (!showDashboardTooltip) {
      return;
    }

    const timer = window.setTimeout(() => {
      setShowDashboardTooltip(false);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [showDashboardTooltip]);

  return (
    <div className="app-shell">
      {activePage === 'dashboard' ? (
        <div className="dashboard-page">
          <header className="top-nav">
            <div className="brand-block">
              <span className="brand-mark" />
              <span className="brand-name">Trading Journal</span>
            </div>
            <div className="top-nav__actions">
              <div className="nav-pill-wrap">
                {showDashboardTooltip ? (
                  <div className="nav-tooltip" role="status" aria-live="polite">
                    Complete your Market Bias before entering the Dashboard.
                  </div>
                ) : null}
                <button type="button" className={`nav-pill${isFullyComplete ? ' is-active' : ''}${!isFullyComplete ? ' is-disabled' : ''}`} onClick={() => handleNavigate('dashboard')}>
                  Dashboard
                </button>
              </div>
              <button type="button" className="nav-pill" onClick={() => handleNavigate('market-bias')}>
                Market Bias
              </button>
            </div>
          </header>

          <main className="page-content dashboard-content">
            <section className="page-header dashboard-header">
              <div>
                <p className="eyebrow">Trade execution</p>
                <h1>Dashboard</h1>
                <p className="page-description">Record a single trade with precision and keep your bias context alive while you journal execution details.</p>
              </div>
              <div className="dashboard-summary-panel">
                <div className="summary-block">
                  <span className="meta-label">Session</span>
                  <p>{fullDateLabel}</p>
                </div>
                <div className="summary-block">
                  <span className="meta-label">Month</span>
                  <p>{monthLabel}</p>
                </div>
                <div className="summary-block">
                  <span className="meta-label">Week</span>
                  <p>{currentWeekLabel}</p>
                </div>
              </div>
            </section>

            <section className="dashboard-grid">
              <Card title="Bias Context" subtitle="Market framework" meta="Bias snapshot">
                <div className="dashboard-bias-panel">
                  {readOnlyBias('Monthly', monthlyRecord?.bias)}
                  {readOnlyBias('Weekly', weeklyRecord?.bias)}
                  {readOnlyBias('Daily', dailyRecord?.bias)}
                </div>

                <div className="dashboard-field-grid">
                  <div className="field-block">
                    <span className="field-label">Asset</span>
                    <select className="field-input" value={asset} onChange={(event) => setAsset(event.target.value)}>
                      {assetOptions.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {asset === 'Custom' ? (
                      <input className="field-input" placeholder="Custom asset" value={customAsset} onChange={(event) => setCustomAsset(event.target.value)} />
                    ) : null}
                  </div>

                  <div className="field-block">
                    <span className="field-label">Timeframe</span>
                    <select className="field-input" value={timeframe} onChange={(event) => setTimeframe(event.target.value)}>
                      {timeframeOptions.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field-block">
                    <span className="field-label">Direction</span>
                    <div className="segment-group">
                      {directionOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={`segment-button${direction === option ? ' active' : ''}`}
                          aria-pressed={direction === option}
                          onClick={() => setDirection(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-block">
                    <span className="field-label">Setup</span>
                    <div className="segment-group">
                      {setupOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={`segment-button${setup === option ? ' active' : ''}`}
                          aria-pressed={setup === option}
                          onClick={() => setSetup(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                    {setup === 'Custom' ? (
                      <input className="field-input" placeholder="Custom setup" value={customSetup} onChange={(event) => setCustomSetup(event.target.value)} />
                    ) : null}
                  </div>
                </div>
              </Card>

              <Card title="Trade Planning" subtitle="Position plan" meta="Entry, risk, triggers">
                <div className="dashboard-field-grid dashboard-field-grid--stacked">
                  <div className="field-block compact">
                    <span className="field-label">Entry Price</span>
                    <input className="field-input" value={entryPrice} onChange={(event) => setEntryPrice(event.target.value)} placeholder="e.g. 1.1840" />
                  </div>
                  <div className="field-block compact">
                    <span className="field-label">Stop Loss</span>
                    <input className="field-input" value={stopLoss} onChange={(event) => setStopLoss(event.target.value)} placeholder="e.g. 1.1800" />
                  </div>
                  <div className="field-block compact">
                    <span className="field-label">Take Profit</span>
                    <input className="field-input" value={takeProfit} onChange={(event) => setTakeProfit(event.target.value)} placeholder="e.g. 1.1900" />
                  </div>
                  <div className="field-block compact">
                    <span className="field-label">Lot Size</span>
                    <input className="field-input" value={lotSize} onChange={(event) => setLotSize(event.target.value)} placeholder="e.g. 0.25" />
                  </div>
                  <div className="field-block compact">
                    <span className="field-label">Risk %</span>
                    <input className="field-input" value={riskPercent} onChange={(event) => setRiskPercent(event.target.value)} placeholder="e.g. 1.0" />
                  </div>
                  <div className="field-block compact">
                    <span className="field-label">Target R:R</span>
                    <input className="field-input" value={plannedRR} onChange={(event) => setPlannedRR(event.target.value)} placeholder="e.g. 1.5" />
                  </div>
                </div>

                <div className="field-block">
                  <span className="field-label">Confirmation Triggers</span>
                  <div className="chip-group">
                    {confirmationTriggerOptions.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={`chip-button${selectedTriggers.includes(option) ? ' active' : ''}`}
                        onClick={() => handleTriggerToggle(option)}
                        aria-pressed={selectedTriggers.includes(option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>

              <Card title="Trade Execution" subtitle="Live decisions" meta="Execution review">
                <div className="dashboard-field-grid dashboard-field-grid--stacked">
                  <div className="field-block compact">
                    <span className="field-label">Trade Time</span>
                    <input className="field-input" type="datetime-local" value={tradeTime} onChange={(event) => setTradeTime(event.target.value)} />
                  </div>
                  <div className="field-block compact">
                    <span className="field-label">Execution Actions</span>
                    <div className="chip-group">
                      {managementActionOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={`chip-button${selectedActions.includes(option) ? ' active' : ''}`}
                          onClick={() => handleActionToggle(option)}
                          aria-pressed={selectedActions.includes(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="field-block compact">
                  <span className="field-label">Execution Notes</span>
                  <textarea
                    className="field-textarea"
                    value={executionNotes}
                    onChange={(event) => setExecutionNotes(event.target.value)}
                    placeholder="Capture what happened during the trade setup, entry, and management."
                  />
                </div>
              </Card>

              <Card title="Trade Result" subtitle="Closing metrics" meta="Performance">
                <div className="dashboard-field-grid dashboard-field-grid--stacked">
                  <div className="field-block compact">
                    <span className="field-label">Trade Status</span>
                    <div className="segment-group">
                      {tradeStatusOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={`segment-button${tradeStatus === option ? ' active' : ''}`}
                          aria-pressed={tradeStatus === option}
                          onClick={() => setTradeStatus(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="dashboard-field-grid">
                    <div className="field-block compact">
                      <span className="field-label">Captured %</span>
                      <input className="field-input" value={percentageCaptured} onChange={(event) => setPercentageCaptured(event.target.value)} placeholder="e.g. 75" />
                    </div>
                    <div className="field-block compact">
                      <span className="field-label">Duration</span>
                      <input className="field-input" value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="e.g. 2h 15m" />
                    </div>
                    <div className="field-block compact">
                      <span className="field-label">P/L</span>
                      <input className="field-input" value={profitLoss} onChange={(event) => setProfitLoss(event.target.value)} placeholder="e.g. +$320" />
                    </div>
                  </div>
                </div>
              </Card>

              <Card title="Psychology & Notes" subtitle="Mindset review" meta="Discipline">
                <div className="field-block">
                  <span className="field-label">Emotion Tags</span>
                  <div className="chip-group">
                    {emotionOptions.map((emotion) => (
                      <button
                        key={emotion}
                        type="button"
                        className={`chip-button${selectedEmotions.includes(emotion) ? ' active' : ''}`}
                        aria-pressed={selectedEmotions.includes(emotion)}
                        onClick={() => handleEmotionToggle(emotion)}
                      >
                        {emotion}
                      </button>
                    ))}
                  </div>
                  <input
                    className="field-input"
                    placeholder="Custom emotion"
                    value={customEmotion}
                    onChange={(event) => setCustomEmotion(event.target.value)}
                    onBlur={() => {
                      if (!customEmotion.trim()) return;
                      setSelectedEmotions((current) =>
                        current.includes(customEmotion.trim())
                          ? current
                          : [...current, customEmotion.trim()],
                      );
                      setCustomEmotion('');
                    }}
                  />
                </div>

                <div className="field-block compact">
                  <span className="field-label">Reflection Notes</span>
                  <textarea
                    className="field-textarea"
                    value={reflection}
                    onChange={(event) => setReflection(event.target.value)}
                    placeholder="Review your mindset, discipline, and execution after the trade."
                  />
                </div>
              </Card>
            </section>
          </main>
        </div>
      ) : (
        <div className={`market-bias-page${isTransitioning ? ' is-transitioning' : ''}`}>
          <header className="top-nav">
            <div className="brand-block">
              <span className="brand-mark" />
              <span className="brand-name">Trading Journal</span>
            </div>
            <div className="top-nav__actions">
              <div className="nav-pill-wrap">
                {showDashboardTooltip ? (
                  <div className="nav-tooltip" role="status" aria-live="polite">
                    Complete your Market Bias before entering the Dashboard.
                  </div>
                ) : null}
                <button type="button" className={`nav-pill${isFullyComplete ? ' is-active' : ''}${!isFullyComplete ? ' is-disabled' : ''}`} onClick={() => handleNavigate('dashboard')}>
                  Dashboard
                </button>
              </div>
              <button type="button" className="nav-pill is-active" onClick={() => handleNavigate('market-bias')}>
                Market Bias
              </button>
            </div>
          </header>

          <main className="page-content">
        <section className="page-header">
          <div>
            <p className="eyebrow">Pre-market routine</p>
            <h1>Market Bias</h1>
            <p className="page-description">
              Record your market expectations before entering the market. Bias should represent your directional outlook, not individual trade setups.
            </p>
          </div>
          <div className="header-meta">
            <div>
              <span className="meta-label">Today</span>
              <p>{fullDateLabel}</p>
            </div>
            <div>
              <span className="meta-label">Month</span>
              <p>{monthLabel}</p>
            </div>
            <div>
              <span className="meta-label">Week</span>
              <p>Week {currentWeekLabel}</p>
            </div>
          </div>
        </section>

        <section
          className="progress-card"
          aria-label="Bias progress"
          onMouseMove={handleProgressMouseMove}
          onMouseLeave={handleProgressMouseLeave}
          style={progressGlowStyle}
        >
          <div className="progress-copy">
            <span className="progress-title">Bias Progress</span>
            <span className="progress-count">{progressPercentage}%</span>
          </div>
          <div className="progress-bar" aria-hidden="true">
            <span className="progress-bar-fill" style={{ width: `${progressPercentage}%` }} />
          </div>
        </section>

        {/* Completion message removed per user request */}

        <section className="bias-stack">
          <Card
            title="Monthly Bias"
            subtitle="Current Month"
            meta={monthLabel}
            action={
              monthlyEditing ? (
                <div className="card-action-group">
                  <button type="button" className="card-action save" onClick={() => persistMonthly(monthlyDraft, monthlyReasoning, monthlyInvalidation)}>
                    Save
                  </button>
                </div>
              ) : (
                <div className="card-action-group">
                  <button type="button" className="card-action edit" onClick={() => setMonthlyEditing(true)}>
                    Edit
                  </button>
                </div>
              )
            }
            status={<span className={`card-status${monthlyEditing ? '' : ' locked'}`}>{monthlyEditing ? 'Editing' : 'Locked'}</span>}
          >
            <div className="field-block">
              <div className="value-row">
                <span className="field-label">Current Bias</span>
                <span className="field-value">{monthlyRecord?.bias ?? 'Neutral'}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Created On</span>
                <span className="field-value">{monthlyRecord ? formatDate(monthlyRecord.createdAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Last Updated</span>
                <span className="field-value">{monthlyRecord ? formatDate(monthlyRecord.updatedAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
            </div>

            <div className="divider" />

            <div className="field-block compact">
              <span className="field-label">Bias Selection</span>
              <BiasSelector value={monthlyDraft} onChange={handleMonthlyBiasChange} options={biasOptions} disabled={!monthlyEditing} />
            </div>

            <div className="field-block compact">
              <span className="field-label">Reasoning</span>
              <textarea
                className="field-textarea"
                value={monthlyReasoning}
                onChange={(event) => handleMonthlyReasoningChange(event.target.value)}
                onBlur={handleMonthlyReasoningBlur}
                placeholder="Price respected weekly demand."
                disabled={!monthlyEditing}
              />
            </div>

            <div className="field-block compact">
              <span className="field-label">Invalidation Point</span>
              <textarea
                className="field-textarea"
                value={monthlyInvalidation}
                onChange={(event) => handleMonthlyInvalidationChange(event.target.value)}
                onBlur={handleMonthlyInvalidationBlur}
                placeholder="Daily closes below previous week's low."
                disabled={!monthlyEditing}
              />
            </div>
          </Card>

          <Card title="Weekly Bias" subtitle="Current Week" meta={`Week ${getWeekNumber(today)}`} action={
            weeklyEditing ? (
              <div className="card-action-group">
                <button type="button" className="card-action save" onClick={() => persistWeekly(weeklyDraft, weeklyReasoning, weeklyInvalidation)}>
                  Save
                </button>
              </div>
            ) : (
              <div className="card-action-group">
                <button type="button" className="card-action edit" onClick={() => setWeeklyEditing(true)}>
                  Edit
                </button>
              </div>
            )
          } status={<span className={`card-status${weeklyEditing ? '' : ' locked'}`}>{weeklyEditing ? 'Editing' : 'Locked'}</span>}>
            <div className="field-block">
              <div className="value-row">
                <span className="field-label">Current Bias</span>
                <span className="field-value">{weeklyRecord?.bias ?? 'Neutral'}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Week Range</span>
                <span className="field-value">{formatDate(weeklyRange.start, { day: 'numeric', month: 'short' })} - {formatDate(weeklyRange.end, { day: 'numeric', month: 'short' })}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Created On</span>
                <span className="field-value">{weeklyRecord ? formatDate(weeklyRecord.createdAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Last Updated</span>
                <span className="field-value">{weeklyRecord ? formatDate(weeklyRecord.updatedAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
            </div>

            <div className="divider" />

            <div className="field-block compact">
              <span className="field-label">Bias Selection</span>
              <BiasSelector value={weeklyDraft} onChange={handleWeeklyBiasChange} options={biasOptions} disabled={!weeklyEditing} />
            </div>

            <div className="field-block compact">
              <span className="field-label">Reasoning</span>
              <textarea
                className="field-textarea"
                value={weeklyReasoning}
                onChange={(event) => handleWeeklyReasoningChange(event.target.value)}
                onBlur={handleWeeklyReasoningBlur}
                placeholder="Higher timeframe market structure remains bullish."
                disabled={!weeklyEditing}
              />
            </div>

            <div className="field-block compact">
              <span className="field-label">Invalidation Point</span>
              <textarea
                className="field-textarea"
                value={weeklyInvalidation}
                onChange={(event) => handleWeeklyInvalidationChange(event.target.value)}
                onBlur={handleWeeklyInvalidationBlur}
                placeholder="4H structure shifts bearish."
                disabled={!weeklyEditing}
              />
            </div>
          </Card>

          <Card title="Daily Bias" subtitle="Today" meta={fullDateLabel} action={
            dailyEditing ? (
              <div className="card-action-group">
                <button type="button" className="card-action save" onClick={() => persistDaily(dailyDraft, dailyReasoning, dailyInvalidation)}>
                  Save
                </button>
              </div>
            ) : (
              <div className="card-action-group">
                <button type="button" className="card-action edit" onClick={() => setDailyEditing(true)}>
                  Edit
                </button>
              </div>
            )
          } status={<span className={`card-status${dailyEditing ? '' : ' locked'}`}>{dailyEditing ? 'Editing' : 'Locked'}</span>}>
            <div className="field-block">
              <div className="value-row">
                <span className="field-label">Current Bias</span>
                <span className="field-value">{dailyRecord?.bias ?? 'Neutral'}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Created On</span>
                <span className="field-value">{dailyRecord ? formatDate(dailyRecord.createdAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
              <div className="value-row">
                <span className="field-label">Last Updated</span>
                <span className="field-value">{dailyRecord ? formatDate(dailyRecord.updatedAt, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
            </div>

            <div className="divider" />

            <div className="field-block compact">
              <span className="field-label">Bias Selection</span>
              <BiasSelector value={dailyDraft} onChange={handleDailyBiasChange} options={biasOptions} disabled={!dailyEditing} />
            </div>

            <div className="field-block compact">
              <span className="field-label">Reasoning</span>
              <textarea
                className="field-textarea"
                value={dailyReasoning}
                onChange={(event) => handleDailyReasoningChange(event.target.value)}
                onBlur={handleDailyReasoningBlur}
                placeholder="Daily imbalance likely to fill."
                disabled={!dailyEditing}
              />
            </div>

            <div className="field-block compact">
              <span className="field-label">Invalidation Point</span>
              <textarea
                className="field-textarea"
                value={dailyInvalidation}
                onChange={(event) => handleDailyInvalidationChange(event.target.value)}
                onBlur={handleDailyInvalidationBlur}
                placeholder="Break below demand zone."
                disabled={!dailyEditing}
              />
            </div>
          </Card>
        </section>
          </main>
        </div>
      )}
    </div>
  );
};

export default App;
