import { Upload, Button, Card, Space, Image, Tag, Popconfirm, Empty, message } from 'antd';
import { UploadOutlined, DeleteOutlined, FileOutlined, FilePdfOutlined, FileImageOutlined } from '@ant-design/icons';

function getFileIcon(format) {
  if (!format) return <FileOutlined style={{ fontSize: 32, color: '#999' }} />;
  if (format.includes('pdf')) return <FilePdfOutlined style={{ fontSize: 32, color: '#f5222d' }} />;
  if (format.includes('image')) return <FileImageOutlined style={{ fontSize: 32, color: '#1890ff' }} />;
  return <FileOutlined style={{ fontSize: 32, color: '#999' }} />;
}

function isImage(format) {
  if (!format) return false;
  return format.includes('image') || /jpeg|jpg|png|gif|webp|svg/.test(format);
}

export default function FileGallery({ files = [], onUpload, onDelete, editable }) {
  const handleUpload = async ({ file }) => {
    const formData = new FormData();
    formData.append('files', file);
    try {
      await onUpload(formData);
      message.success('File uploaded');
    } catch {
      message.error('Upload failed');
    }
  };

  if (!files.length && !editable) {
    return <Empty description="No files uploaded" />;
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
        {files.map((file) => (
          <Card
            key={file._id}
            size="small"
            hoverable
            cover={
              isImage(file.format)
                ? <Image src={file.url} height={120} style={{ objectFit: 'cover' }} preview />
                : <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafafa' }}>
                    {getFileIcon(file.format)}
                  </div>
            }
            actions={editable && onDelete ? [
              <Popconfirm key="del" title="Delete file?" onConfirm={() => onDelete(file._id)}>
                <DeleteOutlined style={{ color: '#f5222d' }} />
              </Popconfirm>
            ] : undefined}
          >
            <Card.Meta
              description={
                <Space size={4}>
                  <Tag>v{file.version}</Tag>
                  <span style={{ fontSize: 11, color: '#999' }}>{file.format?.split('/')[1] || 'file'}</span>
                </Space>
              }
            />
          </Card>
        ))}
      </div>
      {editable && onUpload && (
        <Upload customRequest={handleUpload} showUploadList={false} multiple accept="image/*,.pdf" style={{ marginTop: 16 }}>
          <Button icon={<UploadOutlined />} style={{ marginTop: 16 }}>Upload Files</Button>
        </Upload>
      )}
    </div>
  );
}
