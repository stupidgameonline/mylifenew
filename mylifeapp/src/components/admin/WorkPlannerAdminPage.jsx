import { addMonths, format, parseISO } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import SectionCard from '../ui/SectionCard';
import usePlannerPlus, { plannerArrayToLines, plannerLinesToArray } from '../../hooks/usePlannerPlus';

const emptyBrandForm = {
  name: '',
  description: '',
  softwarePlan: '',
  marketingPlan: '',
  marketingCost: '',
  automationPlan: '',
  humanInvolvementRule: 'Keep human involvement and investment almost zero.',
  qualityCheckPlan: 'Wherever human is involved, run heavy quality checks with a solid system.',
  focusWeek: ''
};

const getStatusStyle = (status) => {
  if (status === 'done') return 'bg-green-500/20 text-green-300';
  return 'bg-zinc-700/40 text-zinc-300';
};

function WorkPlannerAdminPage() {
  const planner = usePlannerPlus(new Date());

  const [monthDrafts, setMonthDrafts] = useState({});
  const [weekDrafts, setWeekDrafts] = useState({});
  const [currentWeekDraft, setCurrentWeekDraft] = useState({ focus: '', tasksText: '' });
  const [brandForm, setBrandForm] = useState(emptyBrandForm);
  const [taskDraftByBrand, setTaskDraftByBrand] = useState({});

  const isMonday = new Date().getDay() === 1;

  useEffect(() => {
    const next = {};
    planner.rollingMonthKeys.forEach((monthKey) => {
      const data = planner.state.months?.[monthKey] || {};
      next[monthKey] = {
        objective: data.objective || '',
        notes: data.notes || '',
        milestonesText: plannerArrayToLines(data.milestones || [])
      };
    });
    setMonthDrafts(next);
  }, [planner.rollingMonthKeys, planner.state.months]);

  useEffect(() => {
    const next = {};
    planner.rollingMonthKeys.forEach((monthKey) => {
      const weeks = planner.getWeekKeysForMonth(monthKey);
      weeks.forEach((weekKey) => {
        const row = planner.state.monthWeeks?.[monthKey]?.[weekKey] || {};
        next[`${monthKey}:${weekKey}`] = {
          focus: row.focus || '',
          tasksText: plannerArrayToLines(row.tasks || [])
        };
      });
    });
    setWeekDrafts(next);
  }, [planner.getWeekKeysForMonth, planner.rollingMonthKeys, planner.state.monthWeeks]);

  useEffect(() => {
    const current = planner.state.weekly?.[planner.currentWeekKey] || {};
    setCurrentWeekDraft({
      focus: current.focus || '',
      tasksText: plannerArrayToLines(current.tasks || [])
    });
  }, [planner.currentWeekKey, planner.state.weekly]);

  const currentWeekRangeLabel = useMemo(() => {
    const [year, week] = planner.currentWeekKey.split('-').map(Number);
    if (!year || !week) return planner.currentWeekKey;
    return `${planner.currentWeekKey} (weekly planning)`;
  }, [planner.currentWeekKey]);

  return (
    <div className="space-y-3">
      <SectionCard title="90-DAY WORK PLANNER" icon="🧭" accent="#f5a623">
        <p className="mb-2 text-xs text-zinc-300">
          Rolling window active. You can plan these 3 months now: {planner.rollingMonthKeys.join(', ')}
        </p>

        <div className="space-y-3">
          {planner.rollingMonthKeys.map((monthKey) => {
            const monthDate = parseISO(`${monthKey}-01`);
            const weeks = planner.getWeekKeysForMonth(monthKey);
            const monthDraft = monthDrafts[monthKey] || { objective: '', notes: '', milestonesText: '' };

            return (
              <div key={monthKey} className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
                <p className="title-font text-xs uppercase text-accent">{format(monthDate, 'MMMM yyyy')}</p>
                <textarea
                  className="textarea-dark mt-2"
                  placeholder="Month objective"
                  value={monthDraft.objective}
                  onChange={(event) =>
                    setMonthDrafts((prev) => ({
                      ...prev,
                      [monthKey]: {
                        ...(prev[monthKey] || {}),
                        objective: event.target.value
                      }
                    }))
                  }
                />
                <textarea
                  className="textarea-dark mt-2"
                  placeholder="Month notes"
                  value={monthDraft.notes}
                  onChange={(event) =>
                    setMonthDrafts((prev) => ({
                      ...prev,
                      [monthKey]: {
                        ...(prev[monthKey] || {}),
                        notes: event.target.value
                      }
                    }))
                  }
                />
                <textarea
                  className="textarea-dark mt-2"
                  placeholder="Month milestones (one per line)"
                  value={monthDraft.milestonesText}
                  onChange={(event) =>
                    setMonthDrafts((prev) => ({
                      ...prev,
                      [monthKey]: {
                        ...(prev[monthKey] || {}),
                        milestonesText: event.target.value
                      }
                    }))
                  }
                />
                <button
                  className="btn-primary mt-2 w-full"
                  onClick={() =>
                    planner.saveMonthPlan(monthKey, {
                      objective: monthDraft.objective,
                      notes: monthDraft.notes,
                      milestones: plannerLinesToArray(monthDraft.milestonesText)
                    })
                  }
                >
                  Save Month Plan
                </button>

                <div className="mt-3 space-y-2">
                  {weeks.map((weekKey) => {
                    const draftKey = `${monthKey}:${weekKey}`;
                    const weekDraft = weekDrafts[draftKey] || { focus: '', tasksText: '' };

                    return (
                      <div key={draftKey} className="rounded-lg border border-borderSubtle p-2">
                        <p className="text-xs uppercase text-zinc-400">{weekKey}</p>
                        <input
                          className="input-dark mt-2"
                          placeholder="Week focus"
                          value={weekDraft.focus}
                          onChange={(event) =>
                            setWeekDrafts((prev) => ({
                              ...prev,
                              [draftKey]: {
                                ...(prev[draftKey] || {}),
                                focus: event.target.value
                              }
                            }))
                          }
                        />
                        <textarea
                          className="textarea-dark mt-2"
                          placeholder="Week tasks (one per line)"
                          value={weekDraft.tasksText}
                          onChange={(event) =>
                            setWeekDrafts((prev) => ({
                              ...prev,
                              [draftKey]: {
                                ...(prev[draftKey] || {}),
                                tasksText: event.target.value
                              }
                            }))
                          }
                        />
                        <button
                          className="btn-soft mt-2 w-full"
                          onClick={() =>
                            planner.saveMonthWeekPlan(monthKey, weekKey, {
                              focus: weekDraft.focus,
                              tasks: plannerLinesToArray(weekDraft.tasksText)
                            })
                          }
                        >
                          Save Week Block
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="MONDAY WEEK PLANNER" icon="📅" accent="#00e5ff">
        <div className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Current Week</p>
          <p className="text-sm text-zinc-100">{currentWeekRangeLabel}</p>
          <p className={`mt-1 text-xs ${isMonday ? 'text-cyan-300' : 'text-zinc-400'}`}>
            {isMonday ? 'Monday detected: plan your full week now.' : 'Weekly plan is editable anytime. Monday is the planning trigger.'}
          </p>

          <input
            className="input-dark mt-2"
            placeholder="Week focus"
            value={currentWeekDraft.focus}
            onChange={(event) => setCurrentWeekDraft((prev) => ({ ...prev, focus: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Week tasks (one per line)"
            value={currentWeekDraft.tasksText}
            onChange={(event) => setCurrentWeekDraft((prev) => ({ ...prev, tasksText: event.target.value }))}
          />
          <button
            className="btn-primary mt-2 w-full"
            onClick={() =>
              planner.saveWeeklyPlan(planner.currentWeekKey, {
                focus: currentWeekDraft.focus,
                tasks: plannerLinesToArray(currentWeekDraft.tasksText)
              })
            }
          >
            Save Weekly Plan
          </button>
        </div>
      </SectionCard>

      <SectionCard title="BRAND PLANNER" icon="🛠️" accent="#ff2d78">
        <div className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Create New Brand Sprint</p>
          <input
            className="input-dark mt-2"
            placeholder="Brand name"
            value={brandForm.name}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Brand summary / scope"
            value={brandForm.description}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, description: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Product/System build details"
            value={brandForm.softwarePlan}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, softwarePlan: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Automation plan"
            value={brandForm.automationPlan}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, automationPlan: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Marketing plan"
            value={brandForm.marketingPlan}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, marketingPlan: event.target.value }))}
          />
          <input
            className="input-dark mt-2"
            placeholder="Marketing cost (₹)"
            value={brandForm.marketingCost}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, marketingCost: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Human involvement rule"
            value={brandForm.humanInvolvementRule}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, humanInvolvementRule: event.target.value }))}
          />
          <textarea
            className="textarea-dark mt-2"
            placeholder="Quality check system"
            value={brandForm.qualityCheckPlan}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, qualityCheckPlan: event.target.value }))}
          />
          <select
            className="select-dark mt-2"
            value={brandForm.focusWeek}
            onChange={(event) => setBrandForm((prev) => ({ ...prev, focusWeek: event.target.value }))}
          >
            <option value="">Focus Week in Days 1-15 (optional)</option>
            <option value="1">Week 1 (Days 1-7)</option>
            <option value="2">Week 2 (Days 8-15 approx)</option>
            <option value="3">Week 3 (if calendar split has 3rd week)</option>
          </select>

          <button
            className="btn-primary mt-2 w-full"
            onClick={() => {
              if (!brandForm.name.trim()) return;
              planner.addBrandPlan(brandForm);
              setBrandForm(emptyBrandForm);
            }}
          >
            Add Brand Plan
          </button>
        </div>

        <div className="mt-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-cyan-300">First 15 Days Weekly Rotation</p>
          <p className="text-xs text-zinc-100">Current focus week slot: {planner.focusWeekInFirstHalf || 'Outside first 15 days'}</p>
          <p className="mt-1 text-xs text-zinc-200">Week 1 brands: {planner.brandsByFocusWeek[1].map((item) => item.name).join(', ') || 'None'}</p>
          <p className="text-xs text-zinc-200">Week 2 brands: {planner.brandsByFocusWeek[2].map((item) => item.name).join(', ') || 'None'}</p>
          <p className="text-xs text-zinc-200">Week 3 brands: {planner.brandsByFocusWeek[3].map((item) => item.name).join(', ') || 'None'}</p>
        </div>

        <div className="mt-3 space-y-2">
          {planner.activeBrands.map((brand) => {
            const taskDraft = taskDraftByBrand[brand.id] || {
              title: '',
              dateKey: planner.todayKey
            };

            return (
              <div key={brand.id} className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
                <p className="title-font text-sm uppercase text-pink-200">{brand.name}</p>
                <p className="text-xs text-zinc-300">Focus week (days 1-15): {brand.focusWeek || 'Not assigned'}</p>
                <p className="mt-1 text-xs text-zinc-300">Marketing Cost: ₹{Number(brand.marketingCost || 0).toLocaleString()}</p>
                <p className="mt-1 text-xs text-zinc-400">Scope: {brand.description || 'Not set'}</p>
                <p className="mt-1 text-xs text-zinc-400">Software: {brand.softwarePlan || 'Not set'}</p>
                <p className="text-xs text-zinc-400">Automation: {brand.automationPlan || 'Not set'}</p>
                <p className="text-xs text-zinc-400">Human Rule: {brand.humanInvolvementRule || 'Not set'}</p>
                <p className="text-xs text-zinc-400">QC System: {brand.qualityCheckPlan || 'Not set'}</p>

                <div className="mt-2 rounded-lg border border-borderSubtle p-2">
                  <p className="text-xs uppercase text-zinc-500">Assign Day Task</p>
                  <input
                    className="input-dark mt-2"
                    placeholder="Task title"
                    value={taskDraft.title}
                    onChange={(event) =>
                      setTaskDraftByBrand((prev) => ({
                        ...prev,
                        [brand.id]: {
                          ...(prev[brand.id] || {}),
                          title: event.target.value
                        }
                      }))
                    }
                  />
                  <input
                    className="input-dark mt-2"
                    type="date"
                    value={taskDraft.dateKey}
                    onChange={(event) =>
                      setTaskDraftByBrand((prev) => ({
                        ...prev,
                        [brand.id]: {
                          ...(prev[brand.id] || {}),
                          dateKey: event.target.value
                        }
                      }))
                    }
                  />
                  <button
                    className="btn-soft mt-2 w-full"
                    onClick={() => {
                      if (!taskDraft.title?.trim()) return;
                      planner.addBrandTask(brand.id, taskDraft);
                      setTaskDraftByBrand((prev) => ({
                        ...prev,
                        [brand.id]: {
                          title: '',
                          dateKey: planner.todayKey
                        }
                      }));
                    }}
                  >
                    Add Day Task
                  </button>
                </div>

                <div className="mt-2 space-y-2">
                  {(brand.tasks || []).map((task) => (
                    <div key={task.id} className="rounded-lg border border-borderSubtle p-2">
                      <p className="text-xs text-zinc-100">{task.title}</p>
                      <p className="text-[11px] text-zinc-500">{task.dateKey}</p>
                      <span className={`badge mt-1 inline-block ${getStatusStyle(task.status)}`}>{task.status || 'pending'}</span>
                      <div className="mt-2 flex gap-2">
                        <button className="btn-soft !min-h-[32px] !px-2 text-xs" onClick={() => planner.updateBrandTask(brand.id, task.id, { status: 'done' })}>
                          Done
                        </button>
                        <button
                          className="btn-soft !min-h-[32px] !px-2 text-xs text-red-300"
                          onClick={() => planner.deleteBrandTask(brand.id, task.id)}
                        >
                          Delete Task
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    className="btn-primary"
                    onClick={() => {
                      if (!window.confirm('Mark this brand as launched?')) return;
                      planner.launchBrand(brand.id);
                    }}
                  >
                    Launch Brand
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => {
                      if (!window.confirm('Delete this brand plan?')) return;
                      planner.deleteBrandPlan(brand.id);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}

          {!planner.activeBrands.length && <p className="text-xs italic text-zinc-500">No active planned brands yet.</p>}
        </div>
      </SectionCard>

      <SectionCard title="LAUNCHED BRANDS REVIEW" icon="✅" accent="#00ff88">
        <div className="space-y-2">
          {planner.launchedBrands.length ? (
            planner.launchedBrands.map((brand) => {
              const reviewEnd = brand.launchedAt ? addMonths(parseISO(brand.launchedAt), 3) : null;
              return (
                <div key={brand.id} className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
                  <p className="text-sm font-semibold text-zinc-100">{brand.name}</p>
                  <p className="text-xs text-zinc-400">Launched: {brand.launchedAt || 'N/A'}</p>
                  <p className="text-xs text-zinc-300">
                    Team meeting review window: {reviewEnd ? format(reviewEnd, 'yyyy-MM-dd') : 'N/A'} (first 15 days monthly)
                  </p>
                </div>
              );
            })
          ) : (
            <p className="text-xs italic text-zinc-500">No launched brands yet.</p>
          )}
        </div>
      </SectionCard>
    </div>
  );
}

export default WorkPlannerAdminPage;
