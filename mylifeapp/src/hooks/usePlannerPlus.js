import {
  addDays,
  addMonths,
  eachWeekOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth
} from 'date-fns';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDateKey, getMonthKey, getWeekKey } from '../utils/date';
import { readLocal, uid, writeLocal } from '../utils/localStore';

const STORAGE_KEY = 'this-life:fallback:planner_plus';

const defaultState = {
  months: {},
  monthWeeks: {},
  weekly: {},
  brands: []
};

const parseMonthKey = (monthKey) => {
  const [year, month] = String(monthKey || '').split('-').map(Number);
  if (!year || !month) return startOfMonth(new Date());
  return new Date(year, month - 1, 1);
};

const toLines = (value) =>
  String(value || '')
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);

const getWeekKeysForMonth = (monthKey) => {
  const monthDate = parseMonthKey(monthKey);
  const weekStarts = eachWeekOfInterval(
    {
      start: startOfMonth(monthDate),
      end: endOfMonth(monthDate)
    },
    { weekStartsOn: 1 }
  );

  return Array.from(new Set(weekStarts.map((date) => getWeekKey(date))));
};

const getRollingMonthKeys = (now = new Date()) => {
  const monthStart = startOfMonth(now);
  return Array.from({ length: 3 }, (_, idx) => getMonthKey(addMonths(monthStart, idx)));
};

const getFocusWeekInFirstHalf = (date = new Date()) => {
  if (date.getDate() > 15) return null;

  const monthStart = startOfMonth(date);
  const firstHalfEnd = endOfDay(new Date(date.getFullYear(), date.getMonth(), 15));
  const weekStarts = eachWeekOfInterval(
    {
      start: monthStart,
      end: firstHalfEnd
    },
    { weekStartsOn: 1 }
  );

  const target = startOfDay(date);
  for (let idx = 0; idx < weekStarts.length; idx += 1) {
    const weekStart = weekStarts[idx];
    const weekEnd = endOfDay(
      new Date(
        Math.min(endOfWeek(weekStart, { weekStartsOn: 1 }).getTime(), firstHalfEnd.getTime())
      )
    );

    if (
      isWithinInterval(target, {
        start: startOfDay(weekStart),
        end: weekEnd
      })
    ) {
      return idx + 1;
    }
  }

  return 1;
};

