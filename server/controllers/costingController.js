const CostingScenario = require('../models/CostingScenario');
const BOM = require('../models/BOM');
const Style = require('../models/Style');
const {
  SECTION_ORDER,
  selectedUnitCost,
  lineSubtotal,
  sectionBreakdown,
} = require('../utils/costingAggregation');

function recalcTotals(scenario, style) {
  const materialCost = scenario.lineItems.reduce((sum, item) => sum + lineSubtotal(item), 0);
  scenario.totalFOB = materialCost + (scenario.laborCost || 0);
  const overhead = scenario.totalFOB * ((scenario.overheadPercent || 0) / 100);
  const duty = scenario.totalFOB * ((scenario.dutyPercent || 0) / 100);
  scenario.totalLanded = scenario.totalFOB + overhead + (scenario.freightCost || 0) + duty;
  if (style?.sellPrice) {
    scenario.margin = Number(((style.sellPrice - scenario.totalLanded) / style.sellPrice * 100).toFixed(1));
  }
  return { materialCost, overhead, duty };
}

exports.getScenarios = async (req, res) => {
  try {
    // F2 fix: vendors can only see scenarios for allocated styles, and
    // within those styles only their own vendor's submitted scenarios.
    if (req.vendorScope) {
      const allowed = req.vendorScope.styleIds || [];
      if (!allowed.includes(String(req.params.styleId))) {
        return res.json([]);
      }
    }

    const query = { style: req.params.styleId };
    if (req.user.role === 'vendor' && req.user.vendorId) {
      query.vendor = req.user.vendorId;
    }

    const scenarios = await CostingScenario.find(query)
      .populate('vendor', 'vendorCode companyName')
      .populate('submittedBy', 'name')
      .sort('-updatedAt');
    res.json(scenarios);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getScenario = async (req, res) => {
  try {
    const scenario = await CostingScenario.findById(req.params.id)
      .populate('vendor', 'vendorCode companyName')
      .populate('lineItems.fabricRef', 'fabricId name')
      .populate('lineItems.trimRef', 'trimId name');
    if (!scenario) return res.status(404).json({ message: 'Scenario not found' });

    // F2 fix: vendors can only read their own scenarios on allocated styles.
    if (req.vendorScope) {
      const allowed = req.vendorScope.styleIds || [];
      const ownerId = scenario.vendor?._id?.toString() || scenario.vendor?.toString();
      const scenarioStyle = scenario.style?.toString();
      const isOwner = req.user.vendorId && ownerId === req.user.vendorId.toString();
      if (!allowed.includes(scenarioStyle) || !isOwner) {
        return res.status(404).json({ message: 'Scenario not found' });
      }
    }

    res.json(scenario);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBreakdown = async (req, res) => {
  try {
    const scenario = await CostingScenario.findById(req.params.id)
      .populate('vendor', 'vendorCode companyName')
      .populate('lineItems.fabricRef', 'fabricId name')
      .populate('lineItems.trimRef', 'trimId name');
    if (!scenario) return res.status(404).json({ message: 'Scenario not found' });
    const style = await Style.findById(scenario.style, 'styleNo description sellPrice retailPrice colours');

    const grouped = {};
    for (const item of scenario.lineItems) {
      const key = item.bomSection || 'Other';
      if (!grouped[key]) grouped[key] = { name: key, items: [], subtotal: 0 };
      const unitCost = selectedUnitCost(item);
      const subtotal = lineSubtotal(item);
      grouped[key].items.push({
        _id: item._id,
        description: item.description,
        qty: item.qty,
        unit: item.unit,
        fabricRef: item.fabricRef,
        trimRef: item.trimRef,
        options: item.options,
        selectedOption: item.selectedOption,
        unitCost,
        subtotal,
        colorwayOverrides: item.colorwayOverrides,
      });
      grouped[key].subtotal += subtotal;
    }

    const sections = SECTION_ORDER
      .filter(n => grouped[n])
      .map(n => grouped[n])
      .concat(Object.values(grouped).filter(g => !SECTION_ORDER.includes(g.name)));

    const materialCost = sections.reduce((s, sec) => s + sec.subtotal, 0);
    const overhead = scenario.totalFOB * ((scenario.overheadPercent || 0) / 100);
    const duty = scenario.totalFOB * ((scenario.dutyPercent || 0) / 100);

    res.json({
      scenario: {
        _id: scenario._id,
        style: scenario.style,
        vendor: scenario.vendor,
        version: scenario.version,
        status: scenario.status,
        laborCost: scenario.laborCost,
        overheadPercent: scenario.overheadPercent,
        freightCost: scenario.freightCost,
        dutyPercent: scenario.dutyPercent,
        totalFOB: scenario.totalFOB,
        totalLanded: scenario.totalLanded,
        margin: scenario.margin,
        notes: scenario.notes,
      },
      style,
      sections,
      composition: {
        materialCost,
        labor: scenario.laborCost || 0,
        overhead,
        freight: scenario.freightCost || 0,
        duty,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createScenario = async (req, res) => {
  try {
    const scenario = await CostingScenario.create(req.body);
    res.status(201).json(scenario);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateScenario = async (req, res) => {
  try {
    const scenario = await CostingScenario.findById(req.params.id);
    if (!scenario) return res.status(404).json({ message: 'Scenario not found' });
    Object.assign(scenario, req.body);

    const style = await Style.findById(scenario.style);
    recalcTotals(scenario, style);

    await scenario.save();
    res.json(scenario);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.generateFromBOM = async (req, res) => {
  try {
    const bom = await BOM.findOne({ styleId: req.params.styleId });
    if (!bom) return res.status(404).json({ message: 'BOM not found' });

    const lineItems = [];
    for (const section of bom.sections) {
      for (const item of section.items) {
        lineItems.push({
          bomItemId: item._id,
          bomSection: section.sectionName,
          description: item.description || '',
          qty: item.qty || 1,
          unit: item.unit || '',
          fabricRef: item.fabricRef,
          trimRef: item.trimRef,
          options: [{ optionName: 'Default', unitCost: 0, currency: 'USD' }],
        });
      }
    }

    const existingCount = await CostingScenario.countDocuments({ style: req.params.styleId, vendor: req.body.vendorId });
    const scenario = await CostingScenario.create({
      style: req.params.styleId,
      vendor: req.body.vendorId || null,
      version: existingCount + 1,
      lineItems,
    });

    res.status(201).json(scenario);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.compareScenarios = async (req, res) => {
  try {
    const scenarios = await CostingScenario.find({ style: req.params.styleId })
      .populate('vendor', 'vendorCode companyName')
      .sort('totalLanded')
      .lean();
    const style = await Style.findById(req.params.styleId, 'styleNo description sellPrice retailPrice');

    const enriched = scenarios.map(sc => {
      const sections = sectionBreakdown(sc);
      const materialCost = Object.values(sections).reduce((s, v) => s + v, 0);
      const overhead = (sc.totalFOB || 0) * ((sc.overheadPercent || 0) / 100);
      const duty = (sc.totalFOB || 0) * ((sc.dutyPercent || 0) / 100);
      return {
        ...sc,
        sectionBreakdown: sections,
        materialCost,
        overheadValue: overhead,
        dutyValue: duty,
      };
    });

    res.json({ scenarios: enriched, style, sectionOrder: SECTION_ORDER });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
