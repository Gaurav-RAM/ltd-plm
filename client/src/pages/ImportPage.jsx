import { useState } from 'react';
import {
  Card, Upload, Button, Select, Table, Alert, Space, Typography, Row, Col,
  Steps, Result, Spin, Tag, Divider, message, Radio,
} from 'antd';
import {
  InboxOutlined, DownloadOutlined, UploadOutlined,
  FileExcelOutlined, FileZipOutlined, CheckCircleOutlined,
} from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { importAPI } from '../api/services';

const { Dragger } = Upload;
const { Title, Text } = Typography;

const TYPE_OPTIONS = [
  { value: 'styles', label: 'Styles' },
  { value: 'fabrics', label: 'Fabrics' },
  { value: 'trims', label: 'Trims' },
  { value: 'artworks', label: 'Artworks' },
  { value: 'seasons', label: 'Seasons' },
  { value: 'colors', label: 'Colors' },
  { value: 'vendors', label: 'Vendors' },
];

const PREVIEW_COLUMNS = {
  styles: ['styleNo', 'description', 'brand', 'category', 'designer', 'gender', 'department'],
  fabrics: ['fabricId', 'supplierFabricId', 'name', 'construction', 'fiberContent', 'weightGSM', 'mill', 'price', 'moq'],
  trims: ['trimId', 'name', 'type', 'material', 'size', 'supplier'],
  artworks: ['artworkId', 'name', 'type', 'dimensions', 'placement', 'tags'],
  seasons: ['code', 'name', 'year', 'seasonType', 'status', 'startDate', 'endDate'],
  colors: ['code', 'name', 'hexCode', 'pantoneRef', 'category', 'status'],
  vendors: ['vendorCode', 'companyName', 'contactPerson', 'email', 'phone', 'country', 'status'],
};

