import axios from 'axios';

import { API_ROOT_URL, DEVICE_ENDPOINTS, REQUEST_TIMEOUT_MS } from '@/constants/api';

export async function registerPushToken({ token, deviceId, pushToken, signal }) {
  const response = await axios.post(`${API_ROOT_URL}${DEVICE_ENDPOINTS.pushToken}`, {
    device_id: deviceId,
    push_token: pushToken,
  }, {
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    timeout: REQUEST_TIMEOUT_MS,
    signal,
  });
  return { status: response.status };
}
