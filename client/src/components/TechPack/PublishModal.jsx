import { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, Alert, message, Checkbox, Typography } from 'antd';
import { techPackAPI } from '../../api/services';

const REASON_OPTIONS = [
  { label: 'Manual publish', value: 'manual' },
  { label: 'Production release', value: 'production_release' },
];

export default function PublishModal({ open, onClose, styleId, latestHash, availableRounds = [], onPublished }) {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [warning, setWarning] = useState(null);
  const [force, setForce] = useState(false);

  useEffect(() => {
    if (open) {
      form.resetFields();
      setWarning(null);
      setForce(false);
    }
  }, [open, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      setWarning(null);
      try {
        const { data } = await techPackAPI.publish(styleId, {
          label: values.label || '',
          notes: values.notes || '',
          round: values.round || null,
          reason: values.reason || 'manual',
          force,
        });
        message.success(`Tech pack v${data.version} published`);
        onPublished?.(data);
      } catch (err) {
        if (err.response?.status === 409 && err.response?.data?.code === 'no_changes') {
          setWarning(
            `No changes detected since v${err.response.data.existingVersion}. ` +
            'Tick "Force publish" to create an empty version anyway.'
          );
        } else {
          message.error(err.response?.data?.message || 'Publish failed');
        }
      } finally {
        setSubmitting(false);
      }
    } catch {
      // validation errors handled by form
    }
  };

  return (
    <Modal
      title="Publish Tech Pack"
      open={open}
      onOk={handleSubmit}
      onCancel={onClose}
      confirmLoading={submitting}
      okText="Publish"
      destroyOnClose
    >
      <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
        Publishing creates an immutable, numbered snapshot of the current Style, BOM, Specification,
        Samples, and Comments. Vendors and reviewers can safely reference the version knowing it
        will never change.
      </Typography.Paragraph>

      {warning && (
        <Alert
          type="warning"
          showIcon
          message="No changes since last publish"
          description={warning}
          style={{ marginBottom: 12 }}
        />
      )}

      <Form form={form} layout="vertical" initialValues={{ reason: 'manual' }}>
        <Form.Item name="label" label="Label" extra="Short name shown in the version list (e.g. 'Sent to vendor')">
          <Input placeholder="Optional" maxLength={80} />
        </Form.Item>
        <Form.Item name="reason" label="Reason">
          <Select options={REASON_OPTIONS} />
        </Form.Item>
        {availableRounds.length > 0 && (
          <Form.Item name="round" label="Pin sample round (optional)">
            <Select
              allowClear
              placeholder="All rounds"
              options={availableRounds.map(r => ({ label: `Round ${r}`, value: r }))}
            />
          </Form.Item>
        )}
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={3} placeholder="Optional change notes" maxLength={500} />
        </Form.Item>
        {warning && (
          <Form.Item>
            <Checkbox checked={force} onChange={(e) => setForce(e.target.checked)}>
              Force publish even though nothing has changed
            </Checkbox>
          </Form.Item>
        )}
      </Form>
      {latestHash && (
        <Typography.Text type="secondary" style={{ fontSize: 11 }}>
          Current working copy will be hashed and compared to the latest version
          ({latestHash.slice(0, 12)}...) before publishing.
        </Typography.Text>
      )}
    </Modal>
  );
}
