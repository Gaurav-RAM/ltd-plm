const Style = require('../models/Style');
const Sample = require('../models/Sample');
const CostingScenario = require('../models/CostingScenario');

// Small Phase 4 reporting surface. Intentionally computed in-process —
// the dataset is small enough that a dedicated analytics pipeline would be
// overkill at launch. If volume grows we swap these for pre-aggregated
// collections without changing the API shape.

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const daysBetween = (a, b) => Math.max(0, (b.getTime() - a.getTime()) / MS_PER_DAY);
const round2 = (n) => Math.round(n * 100) / 100;

// Approval SLA: how long styles sit between createdAt and approvedAt.
exports.approvalSLA = async (_req, res) => {
  try {
    const styles = await Style.find({
      status: { $in: ['approved', 'under_review', 'submitted', 'rejected'] },
    }).select('status createdAt approvedAt submittedAt').lean();

    let approvedDurations = [];
    let inFlight = 0;
    for (const s of styles) {
      if (s.status === 'approved' && s.approvedAt && s.createdAt) {
        approvedDurations.push(daysBetween(new Date(s.createdAt), new Date(s.approvedAt)));
      } else if (s.status === 'submitted' || s.status === 'under_review') {
        inFlight += 1;
      }
    }
    approvedDurations.sort((a, b) => a - b);
    const median = approvedDurations.length
      ? approvedDurations[Math.floor(approvedDurations.length / 2)]
      : 0;
    const p90 = approvedDurations.length
      ? approvedDurations[Math.min(approvedDurations.length - 1,
        Math.floor(approvedDurations.length * 0.9))]
      : 0;
    const avg = approvedDurations.length
      ? approvedDurations.reduce((a, b) => a + b, 0) / approvedDurations.length
      : 0;

    res.json({
      approvedCount: approvedDurations.length,
      inFlightCount: inFlight,
      medianDays: round2(median),
      p90Days: round2(p90),
      avgDays: round2(avg),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Sample round-trip counts, grouped by sample type.
exports.sampleRounds = async (_req, res) => {
  try {
    const samples = await Sample.find({})
      .select('sampleType round status style').lean();

    const byType = {};
    const perStyle = {};
    for (const s of samples) {
      byType[s.sampleType] = byType[s.sampleType] || { total: 0, approved: 0 };
      byType[s.sampleType].total += 1;
      if (s.status === 'approved') byType[s.sampleType].approved += 1;

      const k = String(s.style);
      perStyle[k] = Math.max(perStyle[k] || 0, s.round || 1);
    }

    const roundsPerStyle = Object.values(perStyle);
    roundsPerStyle.sort((a, b) => a - b);
    const avgRounds = roundsPerStyle.length
      ? roundsPerStyle.reduce((a, b) => a + b, 0) / roundsPerStyle.length
      : 0;
    const maxRounds = roundsPerStyle.length ? roundsPerStyle[roundsPerStyle.length - 1] : 0;

    res.json({
      totalSamples: samples.length,
      stylesWithSamples: roundsPerStyle.length,
      avgRoundsPerStyle: round2(avgRounds),
      maxRoundsPerStyle: maxRounds,
      byType,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Costing variance: FOB range across scenarios per style.
exports.costingVariance = async (_req, res) => {
  try {
    const scenarios = await CostingScenario.find({})
      .select('style fob totalCost scenarioName').lean();

    const perStyle = {};
    for (const c of scenarios) {
      const k = String(c.style);
      const fob = Number(c.fob || c.totalCost || 0);
      if (!fob) continue;
      perStyle[k] = perStyle[k] || { fobs: [], count: 0 };
      perStyle[k].fobs.push(fob);
      perStyle[k].count += 1;
    }

    const rows = [];
    for (const [styleId, data] of Object.entries(perStyle)) {
      if (data.fobs.length < 2) continue;
      const min = Math.min(...data.fobs);
      const max = Math.max(...data.fobs);
      const avg = data.fobs.reduce((a, b) => a + b, 0) / data.fobs.length;
      rows.push({
        styleId,
        scenarioCount: data.count,
        minFob: round2(min),
        maxFob: round2(max),
        avgFob: round2(avg),
        spread: round2(max - min),
        spreadPct: round2(((max - min) / avg) * 100),
      });
    }

    rows.sort((a, b) => b.spreadPct - a.spreadPct);
    res.json({
      stylesWithMultipleScenarios: rows.length,
      topVariance: rows.slice(0, 20),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
