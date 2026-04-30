const COMMON_LABELS = {
  status: 'Status',
  description: 'Description',
  name: 'Name',
  notes: 'Notes',
  tags: 'Tags',
  createdBy: 'Created By',
  updatedBy: 'Updated By',
  images: 'Images',
  referenceImage: 'Reference Image',
};

const ENTITY_LABELS = {
  Style: {
    styleNo: 'Style Number',
    designNo: 'Design Number',
    label: 'Label',
    brand: 'Brand',
    story: 'Story',
    license: 'License',
    department: 'Department',
    designer: 'Designer',
    category: 'Category',
    subCategory: 'Sub-Category',
    type: 'Type',
    subType: 'Sub-Type',
    gender: 'Gender',
    season: 'Season',
    collection: 'Collection',
    costCenter: 'Cost Center',
    sellPrice: 'Sell Price',
    retailPrice: 'Retail Price',
    altRetailPrice: 'Alternate Retail Price',
    sizeScaleName: 'Size Scale',
    sizes: 'Sizes',
    tariff: 'Tariff Code',
    colours: 'Colours',
  },

  Fabric: {
    fabricId: 'Fabric ID',
    supplierFabricId: 'Supplier Fabric ID',
    construction: 'Construction',
    fiberContent: 'Fiber Content',
    weightGSM: 'Weight (GSM)',
    yarnCount: 'Yarn Count',
    finish: 'Finish',
    stretchPercent: 'Stretch %',
    cuttableWidth: 'Cuttable Width',
    width: 'Width',
    primaryMill: 'Primary Mill',
    supplier: 'Supplier',
    price: 'Price',
    priceCurrency: 'Currency',
    moq: 'Minimum Order Qty',
    mcq: 'Minimum Color Qty',
    leadTimeDays: 'Lead Time (Days)',
    qualityRating: 'Quality Rating',
    colorways: 'Colorways',
    testResults: 'Test Results',
    approvedBy: 'Approved By',
  },

  Trim: {
    trimId: 'Trim ID',
    type: 'Trim Type',
    material: 'Material',
    size: 'Size',
    finish: 'Finish',
    supplier: 'Supplier',
    colorways: 'Colorways',
    qualityAttributes: 'Quality Attributes',
  },

  Artwork: {
    artworkId: 'Artwork ID',
    type: 'Artwork Type',
    files: 'Files',
    colours: 'Colours',
    dimensions: 'Dimensions',
    placement: 'Placement',
    approvedBy: 'Approved By',
    season: 'Season',
    collection: 'Collection',
    vendor: 'Vendor',
    submittedByVendor: 'Submitted by Vendor',
  },

  BOM: {
    styleId: 'Style',
    sections: 'BOM Sections',
    makeNotes: 'Make Notes',
  },

  Vendor: {
    vendorCode: 'Vendor Code',
    companyName: 'Company Name',
    contactPerson: 'Contact Person',
    email: 'Email',
    phone: 'Phone',
    address: 'Address',
    capabilities: 'Capabilities',
    certifications: 'Certifications',
    paymentTerms: 'Payment Terms',
    leadTimeDays: 'Lead Time (Days)',
    rating: 'Rating',
    portalUserId: 'Portal User',
  },

  Mill: {
    millCode: 'Mill Code',
    companyName: 'Company Name',
    contactPerson: 'Contact Person',
    email: 'Email',
    phone: 'Phone',
    address: 'Address',
    capabilities: 'Capabilities',
    certifications: 'Certifications',
    rating: 'Rating',
  },

  Season: {
    code: 'Season Code',
    year: 'Year',
    seasonType: 'Season Type',
    startDate: 'Start Date',
    endDate: 'End Date',
    collections: 'Collections',
  },

  Color: {
    code: 'Color Code',
    hexCode: 'Hex Code',
    pantoneRef: 'Pantone Reference',
    category: 'Color Category',
  },

  Sample: {
    style: 'Style',
    vendor: 'Vendor',
    sampleType: 'Sample Type',
    round: 'Round',
    requestedDate: 'Requested Date',
    receivedDate: 'Received Date',
    reviewedBy: 'Reviewed By',
    reviewedDate: 'Reviewed Date',
    overallNotes: 'Overall Notes',
  },

  CostingScenario: {
    style: 'Style',
    vendor: 'Vendor',
    version: 'Version',
    lineItems: 'Line Items',
    laborCost: 'Labour Cost',
    overheadPercent: 'Overhead %',
    freightCost: 'Freight Cost',
    dutyPercent: 'Duty %',
    totalFOB: 'Total FOB',
    totalLanded: 'Total Landed Cost',
    margin: 'Margin',
    submittedBy: 'Submitted By',
    submittedDate: 'Submitted Date',
  },

  FabricMillSource: {
    fabric: 'Fabric',
    mill: 'Mill',
    supplierFabricId: 'Supplier Fabric ID',
    price: 'Price',
    priceCurrency: 'Currency',
    moq: 'Minimum Order Qty',
    mcq: 'Minimum Color Qty',
    leadTimeDays: 'Lead Time (Days)',
    qualityRating: 'Quality Rating',
  },
};

function camelToTitle(str) {
  return str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/^./, s => s.toUpperCase());
}

export function getFieldLabel(entityType, field) {
  if (field === '_all') return '';
  const entityMap = ENTITY_LABELS[entityType] || {};
  return entityMap[field] || COMMON_LABELS[field] || camelToTitle(field);
}
