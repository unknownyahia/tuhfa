import { callApi, createRequestId } from '../repositories/apiClient';
import type { ApiRequest } from '../shared';

/** For admins. The backend checks the role again and keeps a record of each change. */

export async function saveOrganization(input: Omit<ApiRequest<'setOrganization'>, 'requestId'>) {
  return callApi('setOrganization', { requestId: createRequestId(), ...input });
}

export async function saveRole(input: Omit<ApiRequest<'setUserRole'>, 'requestId'>) {
  return callApi('setUserRole', { requestId: createRequestId(), ...input });
}

export async function savePublicConfig(input: Omit<ApiRequest<'setPublicConfig'>, 'requestId'>) {
  return callApi('setPublicConfig', { requestId: createRequestId(), ...input });
}
