import { isUpdateCheckResponse, type UpdateCheckRequest, type UpdateCheckResponse } from '../core/messaging'
import { ext } from '../core/webext'

export async function requestUpdateCheck(): Promise<UpdateCheckResponse | null> {
  const api = ext()
  if (!api) return null
  const request: UpdateCheckRequest = { type: 'yuyi:check-update' }
  try {
    const response = await api.runtime.sendMessage(request)
    return isUpdateCheckResponse(response) ? response : null
  } catch {
    return null
  }
}