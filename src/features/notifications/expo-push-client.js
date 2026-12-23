import axios from 'axios';

import { REQUEST_TIMEOUT_MS } from '@/constants/api';

export async function sendExpoPushNotification(message) {
  const response = await axios.post('https://exp.host/--/api/v2/push/send', message, {
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    timeout: REQUEST_TIMEOUT_MS,
  });
  return Array.isArray(response.data?.data) ? response.data.data[0] : response.data?.data;
}
