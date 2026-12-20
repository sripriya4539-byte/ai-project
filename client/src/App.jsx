import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays,
  Check, ChevronDown, CircleHelp, Coffee, CreditCard, Ellipsis, Film, HeartPulse,
  House, LoaderCircle, Menu, Plus, Search, Settings2, ShoppingBag, Sparkles,
  TrainFront, TrendingUp, Wallet, X,
} from 'lucide-react';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '', timeout: 10000 });
const API = '/api/expenses';
const BUDGET = 50000;
const CATEGORY_META = {
  'Food & drink': { icon: Coffee, color: '#e8a34e', soft: '#fff3df' },
  Transport: { icon: TrainFront, color: '#6f83dc', soft: '#edf0ff' },
  Shopping: { icon: ShoppingBag, color: '#da7f91', soft: '#fff0f2' },
  Bills: { icon: House, color: '#629b85', soft: '#eaf6ef' },
  Health: { icon: HeartPulse, color: '#dd8166', soft: '#fff0e9' },
  Entertainment: { icon: Film, color: '#9b7ac8', soft: '#f4efff' },
  Other: { icon: Ellipsis, color: '#85918d', soft: '#eff2ef' },
};
const CATEGORIES = Object.keys(CATEGORY_META);
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
function monthTitle(key) {
  const [year, month] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
}
function dateOnly(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(date);
}
function isoToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function shiftMonth(key, amount) {
  const [year, month] = key.split('-').map(Number);
  const next = new Date(year, month - 1 + amount, 1);
  return monthKey(next);
}

function CategoryIcon({ category, size = 18 }) {
  const Icon = CATEGORY_META[category]?.icon || Ellipsis;
  return <Icon size={size} strokeWidth={1.8} />;
}

function ExpenseDialog({ expense, initialDate, onClose, onSave, saving }) {
  const [form, setForm] = useState(() => ({
    title: expense?.title || '',
    amount: expense?.amount ?? '',
    category: expense?.category || CATEGORIES[0],
    date: expense ? new Date(expense.date).toISOString().slice(0, 10) : initialDate,
    note: expense?.note || '',
  }));
  const [error, setError] = useState('');
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !saving) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError('');
    if (!form.title.trim() || form.title.trim().length < 2) return setError('Add a title with at least 2 characters.');
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) return setError('Enter an amount greater than zero.');
    try {
      await onSave({ ...form, title: form.title.trim(), amount: Number(form.amount) });
    } catch (saveError) {
      setError(saveError.response?.data?.details?.map(({ field, message }) => field ? field + ': ' + message : message).join('. ') || saveError.response?.data?.error || 'Could not save this expense. Please try again.');
    }
  };

  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-head">
          <div><span className="eyebrow">YOUR MONEY, IN FOCUS</span><h2 id="dialog-title">{expense ? 'Edit expense' : 'Add an expense'}</h2></div>
          <button className="icon-button" onClick={onClose} disabled={saving} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <form onSubmit={submit} className="expense-form">
          <label>What did you spend on?<input name="title" maxLength="80" value={form.title} onChange={update} placeholder="e.g. Coffee with Maya" autoFocus required /></label>
          <div className="form-row">
            <label>Amount<div className="amount-input"><span>₹</span><input name="amount" type="number" min="0.01" max="1000000" step="0.01" value={form.amount} onChange={update} placeholder="0.00" required /></div></label>
            <label>Date<input name="date" type="date" value={form.date} onChange={update} required /></label>
          </div>
          <label>Category<select name="category" value={form.category} onChange={update}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Note <span className="optional">· optional</span><textarea name="note" value={form.note} onChange={update} placeholder="A little context (if you like)" maxLength="240" rows="3" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}{expense ? 'Save changes' : 'Save expense'}</button></div>
        </form>
      </section>
    </div>
  );
}

