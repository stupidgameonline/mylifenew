import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDateKey, getMonthKey } from '../utils/date';
import { readLocal, uid, writeLocal } from '../utils/localStore';

const STORAGE_KEY = 'this-life:fallback:expenses';

const defaultState = {
  byDate: {}
};

const toNumber = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const expenseCategories = [
  { value: 'food', label: 'Food' },
  { value: 'commute', label: 'Commute' },
  { value: 'hotel_booking', label: 'Hotel Booking' },
  { value: 'flight_booking', label: 'Flight Booking' },
  { value: 'software', label: 'Software/Tools' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'cash_carry', label: 'Cash Carry (From Current)' },
  { value: 'other', label: 'Other' }
];

export const paymentSources = [
  { value: 'current_account', label: 'Current Account' },
  { value: 'current_account_cash_carry', label: 'Cash from Current Account' },
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' }
];

export const getDailyBudget = (date = new Date()) => (date.getDate() <= 15 ? 500 : 1500);

export default function useExpenseTracker(now = new Date()) {
  const [state, setState] = useState(defaultState);

  useEffect(() => {
    const loaded = readLocal(STORAGE_KEY, defaultState);
    setState({
      ...defaultState,
      ...loaded,
      byDate: loaded?.byDate || {}
    });
  }, []);

  const persist = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const merged = {
        ...defaultState,
        ...next,
        byDate: next.byDate || {}
      };
      writeLocal(STORAGE_KEY, merged);
      return merged;
    });
  }, []);

  const addExpense = useCallback(
    (payload) => {
      const dateKey = payload.dateKey || getDateKey(now);
      const nextEntry = {
        id: uid('expense'),
        dateKey,
        title: String(payload.title || '').trim(),
        amount: toNumber(payload.amount),
        category: payload.category || 'other',
        paymentSource: payload.paymentSource || 'cash',
        note: String(payload.note || '').trim(),
        createdAt: new Date().toISOString()
      };

      if (!nextEntry.title || nextEntry.amount <= 0) return;

      persist((prev) => {
        const existing = prev.byDate?.[dateKey]?.entries || [];
        return {
          ...prev,
          byDate: {
            ...(prev.byDate || {}),
            [dateKey]: {
              entries: [nextEntry, ...existing],
              updatedAt: new Date().toISOString()
            }
          }
        };
      });
    },
    [now, persist]
  );

  const deleteExpense = useCallback(
    (dateKey, expenseId) => {
      persist((prev) => {
        const day = prev.byDate?.[dateKey];
        if (!day) return prev;

        return {
          ...prev,
          byDate: {
            ...(prev.byDate || {}),
            [dateKey]: {
              ...day,
              entries: (day.entries || []).filter((entry) => entry.id !== expenseId),
              updatedAt: new Date().toISOString()
            }
          }
        };
      });
    },
    [persist]
  );

  const todayKey = getDateKey(now);
  const monthKey = getMonthKey(now);

  const todayEntries = useMemo(() => state.byDate?.[todayKey]?.entries || [], [state.byDate, todayKey]);

  const todayTotal = useMemo(() => todayEntries.reduce((sum, item) => sum + toNumber(item.amount), 0), [todayEntries]);

  const dailyBudget = useMemo(() => getDailyBudget(now), [now]);
  const remainingBudget = useMemo(() => dailyBudget - todayTotal, [dailyBudget, todayTotal]);

  const monthlyEntries = useMemo(
    () =>
      Object.entries(state.byDate || {})
        .filter(([dateKey]) => dateKey.startsWith(monthKey))
        .flatMap(([, row]) => row.entries || []),
    [monthKey, state.byDate]
  );

  const monthlyTotal = useMemo(() => monthlyEntries.reduce((sum, item) => sum + toNumber(item.amount), 0), [monthlyEntries]);

  const todayPaymentTotals = useMemo(() => {
    return todayEntries.reduce((acc, item) => {
      const source = item.paymentSource || 'cash';
      acc[source] = toNumber(acc[source]) + toNumber(item.amount);
      return acc;
    }, {});
  }, [todayEntries]);

  const cashCarryToday = useMemo(
    () =>
      todayEntries
        .filter((item) => item.category === 'cash_carry' || item.paymentSource === 'current_account_cash_carry')
        .reduce((sum, item) => sum + toNumber(item.amount), 0),
    [todayEntries]
  );

  const currentAccountToday = useMemo(
    () =>
      todayEntries
        .filter((item) => item.paymentSource === 'current_account' || item.paymentSource === 'current_account_cash_carry')
        .reduce((sum, item) => sum + toNumber(item.amount), 0),
    [todayEntries]
  );

  return {
    state,
    todayKey,
    monthKey,
    todayEntries,
    todayTotal,
    dailyBudget,
    remainingBudget,
    monthlyEntries,
    monthlyTotal,
    todayPaymentTotals,
    cashCarryToday,
    currentAccountToday,
    addExpense,
    deleteExpense
  };
}
