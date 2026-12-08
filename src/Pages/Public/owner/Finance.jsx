import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import OwnerSidebar from "../../../components/OwnerSidebar";
import DashboardNav from "../../../components/DashboardNav";
import DashboardPageHeader from "../../../components/DashboardPageHeader";
import { BarChart3, CalendarDays, Ship, Wallet } from "lucide-react";
import api from "../../../services/api";
import cfhcLogo from '../../../assets/cfhc.png';
import cepetcoLogo from '../../../assets/images.jpeg';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildFinanceTrend,
  calculateFinanceMetrics,
  getFishQualityLoss,
} from "./financeAnalytics";

const MarketPricesWidget = () => {
  const { t } = useTranslation();
  const [marketData, setMarketData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMarketData = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/market-prices");
      if (!data.success || !data.data) throw new Error(data.message || t('finance.marketPrices.unavailable'));
      setMarketData(data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || t('finance.marketPrices.unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketData();
  }, []);

  if (loading) {
    return <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{t('finance.marketPrices.loading')}</section>;
  }

  if (!marketData) {
    return (
      <section className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-6" role="alert">
        <h2 className="text-lg font-bold text-slate-900">{t('finance.marketPrices.unavailable')}</h2>
        <p className="mt-2 text-sm text-slate-700">{error || t('finance.marketPrices.notGenerated')}</p>
        <button onClick={loadMarketData} className="mt-4 rounded-md bg-cyan-900 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800">{t('finance.marketPrices.tryAgain')}</button>
      </section>
    );
  }

  const fuel = marketData.fuel || {};
  const fish = Array.isArray(marketData.fish) ? marketData.fish : [];
  const hasLiveFishData = marketData.fish_source?.toLowerCase().includes("live");

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase text-cyan-800">{t('finance.marketPrices.sriLanka')}</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">{t('finance.marketPrices.marketPriceReference')}</h2>
        </div>
        <p className="text-xs text-slate-500">{t('finance.marketPrices.updated', { value: marketData.last_updated || t('finance.marketPrices.notAvailable') })}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-4">
          <h3 className="mb-3 font-bold text-slate-800">{t('finance.marketPrices.fuelPrices')} <span className="font-normal text-slate-500">{t('finance.marketPrices.lkrPerLiter')}</span></h3>
          <ul className="divide-y divide-slate-200">
            {[
              [t('finance.marketPrices.autoDiesel'), "auto_diesel", fuel.auto_diesel],
              [t('finance.marketPrices.superDiesel'), "super_diesel", fuel.super_diesel],
              [t('finance.marketPrices.keroseneOil'), "kerosene", fuel.kerosene],
            ].map(([label, key, price]) => (
              <li key={label} className="flex justify-between gap-3 py-2 text-sm">
                <span>
                  <span className="block text-slate-600">{label}</span>
                  {marketData.fuel_effective_from?.[key] && <span className="mt-0.5 block text-xs text-slate-500">{t('finance.marketPrices.effective', { value: marketData.fuel_effective_from[key] })}</span>}
                </span>
                <strong className="shrink-0 text-slate-900">{price == null ? "--" : `Rs. ${Number(price).toLocaleString()}`}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg bg-slate-50 p-4">
          <h3 className="mb-3 font-bold text-slate-800">{t('finance.marketPrices.fishPrices')} <span className="font-normal text-slate-500">{t('finance.marketPrices.lkrPerKg')}</span></h3>
          {fish.length ? (
            <ul className="divide-y divide-slate-200">
              {fish.map((item, index) => (
                <li key={`${item.name}-${index}`} className="flex justify-between gap-3 py-2 text-sm">
                  <span className="text-slate-600">{item.name}</span>
                  <strong className="shrink-0 text-slate-900">{item.price == null ? "--" : `Rs. ${Number(item.price).toLocaleString()}`}</strong>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">{t('finance.marketPrices.noFishPrices')}</p>}
        </div>
      </div>
      <div className="mt-5 border-t border-slate-200 pt-4">
        <p className="mb-3 text-xs font-bold uppercase text-slate-500">{t('finance.marketPrices.priceDataSources')}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="https://ceypetco.gov.lk/"
            target="_blank"
            rel="noreferrer"
            className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
          >
            <img
              src={cepetcoLogo}
              alt="cepetco"
              className="h-12 w-20 shrink-0 object-contain"
              loading="lazy"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{t('finance.marketPrices.ceylonPetroleum')}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{t('finance.marketPrices.officialFuelPrices')}</span>
            </span>
          </a>
          <a
            href="https://cfc.gov.lk/"
            target="_blank"
            rel="noreferrer"
            className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
          >
            <img
              src={cfhcLogo}
              alt="ceylon fishery harbor corporation"
              className="h-12 w-20 shrink-0 object-contain"
              loading="lazy"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{t('finance.marketPrices.cfhc')}</span>
              <span className="mt-0.5 block text-xs text-slate-500">
                {hasLiveFishData ? t('finance.marketPrices.liveFishFeed') : t('finance.marketPrices.fishEstimates')}
              </span>
            </span>
          </a>
        </div>
        <p className="mt-3 text-xs text-slate-500">{t('finance.marketPrices.updated', { value: marketData.last_updated || t('finance.marketPrices.notAvailable') })}</p>
      </div>
    </section>
  );
};

const localDateValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const money = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;
const expenseLabels = {
  fuel: "Fuel",
  driver_salary: "Crew / driver payments",
  ice: "Ice",
  repair_maintenance: "Maintenance",
  equipment: "Equipment",
  other: "Other",
};

const AnalyticsCard = ({ title, value, detail, icon: Icon, tone = "cyan" }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
        {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
      </div>
      {Icon && (
        <span className={`rounded-lg p-2 ${{
          cyan: "bg-cyan-50 text-cyan-700",
          rose: "bg-rose-50 text-rose-700",
          green: "bg-green-50 text-green-700",
          amber: "bg-amber-50 text-amber-700",
        }[tone] || "bg-slate-50 text-slate-700"}`}>
          <Icon size={20} aria-hidden="true" />
        </span>
      )}
    </div>
  </div>
);

const FinanceAnalyticsPanel = ({ section }) => {
  const today = new Date();
  const [startDate, setStartDate] = useState(
    localDateValue(new Date(today.getFullYear(), today.getMonth(), 1))
  );
  const [endDate, setEndDate] = useState(localDateValue(today));
  const [boatFilter, setBoatFilter] = useState("");
  const [period, setPeriod] = useState("daily");
  const [retryKey, setRetryKey] = useState(0);
  const [analytics, setAnalytics] = useState({ boats: [], entries: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadAnalytics = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/finance/analytics", {
          params: { startDate, endDate },
        });
        if (!data.success || !Array.isArray(data.data?.entries) || !Array.isArray(data.data?.boats)) {
          throw new Error("Finance analytics response was invalid.");
        }
        if (active) setAnalytics(data.data);
      } catch (requestError) {
        if (active) {
          setAnalytics({ boats: [], entries: [] });
          setError(requestError.response?.data?.message || requestError.message || "Could not load finance analytics.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAnalytics();
    return () => { active = false; };
  }, [startDate, endDate, retryKey]);

  const filteredEntries = useMemo(
    () => boatFilter
      ? analytics.entries.filter((entry) => String(entry.boatId?._id || entry.boatId || "") === boatFilter)
      : analytics.entries,
    [analytics.entries, boatFilter]
  );
  const metrics = useMemo(
    () => calculateFinanceMetrics(filteredEntries, analytics.boats),
    [filteredEntries, analytics.boats]
  );
  const trend = useMemo(
    () => buildFinanceTrend(filteredEntries, period),
    [filteredEntries, period]
  );

  const boatPeriodRows = useMemo(() => {
    const groups = new Map();
    filteredEntries.forEach((entry) => {
      const boatId = String(entry.boatId?._id || entry.boatId || "");
      if (!boatId) return;
      const date = new Date(entry.date);
      if (Number.isNaN(date.getTime())) return;
      const groupDate = period === "monthly"
        ? date.toISOString().slice(0, 7)
        : date.toISOString().slice(0, 10);
      const key = `${boatId}:${groupDate}`;
      const row = groups.get(key) || {
        boatId,
        period: groupDate,
        income: 0,
        expenses: 0,
        categories: {},
      };
      row.income += Number(entry.totalIncome) || 0;
      row.expenses += Number(entry.totalExpenses) || 0;
      (entry.expenses || []).forEach((expense) => {
        const category = expense.category || "other";
        row.categories[category] = (row.categories[category] || 0) + (Number(expense.amount) || 0);
      });
      groups.set(key, row);
    });
    const boatNames = new Map(analytics.boats.map((boat) => [
      String(boat._id),
      `${boat.boatName} (${boat.registrationNumber})`,
    ]));
    return Array.from(groups.values())
      .map((row) => ({ ...row, boatName: boatNames.get(row.boatId) || "Boat" }))
      .sort((a, b) => b.period.localeCompare(a.period) || a.boatName.localeCompare(b.boatName));
  }, [filteredEntries, analytics.boats, period]);

  const qualityRows = useMemo(() => {
    const rows = [];
    filteredEntries.forEach((entry) => {
      (entry.fishEntries || []).forEach((fish, index) => {
        if (!fish.qualityGrade && !Number(fish.spoiledQuantity)) return;
        rows.push({
          id: `${entry._id || entry.date}-${fish._id || index}`,
          date: new Date(entry.date).toLocaleDateString(),
          timestamp: new Date(entry.date).getTime(),
          fishName: fish.fishName,
          grade: fish.qualityGrade || "—",
          quantity: Number(fish.quantity) || 0,
          spoiledQuantity: Number(fish.spoiledQuantity) || 0,
          loss: getFishQualityLoss(fish).loss,
        });
      });
    });
    return rows.sort((a, b) => b.timestamp - a.timestamp);
  }, [filteredEntries]);

  const chartBoatData = metrics.boats
    .filter((boat) => !boatFilter || boat.id === boatFilter)
    .filter((boat) => boat.income !== 0 || boat.expenses !== 0)
    .map((boat) => ({ name: boat.boatName, profit: boat.profit, income: boat.income, expenses: boat.expenses }));

  if (loading) {
    return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600" aria-live="polite">
      Loading finance data…
    </div>;
  }
  if (error) {
    return <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
      <p className="font-semibold">Finance data could not be loaded</p>
      <p className="mt-1">{error}</p>
      <button className="mt-3 rounded-md bg-red-700 px-3 py-2 font-semibold text-white" onClick={() => setRetryKey((value) => value + 1)}>Retry</button>
    </div>;
  }

  return (
    <section className="mt-6 space-y-5">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-medium text-slate-700">
          Start date
          <input type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 block rounded-md border border-slate-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          End date
          <input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 block rounded-md border border-slate-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Boat
          <select value={boatFilter} onChange={(event) => setBoatFilter(event.target.value)} className="mt-1 block min-w-48 rounded-md border border-slate-300 bg-white px-3 py-2">
            <option value="">All boats</option>
            {analytics.boats.map((boat) => <option key={boat._id} value={boat._id}>{boat.boatName} ({boat.registrationNumber})</option>)}
          </select>
        </label>
        <p className="ml-auto text-xs text-slate-500">Values reflect recorded Finance entries for this period.</p>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-semibold text-slate-800">No financial records for these filters</p>
          <p className="mt-1 text-sm text-slate-500">Choose another date range or record a daily finance entry.</p>
        </div>
      ) : (
        <>
          {section === "quality" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <AnalyticsCard title="Expected revenue at recorded benchmark" value={money(metrics.expectedRevenue)} />
                <AnalyticsCard title="Actual recorded revenue" value={money(metrics.totalIncome)} />
                <AnalyticsCard title="Estimated quality / spoilage loss" value={money(metrics.qualityLoss)} tone="amber" />
                <AnalyticsCard title="Spoiled / damaged quantity" value={filteredEntries.reduce((sum, entry) =>
                  sum + (entry.fishEntries || []).reduce((fishSum, fish) => fishSum + (Number(fish.spoiledQuantity) || 0), 0), 0).toLocaleString()} />
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Loss is calculated from recorded quantities and prices. The optional expected unit price is used as the benchmark; when omitted, the recorded sale price is used. Older records without quality fields remain ungraded and are not assigned a grade.
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-4 font-bold text-slate-900">Recorded quality quantities</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {["A", "B", "C"].map((grade) => (
                      <div key={grade} className="rounded-lg bg-slate-50 p-4 text-center">
                        <p className="text-sm text-slate-500">Grade {grade}</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">{metrics.qualityByGrade[grade].toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 font-bold text-slate-900">Monthly quality summary</h3>
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-2">Month</th><th>Expected</th><th>Actual</th><th>Loss</th></tr></thead>
                    <tbody>{metrics.qualityByMonth.map((row) => <tr key={row.month} className="border-b last:border-0">
                      <td className="py-2">{row.month}</td><td>{money(row.expectedRevenue)}</td><td>{money(row.actualRevenue)}</td><td className="font-semibold text-red-700">{money(row.loss)}</td>
                    </tr>)}</tbody>
                  </table>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 font-bold text-slate-900">Daily fish quality & loss records</h3>
                {qualityRows.length ? (
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Fish</th><th>Grade</th><th>Recorded quantity</th><th>Spoiled / damaged</th><th>Estimated loss</th></tr></thead>
                    <tbody>{qualityRows.map((row) => <tr key={row.id} className="border-b last:border-0">
                      <td className="py-2">{row.date}</td><td>{row.fishName}</td><td>{row.grade}</td><td>{row.quantity.toLocaleString()}</td><td>{row.spoiledQuantity.toLocaleString()}</td><td className="font-semibold text-red-700">{money(row.loss)}</td>
                    </tr>)}</tbody>
                  </table>
                ) : <p className="text-sm text-slate-500">No quality or spoilage details have been recorded for this period.</p>}
              </div>
            </>
          )}

          {section === "boats" && (
            <>
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
                Expenses and income are assigned to a boat only when the daily finance entry has a boat selected. Existing unassigned records are excluded from boat totals. Trip records currently contain tracking data only and are not linked to sales or finance entries, so trip-wise profit is not available from existing records.
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-900">Boat profitability by {period === "monthly" ? "month" : "day"}</h3>
                  <select value={period === "monthly" ? "monthly" : "daily"} onChange={(event) => setPeriod(event.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="daily">Daily</option><option value="monthly">Monthly</option>
                  </select>
                </div>
                {boatPeriodRows.length ? (
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="border-b text-xs uppercase text-slate-500">
                      <tr><th className="py-2">Period</th><th>Boat</th><th>Income</th><th>Fuel</th><th>Ice</th><th>Crew</th><th>Maintenance</th><th>Other expenses</th><th>Total expenses</th><th>Net profit</th></tr>
                    </thead>
                    <tbody>{boatPeriodRows.map((row) => (
                      <tr key={`${row.boatId}-${row.period}`} className="border-b last:border-0">
                        <td className="py-2">{row.period}</td><td>{row.boatName}</td><td>{money(row.income)}</td>
                        <td>{money(row.categories.fuel)}</td><td>{money(row.categories.ice)}</td><td>{money(row.categories.driver_salary)}</td>
                        <td>{money(row.categories.repair_maintenance)}</td>
                        <td>{money((row.categories.equipment || 0) + (row.categories.other || 0))}</td>
                        <td>{money(row.expenses)}</td><td className={row.income - row.expenses < 0 ? "font-semibold text-red-700" : "font-semibold text-green-700"}>{money(row.income - row.expenses)}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                ) : <p className="text-sm text-slate-500">No boat-linked finance entries in this period.</p>}
                {metrics.unassignedIncome || metrics.unassignedExpenses ? (
                  <p className="mt-4 text-xs text-slate-500">Unassigned entries in this filter: income {money(metrics.unassignedIncome)}, expenses {money(metrics.unassignedExpenses)}.</p>
                ) : null}
              </div>
            </>
          )}

          {section === "analysis" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <AnalyticsCard title="Total revenue" value={money(metrics.totalIncome)} icon={BarChart3} />
                <AnalyticsCard title="Total expenses" value={money(metrics.totalExpenses)} icon={CalendarDays} tone="rose" />
                <AnalyticsCard title="Net profit" value={money(metrics.netProfit)} icon={Wallet} tone="green" />
                <AnalyticsCard title="Quality-related losses" value={money(metrics.qualityLoss)} icon={Ship} tone="amber" />
              </div>
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-900">Revenue, expenses & profit trend</h3>
                    <select value={period} onChange={(event) => setPeriod(event.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                      <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                        <YAxis />
                        <Tooltip formatter={(value) => money(value)} />
                        <Legend />
                        <Bar dataKey="income" name="Revenue" fill="#0891b2" />
                        <Bar dataKey="expenses" name="Expenses" fill="#f97316" />
                        <Line dataKey="profit" name="Net profit" stroke="#16a34a" strokeWidth={2} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-4 font-bold text-slate-900">Profitability by boat</h3>
                  {chartBoatData.length ? <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartBoatData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis />
                        <Tooltip formatter={(value) => money(value)} />
                        <Legend />
                        <Bar dataKey="income" name="Revenue" fill="#0891b2" />
                        <Bar dataKey="expenses" name="Expenses" fill="#f97316" />
                        <Bar dataKey="profit" name="Net profit" fill="#16a34a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div> : <p className="text-sm text-slate-500">No boat-linked records available for comparison.</p>}
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 font-bold text-slate-900">Recorded expense breakdown</h3>
                {Object.keys(metrics.expenseBreakdown).length ? (
                  <table className="w-full max-w-2xl text-left text-sm">
                    <tbody>{Object.entries(metrics.expenseBreakdown).map(([category, value]) => (
                      <tr key={category} className="border-b last:border-0"><th className="py-2 font-medium text-slate-700">{expenseLabels[category] || category}</th><td className="py-2 text-right font-semibold">{money(value)}</td></tr>
                    ))}</tbody>
                  </table>
                ) : <p className="text-sm text-slate-500">No expenses recorded in this period.</p>}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
};

const Finance = () => {
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState("analysis");
  const tabClass = "rounded-lg px-4 py-3 text-sm font-semibold transition-colors";
  return (
    <div data-tour="finance-page" className="flex h-screen overflow-hidden bg-slate-100 font-sans text-slate-800">
      <OwnerSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <DashboardNav />
        <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-6">
          <DashboardPageHeader
            eyebrow={t('finance.eyebrow')}
            title={t('finance.title')}
            description={t('finance.description')}
            icon={Wallet}
            theme="green"
          />

          <nav aria-label="Finance sections" className="mt-6 flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2">
            <Link to="/owner/finance/daily" className={`${tabClass} whitespace-nowrap text-slate-600 hover:bg-slate-100`}>
              {t("finance.tabs.daily", "Daily Finance")}
            </Link>
            <Link to="/owner/finance/monthly" className={`${tabClass} whitespace-nowrap text-slate-600 hover:bg-slate-100`}>
              {t("finance.tabs.monthly", "Monthly Finance")}
            </Link>
            {[
              ["quality", t("finance.tabs.quality", "Fish Quality & Loss")],
              ["boats", t("finance.tabs.boats", "Boat Profitability")],
              ["analysis", t("finance.tabs.analysis", "Financial Analysis")],
            ].map(([section, label]) => (
              <button
                key={section}
                type="button"
                aria-pressed={activeSection === section}
                onClick={() => setActiveSection(section)}
                className={`${tabClass} whitespace-nowrap ${activeSection === section ? "bg-cyan-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {label}
              </button>
            ))}
          </nav>
          <FinanceAnalyticsPanel section={activeSection} />
          <MarketPricesWidget />
        </div>
        </main>
      </div>
    </div>
  );
};

export default Finance;