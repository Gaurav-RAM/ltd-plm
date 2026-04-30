import { useEffect } from 'react';
import { App } from 'antd';
import { setMessageApi } from '../utils/messageApi';

export default function MessageBridge() {
  const { message } = App.useApp();
  useEffect(() => {
    setMessageApi(message);
    return () => setMessageApi(null);
  }, [message]);
  return null;
}
