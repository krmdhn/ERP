/** integrationService — tidak ada koneksi palsu. */

import { apiRequest } from '@/api'
import { env } from '@/config'

export interface SyncHistoryEntry {
  id: number
  category: 'inventory' | 'purchases' | 'sales'
  startedAt: string
  status: 'success' | 'failed' | 'running'
  message?: string
}

export interface IntegrationStatus {
  configured: boolean
  connectedAccount: string | null
  spreadsheetName: string | null
  lastSyncAt: string | null
  history: SyncHistoryEntry[]
}

export interface IntegrationService {
  getStatus(): Promise<IntegrationStatus>
  syncNow(category: 'inventory' | 'purchases' | 'sales'): Promise<SyncHistoryEntry>
  retry(entryId: number): Promise<SyncHistoryEntry>
}

export class IntegrationNotConfiguredError extends Error {
  constructor() {
    super('Integrasi Google Sheets belum dikonfigurasi. Hubungkan akun Google melalui backend.')
    this.name = 'IntegrationNotConfiguredError'
  }
}

class NotConfiguredService implements IntegrationService {
  async getStatus(): Promise<IntegrationStatus> {
    return { configured: false, connectedAccount: null, spreadsheetName: null, lastSyncAt: null, history: [] }
  }

  async syncNow(): Promise<never> {
    throw new IntegrationNotConfiguredError()
  }

  async retry(): Promise<never> {
    throw new IntegrationNotConfiguredError()
  }
}

class ApiIntegrationService implements IntegrationService {
  async getStatus(): Promise<IntegrationStatus> {
    const res = await apiRequest<{ data: IntegrationStatus }>('/api/integrations/google-sheets/status')
    return res.data
  }

  async syncNow(category: 'inventory' | 'purchases' | 'sales'): Promise<SyncHistoryEntry> {
    const res = await apiRequest<{ data: SyncHistoryEntry }>('/api/integrations/google-sheets/sync', {
      method: 'POST',
      body: { category },
    })
    return res.data
  }

  async retry(entryId: number): Promise<SyncHistoryEntry> {
    const res = await apiRequest<{ data: SyncHistoryEntry }>(
      `/api/integrations/google-sheets/retry/${entryId}`,
      { method: 'POST' },
    )
    return res.data
  }
}

export function getIntegrationService(): IntegrationService {
  return env.useMock ? new NotConfiguredService() : new ApiIntegrationService()
}
