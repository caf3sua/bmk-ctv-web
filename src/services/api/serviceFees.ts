import { apiFetch, downloadFile } from './client';
import type {
  HoldLedgerRecord,
  HoldTrackingResponse,
  PaginatedResponse,
  ServiceFeeHistoryItem,
  ServiceFeeImportResponse,
  ServiceFeeItem,
  ServiceFeeSplitItem,
  ServiceFeeSplitRunResponse,
  ServiceFeeStatsResponse,
  StandardWorkdaysResponse,
} from '../../types/serviceFee';

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') {
      sp.set(k, String(v));
    }
  });
  const q = sp.toString();
  return q ? `?${q}` : '';
}

// Standard Workdays
export function getStandardWorkdays(year: number): Promise<StandardWorkdaysResponse> {
  return apiFetch<StandardWorkdaysResponse>(`/service-fees/standard-workdays?year=${year}`);
}

export function updateStandardWorkdays(
  year: number,
  months: Record<string, number | null>,
): Promise<StandardWorkdaysResponse> {
  return apiFetch<StandardWorkdaysResponse>(`/service-fees/standard-workdays/${year}`, {
    method: 'PUT',
    body: JSON.stringify({ months }),
  });
}

export function importStandardWorkdays(year: number, file: File): Promise<StandardWorkdaysResponse> {
  const form = new FormData();
  form.append('year', String(year));
  form.append('file', file);
  return apiFetch<StandardWorkdaysResponse>('/service-fees/standard-workdays/import', {
    method: 'POST',
    body: form,
  });
}

// Service Fees
export function importServiceFees(year: number, file: File): Promise<ServiceFeeImportResponse> {
  const form = new FormData();
  form.append('year', String(year));
  form.append('file', file);
  return apiFetch<ServiceFeeImportResponse>('/service-fees/import', {
    method: 'POST',
    body: form,
  });
}

export function getServiceFeeStats(
  year: number,
  period?: string,
  paymentDate?: string,
): Promise<ServiceFeeStatsResponse> {
  return apiFetch<ServiceFeeStatsResponse>(
    `/service-fees/stats${buildQuery({ year, period, paymentDate })}`,
  );
}

export function listServiceFees(params: {
  year: number;
  period?: string;
  classification?: string;
  paymentDate?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<ServiceFeeItem>> {
  return apiFetch<PaginatedResponse<ServiceFeeItem>>(`/service-fees${buildQuery(params)}`);
}

export function listServiceFeeSplits(params: {
  year: number;
  targetPeriod?: string;
  originalPeriod?: string;
  splitType?: string;
  onlySplit?: boolean;
  paymentDate?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<ServiceFeeSplitItem>> {
  return apiFetch<PaginatedResponse<ServiceFeeSplitItem>>(`/service-fees/splits${buildQuery(params)}`);
}

export function runServiceFeeSplit(year: number): Promise<ServiceFeeSplitRunResponse> {
  return apiFetch<ServiceFeeSplitRunResponse>(`/service-fees/split?year=${year}`, {
    method: 'POST',
  });
}

export function deleteServiceFees(year: number): Promise<{
  success: boolean;
  year: number;
  deletedFees: number;
  deletedSplits: number;
  deletedHolds: number;
  message: string;
}> {
  return apiFetch(`/service-fees?year=${year}`, {
    method: 'DELETE',
  });
}

export function getServiceFeeDetail(
  feeId: string,
): Promise<{ item: ServiceFeeItem; splits: ServiceFeeSplitItem[] }> {
  return apiFetch(`/service-fees/${feeId}`);
}

export function exportServiceFees(
  year: number,
  mode: 'split' | 'raw' = 'split',
  period?: string,
  paymentDate?: string,
): Promise<void> {
  const fname = `phi_dich_vu_ctv_${year}_${mode}${period ? `_${period}` : ''}.xlsx`;
  return downloadFile(`/service-fees/export${buildQuery({ year, mode, period, paymentDate })}`, fname);
}

// Hold Tracking
export function getHoldTracking(params: {
  year: number;
  search?: string;
  onlyWithActivity?: boolean;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<HoldTrackingResponse> {
  return apiFetch<HoldTrackingResponse>(`/service-fees/hold-tracking${buildQuery(params)}`);
}

export function getEmployeeHoldDetail(
  employeeCode: string,
  year: number,
): Promise<{ year: number; employeeCode: string; holds: HoldLedgerRecord[]; splits: ServiceFeeSplitItem[] }> {
  return apiFetch(`/service-fees/hold-tracking/${encodeURIComponent(employeeCode)}?year=${year}`);
}

export function exportHoldTracking(year: number, onlyWithActivity = true): Promise<void> {
  return downloadFile(
    `/service-fees/hold-tracking/export${buildQuery({ year, onlyWithActivity })}`,
    `theo_doi_hold_hoan_ctv_${year}.xlsx`,
  );
}

// Change History
export function listServiceFeeHistory(params: {
  year?: number;
  action?: string;
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<ServiceFeeHistoryItem>> {
  return apiFetch<PaginatedResponse<ServiceFeeHistoryItem>>(
    `/service-fees/history${buildQuery(params)}`,
  );
}

export function downloadServiceFeeHistoryFile(historyId: string, filename: string): Promise<void> {
  return downloadFile(`/service-fees/history/${historyId}/download`, filename || 'import.xlsx');
}
