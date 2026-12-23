import { callApi } from '../repositories/apiClient';
import type { ApiRequest } from '../shared';

export async function submitReport(input: ApiRequest<'submitReport'>) {
  return callApi('submitReport', input);
}
