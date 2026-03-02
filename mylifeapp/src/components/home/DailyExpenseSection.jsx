import { useMemo, useState } from 'react';
import { expenseCategories, paymentSources } from '../../hooks/useExpenseTracker';
import SectionCard from '../ui/SectionCard';
import ProgressBar from '../ui/ProgressBar';

function DailyExpenseSection({
  dailyBudget,
  todayTotal,
  remainingBudget,
  monthlyTotal,
  todayEntries,
  todayPaymentTotals,
  cashCarryToday,
  addExpense,
  deleteExpense
}) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [paymentSource, setPaymentSource] = useState('cash');
  const [note, setNote] = useState('');

  const budgetPercent = useMemo(() => {
    if (!dailyBudget) return 0;
    return Math.min(100, Math.round((todayTotal / dailyBudget) * 100));
  }, [dailyBudget, todayTotal]);

  const isOverBudget = remainingBudget < 0;

  const submit = () => {
    addExpense({
      title,
      amount: Number(amount || 0),
      category,
      paymentSource,
      note
    });

    setTitle('');
    setAmount('');
    setNote('');
    if (category !== 'food') setCategory('food');
    if (paymentSource !== 'cash') setPaymentSource('cash');
  };

  return (
    <SectionCard title="DAILY EXPENSE" icon="💸" accent="#ffd166">
      <div className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
        <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Today Budget</p>
        <p className="digital-font mt-1 text-lg font-bold text-yellow-200">₹{dailyBudget.toLocaleString()}</p>
        <p className="mt-1 text-xs text-zinc-300">Spent: ₹{todayTotal.toLocaleString()} • Remaining: ₹{remainingBudget.toLocaleString()}</p>
        <div className="mt-2">
          <ProgressBar value={budgetPercent} color={isOverBudget ? '#ff4444' : 'linear-gradient(90deg,#ffd166,#f5a623)'} />
        </div>
        {isOverBudget && <p className="mt-1 text-xs text-red-300">Over daily budget. Keep spending tight.</p>}
      </div>

      <div className="mt-3 space-y-2">
        <input className="input-dark" placeholder="What did you spend on?" value={title} onChange={(event) => setTitle(event.target.value)} />
        <input
          className="input-dark"
          placeholder="Amount (₹)"
          type="number"
          min="0"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <select
          className="select-dark"
          value={category}
          onChange={(event) => {
            const nextCategory = event.target.value;
            setCategory(nextCategory);
            if (nextCategory === 'hotel_booking' || nextCategory === 'flight_booking') {
              setPaymentSource('current_account');
            }
          }}
        >
          {expenseCategories.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <select className="select-dark" value={paymentSource} onChange={(event) => setPaymentSource(event.target.value)}>
          {paymentSources.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <textarea
          className="textarea-dark"
          placeholder="Note (optional)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary" onClick={submit}>
            Add Expense
          </button>
          <button
            className="btn-soft"
            onClick={() => {
              setCategory('cash_carry');
              setPaymentSource('current_account_cash_carry');
              if (!title.trim()) setTitle('Cash carry from current account');
            }}
          >
            Carry Cash
          </button>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-300">Payment Tracking</p>
        <p className="mt-1 text-xs text-zinc-200">Current Account Today: ₹{Number(todayPaymentTotals.current_account || 0).toLocaleString()}</p>
        <p className="text-xs text-zinc-200">Cash from Current (Carry): ₹{cashCarryToday.toLocaleString()}</p>
        <p className="text-xs text-zinc-200">UPI/Card/Cash total tracked below.</p>
        <p className="mt-1 text-[11px] text-zinc-300">Log all hotel and flight bookings with payment source set to Current Account.</p>
      </div>

      <div className="mt-3 rounded-xl border border-borderSubtle bg-cardAlt p-3">
        <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">This Month Total</p>
        <p className="digital-font text-lg font-bold text-zinc-100">₹{monthlyTotal.toLocaleString()}</p>
      </div>

      <div className="mt-3 space-y-2">
        {todayEntries.length ? (
          todayEntries.map((entry) => (
            <div key={entry.id} className="rounded-xl border border-borderSubtle bg-cardAlt p-3">
              <p className="text-sm font-semibold text-zinc-100">{entry.title}</p>
              <p className="text-xs text-zinc-400">
                ₹{Number(entry.amount || 0).toLocaleString()} • {entry.category} • {entry.paymentSource}
              </p>
              {entry.note ? <p className="mt-1 text-xs text-zinc-300">{entry.note}</p> : null}
              <button className="btn-soft mt-2 !min-h-[34px] !px-2 text-xs text-red-300" onClick={() => deleteExpense(entry.dateKey, entry.id)}>
                Delete
              </button>
            </div>
          ))
        ) : (
          <p className="text-xs italic text-zinc-500">No expense logged today.</p>
        )}
      </div>
    </SectionCard>
  );
}

export default DailyExpenseSection;
