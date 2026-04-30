import { message as staticMessage } from 'antd';

let _api = null;

export function setMessageApi(api) {
  _api = api;
}

export function getMessageApi() {
  return _api || staticMessage;
}
