import { useState } from 'react';
import { Table, Button, Tag, Modal, Form, Input, Select, Space, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';

const RESULT_COLORS = { pass: 'success', fail: 'error', conditional: 'warning' };
const TEST_TYPES = ['Shrinkage', 'Colour Fastness', 'Pilling', 'Tensile Strength', 'Abrasion', 'Dimensional Stability', 'Seam Slippage', 'Flammability', 'Other'];

export default function TestResultManager({ testResults = [], onUpdate, editable }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [form] = Form.useForm();

  const openAdd = () => {
    setEditIndex(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (idx) => {
    const tr = testResults[idx];
    setEditIndex(idx);
    form.setFieldsValue({
      testType: tr.testType,
      result: tr.result,
      notes: tr.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editIndex !== null) {
      const updated = testResults.map((tr, i) =>
        i === editIndex ? { ...tr, ...values, testedDate: new Date().toISOString() } : tr
      );
      onUpdate(updated);
    } else {
      onUpdate([...testResults, { ...values, testedDate: new Date().toISOString() }]);
    }
    form.resetFields();
    setModalOpen(false);
    setEditIndex(null);
  };

  const handleRemove = (idx) => {
    onUpdate(testResults.filter((_, i) => i !== idx));
  };

  const columns = [
    { title: 'Test Type', dataIndex: 'testType', width: 160 },
    {
      title: 'Result', dataIndex: 'result', width: 100,
      render: (v) => <Tag color={RESULT_COLORS[v]}>{v?.toUpperCase()}</Tag>,
    },
    { title: 'Notes', dataIndex: 'notes', ellipsis: true },
    {
      title: 'Tested By', dataIndex: 'testedBy', width: 130,
      render: (v) => v?.name || v || '-',
    },
    {
      title: 'Date', dataIndex: 'testedDate', width: 110,
      render: (v) => v ? new Date(v).toLocaleDateString() : '-',
    },
    ...(editable ? [{
      title: '', width: 80,
      render: (_, __, idx) => (
        <Space size="small">
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(idx)} />
          <Popconfirm title="Remove test result?" onConfirm={() => handleRemove(idx)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ];

  return (
    <div>
      <Table dataSource={testResults} columns={columns} rowKey={(r, i) => r._id || `tr-${i}`} pagination={false} size="small" />
      {editable && (
        <Button size="small" icon={<PlusOutlined />} onClick={openAdd} style={{ marginTop: 8 }}>
          Add Test Result
        </Button>
      )}
      <Modal
        title={editIndex !== null ? 'Edit Test Result' : 'Add Test Result'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); setEditIndex(null); }}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="testType" label="Test Type" rules={[{ required: true }]}>
            <Select options={TEST_TYPES.map(t => ({ value: t, label: t }))} />
          </Form.Item>
          <Form.Item name="result" label="Result" rules={[{ required: true }]}>
            <Select options={[
              { value: 'pass', label: 'Pass' },
              { value: 'fail', label: 'Fail' },
              { value: 'conditional', label: 'Conditional' },
            ]} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