export default function ImportPage() {
  const [entityType, setEntityType] = useState('styles');
  const [importMode, setImportMode] = useState('full');
  const [xlsxFile, setXlsxFile] = useState(null);
  const [zipFile, setZipFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState(null);

  const isImagesOnly = entityType === 'styles' && importMode === 'images';

  const handleDownloadTemplate = async () => {
    try {
      const res = await importAPI.downloadTemplate(entityType);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${entityType}-template.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      message.error('Failed to download template');
    }
  };

  const handleXlsxSelect = (file) => {
    setXlsxFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        setPreviewData(rows);
        if (rows.length > 0) setCurrentStep(1);
      } catch {
        message.error('Failed to parse XLSX file');
      }
    };
    reader.readAsArrayBuffer(file);
    return false;
  };

  const handleImport = async () => {
    if (isImagesOnly) {
      if (!zipFile) return message.warning('Please upload a ZIP file first');
      setImporting(true);
      setCurrentStep(2);
      try {
        const formData = new FormData();
        formData.append('images', zipFile);
        const res = await importAPI.importStyleImages(formData);
        setResults(res.data);
        setCurrentStep(3);
        message.success('Image import completed');
      } catch (err) {
        message.error(err.response?.data?.message || 'Image import failed');
        setCurrentStep(0);
      } finally {
        setImporting(false);
      }
      return;
    }

    if (!xlsxFile) return message.warning('Please upload an XLSX file first');
    setImporting(true);
    setCurrentStep(2);
    try {
      const formData = new FormData();
      formData.append('file', xlsxFile);
      if (zipFile) formData.append('images', zipFile);

      let res;
      switch (entityType) {
        case 'styles': res = await importAPI.importStyles(formData); break;
        case 'fabrics': res = await importAPI.importFabrics(formData); break;
        case 'trims': res = await importAPI.importTrims(formData); break;
        case 'artworks': res = await importAPI.importArtworks(formData); break;
        case 'seasons': res = await importAPI.importSeasons(formData); break;
        case 'colors': res = await importAPI.importColors(formData); break;
        case 'vendors': res = await importAPI.importVendors(formData); break;
      }
      setResults(res.data);
      setCurrentStep(3);
      message.success('Import completed');
    } catch (err) {
      message.error(err.response?.data?.message || 'Import failed');
      setCurrentStep(1);
    } finally {
      setImporting(false);
    }
  };

  const handleReset = () => {
    setXlsxFile(null);
    setZipFile(null);
    setPreviewData([]);
    setCurrentStep(0);
    setResults(null);
  };

  const columns = PREVIEW_COLUMNS[entityType]?.map(key => ({
    title: key, dataIndex: key, key, ellipsis: true,
  })) || [];

  const stepsItems = isImagesOnly
    ? [{ title: 'Upload ZIP' }, { title: 'Importing' }, { title: 'Complete' }]
    : [{ title: 'Upload File' }, { title: 'Preview' }, { title: 'Importing' }, { title: 'Complete' }];

  const completedStep = isImagesOnly ? 2 : 3;

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>Bulk Data Import</Title>

      <Steps current={currentStep} style={{ marginBottom: 32 }} items={stepsItems} />

      {currentStep < completedStep && (
        <Row gutter={24}>
          <Col xs={24} lg={16}>
            <Card title="Upload Data" style={{ marginBottom: 16 }}>
              <Space direction="vertical" style={{ width: '100%' }} size="large">
                <div>
                  <Text strong>Entity Type</Text>
                  <Select
                    value={entityType}
                    onChange={(v) => { setEntityType(v); setImportMode('full'); handleReset(); }}
                    options={TYPE_OPTIONS}
                    style={{ width: 200, marginLeft: 12 }}
                  />
                  {!isImagesOnly && (
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={handleDownloadTemplate}
                      style={{ marginLeft: 12 }}
                    >
                      Download Template
                    </Button>
                  )}
                </div>

                {entityType === 'styles' && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>Import Mode</Text>
                    <Radio.Group
                      value={importMode}
                      onChange={(e) => { setImportMode(e.target.value); handleReset(); }}
                      optionType="button"
                      buttonStyle="solid"
                    >
                      <Radio.Button value="full">Full Import (XLSX + Images)</Radio.Button>
                      <Radio.Button value="images">Images Only (ZIP)</Radio.Button>
                    </Radio.Group>
                  </div>
                )}

                {!isImagesOnly && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>
                      <FileExcelOutlined /> Spreadsheet (XLSX) *
                    </Text>
                    <Dragger
                      accept=".xlsx,.xls"
                      maxCount={1}
                      beforeUpload={handleXlsxSelect}
                      onRemove={() => { setXlsxFile(null); setPreviewData([]); setCurrentStep(0); }}
                      fileList={xlsxFile ? [xlsxFile] : []}
                    >
                      <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                      <p className="ant-upload-text">Click or drag XLSX file here</p>
                      <p className="ant-upload-hint">
                        Upload a spreadsheet with your {entityType} data. Download the template above for the correct format.
                      </p>
                    </Dragger>
                  </div>
                )}

                {(entityType === 'styles') && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>
                      <FileZipOutlined /> Images ZIP {isImagesOnly ? '*' : '(optional)'}
                    </Text>
                    <Dragger
                      accept=".zip"
                      maxCount={1}
                      beforeUpload={(file) => { setZipFile(file); return false; }}
                      onRemove={() => setZipFile(null)}
                      fileList={zipFile ? [zipFile] : []}
                    >
                      <p className="ant-upload-drag-icon"><FileZipOutlined /></p>
                      <p className="ant-upload-text">Click or drag ZIP file here</p>
                      <p className="ant-upload-hint">
                        Name each image file to match its styleNo (e.g. STY-001.jpg). Images will be linked automatically.
                      </p>
                    </Dragger>
                  </div>
                )}

                {isImagesOnly && zipFile && (
                  <Button
                    type="primary"
                    size="large"
                    icon={<UploadOutlined />}
                    onClick={handleImport}
                    loading={importing}
                    block
                  >
                    Import Images
                  </Button>
                )}
              </Space>
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card title="Import Guide" style={{ marginBottom: 16 }}>
              <Space direction="vertical" size="small">
                {isImagesOnly ? (
                  <>
                    <Text>1. Upload a ZIP file containing your images</Text>
                    <Text>2. Each image filename must match an existing styleNo</Text>
                    <Text>3. Supported formats: JPEG, PNG, GIF, WebP, SVG</Text>
                    <Text>4. Click "Import Images" to upload</Text>
                    <Divider style={{ margin: '12px 0' }} />
                    <Text type="secondary">
                      Example: If you have a style with styleNo "STY-001", name the image "STY-001.jpg" in the ZIP.
                      Images are added to existing styles only.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text>1. Select the entity type to import</Text>
                    <Text>2. Download the template for the correct column format</Text>
                    <Text>3. Fill in your data and upload the XLSX file</Text>
                    <Text>4. For styles, optionally add a ZIP of images</Text>
                    <Text>5. Preview your data, then click Import</Text>
                    <Divider style={{ margin: '12px 0' }} />
                    <Text type="secondary">
                      Existing records (matched by styleNo / fabricId / trimId / artworkId / code / vendorCode) will be updated. New records will be created.
                    </Text>
                  </>
                )}
              </Space>
            </Card>
          </Col>
        </Row>
      )}

      {!isImagesOnly && currentStep === 1 && previewData.length > 0 && (
        <Card
          title={`Preview (${previewData.length} rows)`}
          style={{ marginBottom: 16 }}
          extra={
            <Button type="primary" icon={<UploadOutlined />} onClick={handleImport} loading={importing}>
              Start Import
            </Button>
          }
        >
          <Table
            dataSource={previewData}
            columns={columns}
            rowKey={(_, i) => i}
            size="small"
            scroll={{ x: 800 }}
            pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `${t} rows` }}
          />
        </Card>
      )}

      {currentStep === 2 && (
        <Card style={{ textAlign: 'center', padding: 48 }}>
          <Spin size="large" />
          <Title level={4} style={{ marginTop: 24 }}>
            {isImagesOnly ? 'Importing images...' : 'Importing your data...'}
          </Title>
          <Text type="secondary">This may take a moment for large files.</Text>
        </Card>
      )}

      {currentStep === completedStep && results && (
        <Card>
          <Result
            status="success"
            icon={<CheckCircleOutlined />}
            title="Import Complete"
            subTitle={
              <Space size="large">
                {results.created !== undefined && (
                  <Tag color="green" style={{ fontSize: 14, padding: '4px 12px' }}>
                    {results.created} Created
                  </Tag>
                )}
                <Tag color="blue" style={{ fontSize: 14, padding: '4px 12px' }}>
                  {results.updated} Updated
                </Tag>
                {results.errors?.length > 0 && (
                  <Tag color="red" style={{ fontSize: 14, padding: '4px 12px' }}>
                    {results.errors.length} Errors
                  </Tag>
                )}
              </Space>
            }
            extra={
              <Button type="primary" onClick={handleReset}>
                Import More
              </Button>
            }
          />
          {results.errors?.length > 0 && (
            <>
              <Divider>Errors</Divider>
              <Table
                dataSource={results.errors}
                rowKey={(_, i) => i}
                size="small"
                columns={[
                  { title: 'Row', dataIndex: 'row', width: 80 },
                  { title: 'ID', render: (_, r) => r.styleNo || r.fabricId || r.trimId || r.artworkId || r.code || r.vendorCode || '-', width: 140 },
                  { title: 'Error', dataIndex: 'message' },
                ]}
                pagination={false}
              />
            </>
          )}
        </Card>
      )}
    </div>
  );
}
