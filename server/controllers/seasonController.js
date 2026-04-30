const Season = require('../models/Season');
const Style = require('../models/Style');
const CostingScenario = require('../models/CostingScenario');
const {
  SECTION_ORDER,
  pickScenario,
  sectionBreakdown,
  componentAggregation,
} = require('../utils/costingAggregation');

exports.getCostingRollup = async (req, res) => {
  try {
    const season = await Season.findById(req.params.id);
    if (!season) return res.status(404).json({ message: 'Season not found' });

    const detail = req.query.detail === '1' || req.query.detail === 'true';

    const styles = await Style.find({ season: season._id }, 'styleNo description sellPrice retailPrice status');
    const styleIds = styles.map(s => s._id);
    const scenarioQuery = CostingScenario.find({ style: { $in: styleIds } })
      .populate('vendor', 'vendorCode companyName');
    if (detail) {
      scenarioQuery
        .populate('lineItems.fabricRef', 'fabricId name')
        .populate('lineItems.trimRef', 'trimId name');
    }
    const allScenarios = await scenarioQuery.lean();

    const scenariosByStyle = new Map();
    for (const sc of allScenarios) {
      const list = scenariosByStyle.get(String(sc.style)) || [];
      list.push(sc);
      scenariosByStyle.set(String(sc.style), list);
    }

    let totalFOB = 0, totalLanded = 0, marginSum = 0, marginCount = 0, withSelected = 0;
    const aggBySection = Object.fromEntries(SECTION_ORDER.map(n => [n, 0]));
    const rows = [];
    const pickedScenarios = [];

    for (const style of styles) {
      const list = scenariosByStyle.get(String(style._id)) || [];
      const picked = pickScenario(list);
      const sb = sectionBreakdown(picked);
      if (picked) {
        if (picked.status === 'selected') withSelected++;
        totalFOB += picked.totalFOB || 0;
        totalLanded += picked.totalLanded || 0;
        if (picked.margin != null) { marginSum += Number(picked.margin) || 0; marginCount++; }
        for (const k of Object.keys(sb)) aggBySection[k] = (aggBySection[k] || 0) + sb[k];
        pickedScenarios.push({ ...picked, style: { _id: style._id, styleNo: style.styleNo } });
      }
      rows.push({
        styleId: style._id,
        styleNo: style.styleNo,
        description: style.description,
        status: style.status,
        sellPrice: style.sellPrice,
        vendor: picked?.vendor || null,
        scenarioId: picked?._id || null,
        scenarioStatus: picked?.status || null,
        totalFOB: picked?.totalFOB || 0,
        totalLanded: picked?.totalLanded || 0,
        margin: picked?.margin ?? null,
        sectionBreakdown: sb,
      });
    }

    const n = styles.length || 1;
    const response = {
      season,
      styles: rows,
      aggregates: {
        styleCount: styles.length,
        avgFOB: totalFOB / n,
        avgLanded: totalLanded / n,
        avgMargin: marginCount ? marginSum / marginCount : 0,
        pctSelected: styles.length ? (withSelected / styles.length) * 100 : 0,
        bySection: aggBySection,
      },
    };

    if (detail) {
      response.componentAggregation = componentAggregation(pickedScenarios, {
        byFabric: true,
        byTrim: true,
        byVendor: true,
      });
    }

    res.json(response);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSeasons = async (req, res) => {
  try {
    const { status, year } = req.query;
    const query = {};
    if (status) query.status = status;
    if (year) query.year = Number(year);
    const seasons = await Season.find(query).sort('-year -code');
    res.json(seasons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSeason = async (req, res) => {
  try {
    const season = await Season.findById(req.params.id);
    if (!season) return res.status(404).json({ message: 'Season not found' });
    res.json(season);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createSeason = async (req, res) => {
  try {
    const season = await Season.create(req.body);
    res.status(201).json(season);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Season code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.updateSeason = async (req, res) => {
  try {
    const season = await Season.findById(req.params.id);
    if (!season) return res.status(404).json({ message: 'Season not found' });
    Object.assign(season, req.body);
    await season.save();
    res.json(season);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSeason = async (req, res) => {
  try {
    const season = await Season.findById(req.params.id);
    if (!season) return res.status(404).json({ message: 'Season not found' });
    await season.deleteOne();
    res.json({ message: 'Season removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