const getEmptyBrand = () => ({
  id: '',
  name: '',
  description: '',
  softwarePlan: '',
  marketingPlan: '',
  marketingCost: '',
  automationPlan: '',
  humanInvolvementRule: '',
  qualityCheckPlan: '',
  focusWeek: null,
  tasks: [],
  status: 'active',
  launchedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

export function plannerLinesToArray(text) {
  return toLines(text);
}

export function plannerArrayToLines(list) {
  return Array.isArray(list) ? list.join('\n') : '';
}

export default function usePlannerPlus(now = new Date()) {
  const [state, setState] = useState(defaultState);

  const persist = useCallback((updater) => {
    setState((prev) => {
      const draft = typeof updater === 'function' ? updater(prev) : updater;
      const next = {
        ...defaultState,
        ...draft,
        months: draft.months || {},
        monthWeeks: draft.monthWeeks || {},
        weekly: draft.weekly || {},
        brands: Array.isArray(draft.brands) ? draft.brands : []
      };
      writeLocal(STORAGE_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    const loaded = readLocal(STORAGE_KEY, defaultState);
    setState({
      ...defaultState,
      ...loaded,
      months: loaded?.months || {},
      monthWeeks: loaded?.monthWeeks || {},
      weekly: loaded?.weekly || {},
      brands: Array.isArray(loaded?.brands) ? loaded.brands : []
    });
  }, []);

  const todayKey = getDateKey(now);
  const currentWeekKey = getWeekKey(now);
  const currentMonthKey = getMonthKey(now);
  const rollingMonthKeys = useMemo(() => getRollingMonthKeys(now), [now]);
  const focusWeekInFirstHalf = useMemo(() => getFocusWeekInFirstHalf(now), [now]);

  const saveMonthPlan = useCallback(
    (monthKey, payload) => {
      const monthValue = {
        objective: payload.objective || '',
        notes: payload.notes || '',
        milestones: Array.isArray(payload.milestones) ? payload.milestones : toLines(payload.milestones),
        updatedAt: new Date().toISOString()
      };

      persist((prev) => ({
        ...prev,
        months: {
          ...(prev.months || {}),
          [monthKey]: monthValue
        }
      }));
    },
    [persist]
  );

  const saveMonthWeekPlan = useCallback(
    (monthKey, weekKey, payload) => {
      const nextValue = {
        focus: payload.focus || '',
        tasks: Array.isArray(payload.tasks) ? payload.tasks : toLines(payload.tasks),
        updatedAt: new Date().toISOString()
      };

      persist((prev) => ({
        ...prev,
        monthWeeks: {
          ...(prev.monthWeeks || {}),
          [monthKey]: {
            ...(prev.monthWeeks?.[monthKey] || {}),
            [weekKey]: nextValue
          }
        }
      }));
    },
    [persist]
  );

  const saveWeeklyPlan = useCallback(
    (weekKey, payload) => {
      persist((prev) => ({
        ...prev,
        weekly: {
          ...(prev.weekly || {}),
          [weekKey]: {
            focus: payload.focus || '',
            tasks: Array.isArray(payload.tasks) ? payload.tasks : toLines(payload.tasks),
            updatedAt: new Date().toISOString()
          }
        }
      }));
    },
    [persist]
  );

  const addBrandPlan = useCallback(
    (payload) => {
      const next = {
        ...getEmptyBrand(),
        id: uid('plan_brand'),
        ...payload,
        focusWeek: payload.focusWeek ? Number(payload.focusWeek) : null,
        tasks: Array.isArray(payload.tasks) ? payload.tasks : [],
        status: 'active',
        launchedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      persist((prev) => ({
        ...prev,
        brands: [next, ...(prev.brands || [])]
      }));
    },
    [persist]
  );

  const updateBrandPlan = useCallback(
    (id, payload) => {
      persist((prev) => ({
        ...prev,
        brands: (prev.brands || []).map((brand) =>
          brand.id === id
            ? {
                ...brand,
                ...payload,
                focusWeek: payload.focusWeek !== undefined ? Number(payload.focusWeek || 0) || null : brand.focusWeek,
                updatedAt: new Date().toISOString()
              }
            : brand
        )
      }));
    },
    [persist]
  );

  const deleteBrandPlan = useCallback(
    (id) => {
      persist((prev) => ({
        ...prev,
        brands: (prev.brands || []).filter((brand) => brand.id !== id)
      }));
    },
    [persist]
  );

  const addBrandTask = useCallback(
    (brandId, payload) => {
      const nextTask = {
        id: uid('brand_task'),
        title: payload.title || '',
        dateKey: payload.dateKey || todayKey,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      persist((prev) => ({
        ...prev,
        brands: (prev.brands || []).map((brand) =>
          brand.id === brandId
            ? {
                ...brand,
                tasks: [...(brand.tasks || []), nextTask],
                updatedAt: new Date().toISOString()
              }
            : brand
        )
      }));
    },
    [persist, todayKey]
  );

  const updateBrandTask = useCallback(
    (brandId, taskId, payload) => {
      persist((prev) => ({
        ...prev,
        brands: (prev.brands || []).map((brand) =>
          brand.id === brandId
            ? {
                ...brand,
                tasks: (brand.tasks || []).map((task) => (task.id === taskId ? { ...task, ...payload } : task)),
                updatedAt: new Date().toISOString()
              }
            : brand
        )
      }));
    },
    [persist]
  );

  const deleteBrandTask = useCallback(
    (brandId, taskId) => {
      persist((prev) => ({
        ...prev,
        brands: (prev.brands || []).map((brand) =>
          brand.id === brandId
            ? {
                ...brand,
                tasks: (brand.tasks || []).filter((task) => task.id !== taskId),
                updatedAt: new Date().toISOString()
              }
            : brand
        )
      }));
    },
    [persist]
  );

  const launchBrand = useCallback(
    (brandId, launchDateKey = todayKey) => {
      persist((prev) => ({
        ...prev,
        brands: (prev.brands || []).map((brand) =>
          brand.id === brandId
            ? {
                ...brand,
                status: 'launched',
                launchedAt: launchDateKey,
                updatedAt: new Date().toISOString()
              }
            : brand
        )
      }));
    },
    [persist, todayKey]
  );

  const activeBrands = useMemo(() => (state.brands || []).filter((brand) => brand.status !== 'launched'), [state.brands]);
  const launchedBrands = useMemo(() => (state.brands || []).filter((brand) => brand.status === 'launched'), [state.brands]);

  const brandsByFocusWeek = useMemo(() => {
    const grouped = { 1: [], 2: [], 3: [] };
    activeBrands.forEach((brand) => {
      const key = Number(brand.focusWeek || 0);
      if (grouped[key]) grouped[key].push(brand);
    });
    return grouped;
  }, [activeBrands]);

  const relevantBrandsForToday = useMemo(() => {
    if (!focusWeekInFirstHalf) return activeBrands;

    const focused = activeBrands.filter((brand) => Number(brand.focusWeek || 0) === Number(focusWeekInFirstHalf));
    return focused.length ? focused : activeBrands;
  }, [activeBrands, focusWeekInFirstHalf]);

  const todayDeepWorkItems = useMemo(
    () =>
      relevantBrandsForToday
        .flatMap((brand) =>
          (brand.tasks || [])
            .filter((task) => task.dateKey === todayKey)
            .map((task) => ({
              brandId: brand.id,
              brandName: brand.name,
              taskId: task.id,
              title: task.title,
              status: task.status || 'pending'
            }))
        )
        .sort((a, b) => a.brandName.localeCompare(b.brandName)),
    [relevantBrandsForToday, todayKey]
  );

  const teamMeetingReminders = useMemo(() => {
    if (now.getDate() > 15) return [];

    return launchedBrands
      .filter((brand) => brand.launchedAt)
      .filter((brand) => {
        try {
          const launch = parseISO(brand.launchedAt);
          const end = addMonths(launch, 3);
          return isWithinInterval(now, {
            start: addDays(startOfDay(launch), 0),
            end: endOfDay(end)
          });
        } catch {
          return false;
        }
      })
      .map((brand) => ({
        brandId: brand.id,
        brandName: brand.name,
        text: `Check ${brand.name} progress and improve the tools/system.`
      }));
  }, [launchedBrands, now]);

  return {
    state,
    todayKey,
    currentWeekKey,
    currentMonthKey,
    rollingMonthKeys,
    focusWeekInFirstHalf,
    getWeekKeysForMonth,
    saveMonthPlan,
    saveMonthWeekPlan,
    saveWeeklyPlan,
    addBrandPlan,
    updateBrandPlan,
    deleteBrandPlan,
    addBrandTask,
    updateBrandTask,
    deleteBrandTask,
    launchBrand,
    activeBrands,
    launchedBrands,
    brandsByFocusWeek,
    todayDeepWorkItems,
    teamMeetingReminders
  };
}
