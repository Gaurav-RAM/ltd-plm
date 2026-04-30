import { useState, useEffect } from 'react';
import { Table, Button, Space, Select, Input, InputNumber, Modal, Form, Tag, message, Popconfirm, Collapse } from 'antd';
import { PlusOutlined, DeleteOutlined, SaveOutlined, FileImageOutlined } from '@ant-design/icons';
import { fabricAPI, trimAPI, artworkAPI } from '../../api/services';
import { BOM_SECTIONS } from '../../utils/constants';

export default function BOMEditor({ bom, colours = [], onSave, editable }) {
  const [sections, setSections] = useState([]);
  const [fabricOptions, setFabricOptions] = useState([]);
  const [trimOptions, setTrimOptions] = useState([]);
  const [artworkOptions, setArtworkOptions] = useState([]);
  const [makeNotes, setMakeNotes] = useState([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (bom?.sections) {
      setSections(JSON.parse(JSON.stringify(bom.sections)));
    }
    setMakeNotes(bom?.makeNotes || []);
  }, [bom]);

  useEffect(() => {
    fabricAPI.getAll().then(r => setFabricOptions(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    trimAPI.getAll().then(r => setTrimOptions(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    artworkAPI.getAll().then(r => setArtworkOptions(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  const handleSave = () => {
    onSave({ sections, makeNotes });
    setDirty(false);
  };

  const addSection = (sectionName) => {
    if (sections.find(s => s.sectionName === sectionName)) {
      message.warning('Section already exists');
      return;
    }
    setSections([...sections, { sectionName, items: [] }]);
    setDirty(true);
  };

  const addItem = (sectionIdx) => {
    const next = [...sections];
    const maxItemNo = next[sectionIdx].items.reduce((max, i) => Math.max(max, i.itemNo || 0), 0);
    next[sectionIdx].items.push({
      itemNo: maxItemNo + 1,
      description: '',
      placement: '',
      qty: 0,
      unit: '',
      moq: 0,
      fabricRef: null,
      trimRef: null,
      artworkRef: null,
      colorwayValues: colours.map(c => ({ colourId: c._id, colourName: c.name, value: '', swatchRef: '' })),
    });
    setSections(next);
    setDirty(true);
  };

  const updateItem = (sectionIdx, itemIdx, field, value) => {
    const next = [...sections];
    next[sectionIdx].items[itemIdx][field] = value;

    if (field === 'fabricRef' && value) {
      const fab = fabricOptions.find(f => f._id === value);
      if (fab) next[sectionIdx].items[itemIdx].description = fab.name;
    }
    if (field === 'trimRef' && value) {
      const trm = trimOptions.find(t => t._id === value);
      if (trm) next[sectionIdx].items[itemIdx].description = trm.name;
    }
    if (field === 'artworkRef' && value) {
      const art = artworkOptions.find(a => a._id === value);
      if (art) next[sectionIdx].items[itemIdx].description = art.name;
    }

    setSections(next);
    setDirty(true);
  };

  const updateColorway = (sectionIdx, itemIdx, colourIdx, field, value) => {
    const next = [...sections];
    if (!next[sectionIdx].items[itemIdx].colorwayValues) {
      next[sectionIdx].items[itemIdx].colorwayValues = colours.map(c => ({ colourId: c._id, colourName: c.name, value: '', swatchRef: '' }));
    }
    next[sectionIdx].items[itemIdx].colorwayValues[colourIdx][field] = value;
    setSections(next);
    setDirty(true);
  };

  const removeItem = (sectionIdx, itemIdx) => {
    const next = [...sections];
    next[sectionIdx].items.splice(itemIdx, 1);
    setSections(next);
    setDirty(true);
  };

  const getArtworkThumb = (artworkId) => {
    const art = artworkOptions.find(a => a._id === artworkId);
    const img = art?.files?.find(f => f.format && f.format.includes('image'));
    return img?.url || null;
  };

  const buildColumns = (sectionIdx, sectionName) => {
    const cols = [
      { title: '#', dataIndex: 'itemNo', width: 50, fixed: 'left' },
      { title: 'Description', dataIndex: 'description', width: 180,
        render: (v, _, idx) => editable ? <Input size="small" value={v} onChange={e => updateItem(sectionIdx, idx, 'description', e.target.value)} /> : v },
      { title: 'Placement', dataIndex: 'placement', width: 120,
        render: (v, _, idx) => editable ? <Input size="small" value={v} onChange={e => updateItem(sectionIdx, idx, 'placement', e.target.value)} /> : v },
    ];

    if (sectionName === 'Fabric') {
      cols.push({
        title: 'Fabric Ref', width: 220,
        render: (_, record, idx) => {
          if (editable) {
            return (
              <Select size="small" allowClear style={{ width: '100%' }} value={record.fabricRef || undefined}
                onChange={v => updateItem(sectionIdx, idx, 'fabricRef', v)}
                showSearch optionFilterProp="label"
                options={fabricOptions.map(f => ({ value: f._id, label: `${f.fabricId} - ${f.name}`, thumb: f.referenceImage }))}
                optionRender={(option) => (
                  <Space size={6}>
                    {option.data.thumb
                      ? <img src={option.data.thumb} alt="" style={{ width: 24, height: 24, objectFit: 'cover', borderRadius: 3 }} />
                      : <FileImageOutlined style={{ fontSize: 18, color: '#ccc' }} />}
                    <span>{option.label}</span>
                  </Space>
                )}
              />
            );
          }
          const fab = fabricOptions.find(f => f._id === record.fabricRef);
          if (!fab) return '-';
          return (
            <Space size={4}>
              {fab.referenceImage
                ? <img src={fab.referenceImage} alt="" style={{ width: 20, height: 20, objectFit: 'cover', borderRadius: 3 }} />
                : <FileImageOutlined style={{ fontSize: 16, color: '#ccc' }} />}
              <span>{fab.name}</span>
            </Space>
          );
        },
      });
    }
    if (sectionName === 'Trim' || sectionName === 'Branding' || sectionName === 'Labels') {
      cols.push({
        title: 'Trim Ref', width: 220,
        render: (_, record, idx) => {
          if (editable) {
            return (
              <Select size="small" allowClear style={{ width: '100%' }} value={record.trimRef || undefined}
                onChange={v => updateItem(sectionIdx, idx, 'trimRef', v)}
                showSearch optionFilterProp="label"
                options={trimOptions.map(t => ({ value: t._id, label: `${t.trimId} - ${t.name}`, thumb: t.referenceImage }))}
                optionRender={(option) => (
                  <Space size={6}>
                    {option.data.thumb
                      ? <img src={option.data.thumb} alt="" style={{ width: 24, height: 24, objectFit: 'cover', borderRadius: 3 }} />
                      : <FileImageOutlined style={{ fontSize: 18, color: '#ccc' }} />}
                    <span>{option.label}</span>
                  </Space>
                )}
              />
            );
          }
          const trm = trimOptions.find(t => t._id === record.trimRef);
          if (!trm) return '-';
          return (
            <Space size={4}>
              {trm.referenceImage
                ? <img src={trm.referenceImage} alt="" style={{ width: 20, height: 20, objectFit: 'cover', borderRadius: 3 }} />
                : <FileImageOutlined style={{ fontSize: 16, color: '#ccc' }} />}
              <span>{trm.name}</span>
            </Space>
          );
        },
      });
    }
    if (sectionName === 'Branding' || sectionName === 'Packaging') {
      cols.push({
        title: 'Artwork Ref', width: 220,
        render: (_, record, idx) => {
          if (editable) {
            return (
              <Select size="small" allowClear style={{ width: '100%' }} value={record.artworkRef || undefined}
                onChange={v => updateItem(sectionIdx, idx, 'artworkRef', v)}
                showSearch optionFilterProp="label"
                options={artworkOptions.map(a => {
                  const thumb = a.files?.find(f => f.format && f.format.includes('image'));
                  return { value: a._id, label: `${a.artworkId} - ${a.name}`, thumb: thumb?.url };
                })}
                optionRender={(option) => (
                  <Space size={6}>
                    {option.data.thumb
                      ? <img src={option.data.thumb} alt="" style={{ width: 24, height: 24, objectFit: 'cover', borderRadius: 3 }} />
                      : <FileImageOutlined style={{ fontSize: 18, color: '#ccc' }} />}
                    <span>{option.label}</span>
                  </Space>
                )}
              />
            );
          }
          const art = artworkOptions.find(a => a._id === record.artworkRef);
          if (!art) return '-';
          const thumbUrl = getArtworkThumb(record.artworkRef);
          return (
            <Space size={4}>
              {thumbUrl
                ? <img src={thumbUrl} alt="" style={{ width: 20, height: 20, objectFit: 'cover', borderRadius: 3 }} />
                : <FileImageOutlined style={{ fontSize: 16, color: '#ccc' }} />}
              <span>{art.name}</span>
            </Space>
          );
        },
      });
    }

    if (sectionName !== 'Make') {
      cols.push(
        { title: 'Qty', dataIndex: 'qty', width: 70,
          render: (v, _, idx) => editable ? <InputNumber size="small" min={0} value={v} onChange={val => updateItem(sectionIdx, idx, 'qty', val)} style={{ width: '100%' }} /> : v },
        { title: 'Unit', dataIndex: 'unit', width: 70,
          render: (v, _, idx) => editable ? <Input size="small" value={v} onChange={e => updateItem(sectionIdx, idx, 'unit', e.target.value)} style={{ width: '100%' }} /> : v },
      );

      colours.forEach((colour, colourIdx) => {
        cols.push({
          title: <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 6, backgroundColor: colour.hexCode || '#ccc', marginRight: 4, verticalAlign: 'middle' }} />{colour.name}</span>,
          width: 120,
          render: (_, record, itemIdx) => {
            const cwv = record.colorwayValues?.[colourIdx];
            return editable ? (
              <Input size="small" value={cwv?.value || ''} placeholder="Color code"
                onChange={e => updateColorway(sectionIdx, itemIdx, colourIdx, 'value', e.target.value)} />
            ) : (cwv?.value || '-');
          },
        });
      });
    }

    if (editable) {
      cols.push({
        title: '', width: 50, fixed: 'right',
        render: (_, __, idx) => (
          <Popconfirm title="Remove item?" onConfirm={() => removeItem(sectionIdx, idx)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        ),
      });
    }

    return cols;
  };

  const updateNote = (idx, value) => {
    const next = [...makeNotes];
    next[idx] = value;
    setMakeNotes(next);
    setDirty(true);
  };

  const addNote = () => {
    setMakeNotes([...makeNotes, '']);
    setDirty(true);
  };

  const removeNote = (idx) => {
    setMakeNotes(makeNotes.filter((_, i) => i !== idx));
    setDirty(true);
  };

  const availableSections = BOM_SECTIONS.filter(s => !sections.find(sec => sec.sectionName === s));

  const collapseItems = sections.map((section, sectionIdx) => ({
    key: section.sectionName,
    label: <Space><Tag color="blue">{section.sectionName}</Tag><span>{section.items.length} items</span></Space>,
    children: (
      <div>
        <Table
          dataSource={section.items}
          columns={buildColumns(sectionIdx, section.sectionName)}
          rowKey={(r, i) => r._id || i}
          pagination={false}
          size="small"
          scroll={{ x: section.sectionName === 'Make' ? 400 : 800 + colours.length * 120 }}
        />
        {editable && (
          <Button size="small" icon={<PlusOutlined />} onClick={() => addItem(sectionIdx)} style={{ marginTop: 8 }}>
            Add Item
          </Button>
        )}
        {section.sectionName === 'Make' && (
          <div style={{ marginTop: 16 }}>
            <strong style={{ display: 'block', marginBottom: 8 }}>Construction Notes</strong>
            {makeNotes.length === 0 && !editable && (
              <span style={{ color: '#999' }}>No construction notes.</span>
            )}
            {makeNotes.map((note, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
                <span style={{ minWidth: 20, color: '#999', paddingTop: 4 }}>{idx + 1}.</span>
                {editable ? (
                  <>
                    <Input.TextArea
                      size="small"
                      autoSize={{ minRows: 1, maxRows: 4 }}
                      value={note}
                      onChange={e => updateNote(idx, e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <Popconfirm title="Remove note?" onConfirm={() => removeNote(idx)}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </>
                ) : (
                  <span style={{ paddingTop: 4 }}>{note}</span>
                )}
              </div>
            ))}
            {editable && (
              <Button size="small" icon={<PlusOutlined />} onClick={addNote} style={{ marginTop: 4 }}>
                Add Note
              </Button>
            )}
          </div>
        )}
      </div>
    ),
  }));

  return (
    <div>
      {editable && (
        <Space style={{ marginBottom: 16 }}>
          {availableSections.length > 0 && (
            <Select placeholder="Add section" style={{ width: 180 }} onChange={addSection}
              options={availableSections.map(s => ({ value: s, label: s }))} />
          )}
          <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} disabled={!dirty}>
            Save BOM
          </Button>
        </Space>
      )}
      <Collapse items={collapseItems} defaultActiveKey={sections.map(s => s.sectionName)} />
    </div>
  );
}
