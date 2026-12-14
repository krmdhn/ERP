/** unitService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { units, nextId } from '@/mocks/db'
import { delay, matches } from '@/mocks/helpers'
import type { ListQuery, Unit, UnitInput } from '@/types'

export interface UnitService {
  list(query?: ListQuery): Promise<Unit[]>
  create(input: UnitInput): Promise<Unit>
  update(id: number, input: UnitInput): Promise<Unit>
}

class MockUnitService implements UnitService {
  async list(query?: ListQuery): Promise<Unit[]> {
    await delay()
    return units.filter(
      (u) => matches(u.name, query?.search) || matches(u.abbreviation, query?.search),
    )
  }

  async create(input: UnitInput): Promise<Unit> {
    await delay()
    if (units.some((u) => u.abbreviation.toLowerCase() === input.abbreviation.trim().toLowerCase())) {
      throw new Error('Singkatan satuan sudah digunakan.')
    }
    const unit: Unit = { id: nextId('unit'), name: input.name.trim(), abbreviation: input.abbreviation.trim().toLowerCase() }
    units.push(unit)
    return { ...unit }
  }

  async update(id: number, input: UnitInput): Promise<Unit> {
    await delay()
    const unit = units.find((u) => u.id === id)
    if (!unit) throw new Error('Satuan tidak ditemukan.')
    unit.name = input.name.trim()
    unit.abbreviation = input.abbreviation.trim().toLowerCase()
    return { ...unit }
  }
}

class ApiUnitService implements UnitService {
  async list(query?: ListQuery): Promise<Unit[]> {
    const res = await apiRequest<{ data: Unit[] }>('/api/units', {
      params: { search: query?.search },
    })
    return res.data
  }

  async create(input: UnitInput): Promise<Unit> {
    const res = await apiRequest<{ data: Unit }>('/api/units', {
      method: 'POST',
      body: { name: input.name, abbreviation: input.abbreviation },
    })
    return res.data
  }

  async update(id: number, input: UnitInput): Promise<Unit> {
    const res = await apiRequest<{ data: Unit }>(`/api/units/${id}`, {
      method: 'PUT',
      body: { name: input.name, abbreviation: input.abbreviation },
    })
    return res.data
  }
}

export function getUnitService(): UnitService {
  return env.useMock ? new MockUnitService() : new ApiUnitService()
}