function App() {
  const [month, setMonth] = useState(monthKey(new Date()));
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [category, setCategory] = useState('All categories');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [loadError, setLoadError] = useState('');
  const requestId = useRef(0);
  const selectedMonth = useRef(month);
  selectedMonth.current = month;


  const loadExpenses = useCallback(async (targetMonth) => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get(API, { params: { month: targetMonth } });
      if (id === requestId.current && targetMonth === selectedMonth.current) {
        setExpenses(data.expenses);
      }
    } catch (error) {
      if (id === requestId.current && targetMonth === selectedMonth.current) {
        setExpenses([]);
        setLoadError(error.response?.data?.error || 'Could not connect to Pennywise. Check the API and MongoDB.');
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    setExpenses([]);
    loadExpenses(month);
    return () => { requestId.current += 1; };
  }, [month, loadExpenses]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const total = useMemo(() => expenses.reduce((sum, item) => sum + item.amount, 0), [expenses]);
  const byCategory = useMemo(() => expenses.reduce((totals, item) => ({ ...totals, [item.category]: (totals[item.category] || 0) + item.amount }), {}), [expenses]);
  const biggestCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const filtered = useMemo(() => expenses.filter((item) => (category === 'All categories' || item.category === category)
    && (!query || `${item.title} ${item.note || ''}`.toLowerCase().includes(query.toLowerCase()))), [expenses, category, query]);
  const budgetPercent = Math.round((total / BUDGET) * 100);
  const currentMonth = month === monthKey(new Date());

  const saveExpense = async (payload) => {
    setSaving(true);
    try {
      if (dialog?.expense) await api.put(`${API}/${dialog.expense._id}`, payload);
      else await api.post(API, payload);
      setDialog(null);
      setNotice(dialog?.expense ? 'Expense updated.' : 'Expense added.');
      const savedMonth = payload.date.slice(0, 7);
      if (savedMonth !== selectedMonth.current) setMonth(savedMonth);
      else await loadExpenses(savedMonth);
    } finally {
      setSaving(false);
    }
  };
  const deleteExpense = async (expense) => {
    if (!window.confirm(`Delete “${expense.title}”? This cannot be undone.`)) return;
    try {
      await api.delete(`${API}/${expense._id}`);
      setNotice('Expense deleted.');
      await loadExpenses(selectedMonth.current);
    } catch (error) {
      setNotice(error.response?.data?.error || 'Could not delete this expense.');
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#overview" aria-label="Pennywise home"><span className="brand-mark"><Wallet size={20} /></span><span>pennywise<span className="brand-dot">.</span></span></a>
        <div className="workspace-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#overview" onClick={() => setMobileNav(false)}><span className="nav-icon"><House size={18} /></span>Overview</a>
          <a className="nav-item" href="#transactions" onClick={() => setMobileNav(false)}><span className="nav-icon"><CreditCard size={18} /></span>Transactions<span className="nav-count">{expenses.length}</span></a>
          <button className="nav-item nav-button" onClick={() => { setDialog({}); setMobileNav(false); }}><span className="nav-icon"><Plus size={18} /></span>Add expense</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="tip-card"><span className="tip-icon"><Sparkles size={16} /></span><p>A little awareness goes a long way.</p><span>One mindful choice at a time.</span></div>
          <div className="profile"><span className="avatar">P</span><span className="profile-name">My wallet<small>Personal account</small></span></div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle navigation" aria-expanded={mobileNav}><Menu size={21} /></button>
          <div className="breadcrumb">My wallet <span>/</span> <strong>Overview</strong></div>
          <div className="topbar-actions"><span className="today-label" role="status"><span className="status-dot" style={{background: loadError ? '#bd5147' : undefined}} />{loadError ? 'Connection error' : loading ? 'Loading…' : saving ? 'Saving…' : 'Up to date'}</span><span className="top-avatar">P</span></div>
        </header>

        <div className="page-wrap">
          <section className="page-heading">
            <div><div className="eyebrow">A CLEARER VIEW OF YOUR MONEY</div><h1>Your spending, <span>in perspective.</span></h1><p>Small steps make a meaningful difference. Here's where you are this month.</p></div>
            <button className="button button-primary add-button" onClick={() => setDialog({})}><Plus size={18} /> Add expense</button>
          </section>

          <section className="overview-toolbar" aria-label="Dashboard controls">
            <div className="month-control"><button className="month-arrow" onClick={() => setMonth((value) => shiftMonth(value, -1))} aria-label="Previous month"><ArrowLeft size={17} /></button><CalendarDays size={17} /><span>{monthTitle(month)}</span><button className="month-arrow" onClick={() => setMonth((value) => shiftMonth(value, 1))} aria-label="Next month"><ArrowRight size={17} /></button></div>
            {!currentMonth && <button className="text-button" onClick={() => setMonth(monthKey(new Date()))}>Back to this month</button>}
            <button className="filter-trigger" onClick={() => document.getElementById('transaction-search')?.focus()}><Settings2 size={16} /> Filter & search</button>
          </section>

          <section className="stats-grid" aria-label="Monthly summary">
            <article className="stat-card total-card"><div className="stat-top"><span className="stat-label">TOTAL SPENT</span><span className="stat-icon green"><ArrowUpRight size={18} /></span></div><div className="stat-value">{money.format(total)}</div><div className="stat-foot"><span className="trend-chip"><TrendingUp size={13} /> {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}</span><span>in {monthTitle(month).split(' ')[0]}</span></div><div className="card-watermark"><Wallet size={82} /></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-label">MONTHLY BUDGET</span><span className="stat-icon lilac"><CreditCard size={17} /></span></div><div className="stat-value">{money.format(BUDGET)}</div><div className="budget-track"><span style={{ width: `${Math.min(100, budgetPercent)}%` }} /></div><div className="stat-foot"><span>{budgetPercent}% used</span><span>{money.format(Math.max(0, BUDGET - total))} left</span></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-label">TOP CATEGORY</span><span className="stat-icon peach"><Sparkles size={17} /></span></div><div className="stat-value category-value">{biggestCategory?.[0] || '—'}</div><div className="stat-foot"><span>{biggestCategory ? money.format(biggestCategory[1]) : 'Nothing tracked yet'}</span><span>this month</span></div></article>
          </section>

          <section className="content-grid">
            <article className="panel transactions-panel" id="transactions">
              <div className="panel-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h2>Recent transactions</h2></div><button className="button button-small" onClick={() => setDialog({})}><Plus size={16} /> Add new</button></div>
              <div className="table-tools"><label className="search-box"><Search size={16} /><input id="transaction-search" aria-label="Search transactions" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" /></label><label className="select-wrap"><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option>All categories</option>{CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select><ChevronDown size={14} /></label></div>
              <div className="transaction-list">
                {loading ? <div className="loading-state"><LoaderCircle className="spin" size={22} /> Loading your transactions…</div>
                  : loadError ? <div className="empty-state" role="alert"><strong>Unable to load expenses</strong><p>{loadError}</p><button className="text-button" onClick={() => loadExpenses(month)}>Try again</button></div>
                  : filtered.length === 0 ? <div className="empty-state"><span className="empty-icon"><ArrowDownLeft size={22} /></span><strong>{expenses.length ? 'No matches this time' : 'A fresh start'}</strong><p>{expenses.length ? 'Try another search or category.' : `No expenses for ${monthTitle(month)} yet. Add one when you're ready.`}</p>{!expenses.length && <button className="text-button" onClick={() => setDialog({})}>Add your first expense <ArrowUpRight size={14} /></button>}</div>
                    : filtered.map((expense) => <div className="transaction-row" key={expense._id}>
                      <span className="category-icon" style={{ color: CATEGORY_META[expense.category].color, background: CATEGORY_META[expense.category].soft }}><CategoryIcon category={expense.category} /></span>
                      <span className="transaction-info"><strong>{expense.title}</strong><span>{expense.category}<i />{dateOnly(expense.date)}{expense.note ? <><i />{expense.note}</> : null}</span></span>
                      <span className="transaction-amount">−{money.format(expense.amount)}</span>
                      <div className="row-actions"><button aria-label={`Edit ${expense.title}`} onClick={() => setDialog({ expense })}><Settings2 size={15} /></button><button aria-label={`Delete ${expense.title}`} onClick={() => deleteExpense(expense)}><X size={16} /></button></div>
                    </div>)}
              </div>
              {!loading && filtered.length > 0 && <div className="list-footer"><span>Showing {filtered.length} of {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}</span><span>Sorted by newest <ChevronDown size={13} /></span></div>}
            </article>

            <aside className="panel category-panel"><div className="panel-heading category-heading"><div><span className="eyebrow">THE BREAKDOWN</span><h2>By category</h2></div><span className="period-pill">{monthTitle(month).split(' ')[0]}</span></div>
              {biggestCategory ? <div className="category-list">{Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([name, amount]) => <div className="category-item" key={name}><div className="category-line"><span className="category-name"><span className="category-dot" style={{ background: CATEGORY_META[name].color }} />{name}</span><span>{money.format(amount)}</span></div><div className="category-track"><span style={{ width: `${Math.max(3, (amount / total) * 100)}%`, background: CATEGORY_META[name].color }} /></div></div>)}</div> : <div className="category-empty"><span><Sparkles size={20} /></span><p>Your category breakdown will show up here.</p></div>}
              <div className="insight-card"><span className="insight-star"><Sparkles size={16} /></span><div><strong>{total === 0 ? 'Ready when you are' : total > BUDGET ? 'You’re over your budget' : total === BUDGET ? 'You’ve reached your budget' : budgetPercent >= 75 ? 'Keep an eye on your pace' : 'You’re finding your rhythm'}</strong><p>{total === 0 ? 'Add an expense to start seeing helpful patterns.' : total > BUDGET ? `You’ve passed your ${money.format(BUDGET)} monthly plan.` : `${money.format(Math.max(0, BUDGET - total))} of your monthly plan remains.`}</p></div></div>
              <div className="help-link"><CircleHelp size={15} /><span>Budget is a guide, not a rule.</span></div>
            </aside>
          </section>
          <footer className="page-footer"><span>Made for more mindful money moments <span className="footer-heart">♥</span></span><span>Pennywise <span>·</span> Your data stays yours</span></footer>
        </div>
      </main>
      {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      {dialog && <ExpenseDialog expense={dialog.expense} initialDate={currentMonth ? isoToday() : month + '-01'} onClose={() => setDialog(null)} onSave={saveExpense} saving={saving} />}
      {notice && <div className="toast" role="status"><Check size={17} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={15} /></button></div>}
    </div>
  );
}

export default App;
