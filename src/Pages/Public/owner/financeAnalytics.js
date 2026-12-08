const amount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const dateKey = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const monthKey = (value) => dateKey(value).slice(0, 7);

const isoWeekKey = (value) => {
  const date = new Date(`${dateKey(value)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "";
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
};

export const getFishQualityLoss = (fish) => {
  const quantity = amount(fish.quantity);
  const spoiledQuantity = amount(fish.spoiledQuantity);
  const salePrice = amount(fish.pricePerUnit);
  const benchmarkPrice =
    fish.expectedPricePerUnit == null || fish.expectedPricePerUnit === ""
      ? salePrice
      : amount(fish.expectedPricePerUnit);
  const actualRevenue = amount(fish.totalPrice) || quantity * salePrice;
  const expectedRevenue = (quantity + spoiledQuantity) * benchmarkPrice;
  const spoiledLoss = spoiledQuantity * benchmarkPrice;
  const gradeDiscount =
    fish.qualityGrade && fish.qualityGrade !== "A"
      ? Math.max(benchmarkPrice - salePrice, 0) * quantity
      : 0;

  return {
    quantity,
    spoiledQuantity,
    expectedRevenue,
    actualRevenue,
    spoiledLoss,
    gradeDiscount,
    loss: Math.max(expectedRevenue - actualRevenue, 0),
  };
};

export const calculateFinanceMetrics = (entries, boats) => {
  const boatMap = new Map(boats.map((boat) => [String(boat._id), {
    id: String(boat._id),
    boatName: boat.boatName,
    registrationNumber: boat.registrationNumber,
    income: 0,
    expenses: 0,
    profit: 0,
    expenseBreakdown: {},
  }]));
  const qualityByGrade = { A: 0, B: 0, C: 0 };
  const qualityByMonth = {};
  const dailyQuality = {};
  const expenseBreakdown = {};
  let totalIncome = 0;
  let totalExpenses = 0;
  let qualityLoss = 0;
  let expectedRevenue = 0;
  let unassignedIncome = 0;
  let unassignedExpenses = 0;

  entries.forEach((entry) => {
    const income = amount(entry.totalIncome);
    const expenses = amount(entry.totalExpenses);
    totalIncome += income;
    totalExpenses += expenses;

    const boatId = entry.boatId?._id || entry.boatId;
    const boat = boatMap.get(String(boatId || ""));
    if (boat) {
      boat.income += income;
      boat.expenses += expenses;
    } else {
      unassignedIncome += income;
      unassignedExpenses += expenses;
    }

    (entry.expenses || []).forEach((expense) => {
      const category = expense.category || "other";
      const expenseAmount = amount(expense.amount);
      expenseBreakdown[category] = (expenseBreakdown[category] || 0) + expenseAmount;
      if (boat) {
        boat.expenseBreakdown[category] =
          (boat.expenseBreakdown[category] || 0) + expenseAmount;
      }
    });

    const key = monthKey(entry.date);
    if (key) {
      qualityByMonth[key] ||= { month: key, expectedRevenue: 0, actualRevenue: 0, loss: 0, spoiledQuantity: 0 };
    }
    const day = dateKey(entry.date);
    if (day) {
      dailyQuality[day] ||= { date: day, loss: 0, spoiledQuantity: 0 };
    }

    (entry.fishEntries || []).forEach((fish) => {
      const metrics = getFishQualityLoss(fish);
      if (fish.qualityGrade && qualityByGrade[fish.qualityGrade] !== undefined) {
        qualityByGrade[fish.qualityGrade] += metrics.quantity;
      }
      expectedRevenue += metrics.expectedRevenue;
      qualityLoss += metrics.loss;
      if (key) {
        qualityByMonth[key].expectedRevenue += metrics.expectedRevenue;
        qualityByMonth[key].actualRevenue += metrics.actualRevenue;
        qualityByMonth[key].loss += metrics.loss;
        qualityByMonth[key].spoiledQuantity += metrics.spoiledQuantity;
      }
      if (day) {
        dailyQuality[day].loss += metrics.loss;
        dailyQuality[day].spoiledQuantity += metrics.spoiledQuantity;
      }
    });
  });

  const boatsSummary = Array.from(boatMap.values()).map((boat) => ({
    ...boat,
    profit: boat.income - boat.expenses,
  }));

  return {
    totalIncome,
    totalExpenses,
    netProfit: totalIncome - totalExpenses,
    qualityLoss,
    expectedRevenue,
    qualityByGrade,
    qualityByMonth: Object.values(qualityByMonth).sort((a, b) => a.month.localeCompare(b.month)),
    dailyQuality: Object.values(dailyQuality).sort((a, b) => a.date.localeCompare(b.date)),
    expenseBreakdown,
    boats: boatsSummary,
    unassignedIncome,
    unassignedExpenses,
  };
};

export const buildFinanceTrend = (entries, period) => {
  const groups = new Map();
  entries.forEach((entry) => {
    const key =
      period === "monthly"
        ? monthKey(entry.date)
        : period === "weekly"
          ? isoWeekKey(entry.date)
          : dateKey(entry.date);
    if (!key) return;
    const group = groups.get(key) || { period: key, income: 0, expenses: 0, profit: 0 };
    group.income += amount(entry.totalIncome);
    group.expenses += amount(entry.totalExpenses);
    group.profit = group.income - group.expenses;
    groups.set(key, group);
  });
  return Array.from(groups.values()).sort((a, b) => a.period.localeCompare(b.period));
};
