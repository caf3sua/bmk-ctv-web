export interface StandardWorkdaysResponse {
  year: number;
  months: Record<string, number | null>;
  updatedAt?: string | null;
  updatedBy?: string | null;
}

export interface ServiceFeeItem {
  id: string;
  year: number;
  employeeCode: string;
  fullName: string;
  taxCode: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankName: string;
  actualWorkdays: number;
  contractFee: number;
  workdayFee: number;
  holdKpi: number;
  releaseKpi: number;
  taxableAdjustment: number;
  totalIncome: number;
  personalInsurance: number;
  companyInsurance: number;
  taxableIncome: number;
  personalIncomeTax: number;
  afterTaxAdjustment: number;
  netIncome: number;
  workLocation: string;
  note: string;
  coldHoldInfo: string;
  onboardDate?: string | null;
  offboardDate?: string | null;
  email: string;
  payrollPeriod: string;
  rawPeriod: string;
  effectivePeriod: string;
  periodYear: number;
  periodMonth: number;
  paymentDate?: string | null;
  paymentContent: string;
  checkDiff: number;
  rawClassification: string;
  isPriorYearCarryover: boolean;
  isRangePeriod: boolean;
  sourceRow?: number | null;
  hasSplit?: boolean;
  splitCount?: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ServiceFeeSplitItem {
  id: string;
  year: number;
  sourceFeeId: string;
  employeeCode: string;
  fullName: string;
  taxCode: string;
  actualWorkdays: number;
  contractFee: number;
  workdayFee: number;
  holdKpi: number;
  releaseKpi: number;
  totalIncome: number;
  personalInsurance: number;
  taxableIncome: number;
  personalIncomeTax: number;
  afterTaxAdjustment: number;
  netIncome: number;
  workLocation: string;
  note: string;
  checkDiff: number;
  rawClassification: string;
  originalPeriod: string;
  targetPeriod: string;
  targetYear: number;
  targetMonth: number;
  splitType: string;
  splitLabel: string;
  splitIndex: number;
  isSplit: boolean;
  allocatedFromHoldPeriod?: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ServiceFeeStatsResponse {
  year: number;
  totalRows: number;
  totalCollaborators: number;
  totalContractFee: number;
  totalWorkdayFee: number;
  totalHoldKpi: number;
  totalReleaseKpi: number;
  totalIncome: number;
  totalTaxableIncome: number;
  totalPersonalIncomeTax: number;
  totalNetIncome: number;
  totalSplitRows: number;
  releaseSplitRows: number;
  resignSplitRows: number;
  bothHoldAndReleaseCount: number;
}

export interface ServiceFeeImportResponse {
  success: boolean;
  year: number;
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  duplicateInFileCount: number;
  priorYearCount: number;
  rangePeriodCount: number;
  periodsAffected: string[];
  warnings: string[];
  message: string;
}

export interface ServiceFeeSplitRunResponse {
  success: boolean;
  year: number;
  totalSourceRows: number;
  totalSplitRows: number;
  holdRecordsCount: number;
  releaseSplitRows: number;
  resignSplitRows: number;
  janSkippedHoldCount: number;
  priorYearReleasedToJanCount: number;
  message: string;
}

export interface HoldAllocationItem {
  releasePeriod: string;
  sourceFeeId: string;
  amount: number;
  paymentDate?: string | null;
}

export interface HoldLedgerRecord {
  id: string;
  year: number;
  employeeCode: string;
  fullName: string;
  taxCode: string;
  contractFee: number;
  holdPeriod: string;
  paymentDate?: string | null;
  holdAmount: number;
  releasedAmount: number;
  remainingAmount: number;
  status: 'OPEN' | 'PARTIAL' | 'RELEASED';
  allocations: HoldAllocationItem[];
}

export interface MonthlyHoldReleaseCell {
  hold: number;
  release: number;
}

export interface HoldTrackingRow {
  stt: number;
  employeeCode: string;
  fullName: string;
  taxCode: string;
  contractFee: number;
  months: Record<string, MonthlyHoldReleaseCell>;
  totalHold: number;
  totalRelease: number;
  remaining: number;
  status: 'NONE' | 'OPEN' | 'PARTIAL' | 'RELEASED' | 'OVER_RELEASED';
  note: string;
}

export interface HoldTrackingResponse {
  year: number;
  items: HoldTrackingRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalHold?: number;
    totalRelease?: number;
    totalRemaining?: number;
  };
}

export interface ServiceFeeHistoryItem {
  id: string;
  action:
    | 'IMPORT'
    | 'DELETE'
    | 'EXPORT'
    | 'EXPORT_HOLD_TRACKING'
    | 'UPDATE_STANDARD_WORKDAYS'
    | 'IMPORT_STANDARD_WORKDAYS'
    | 'SPLIT'
    | string;
  actionLabel: string;
  status: 'success' | 'fail' | string;
  year: number;
  message: string;
  warnings: string[];
  errorDetail?: string | null;
  details: Record<string, unknown>;
  filename?: string;
  s3Key?: string;
  s3Bucket?: string;
  actorName: string;
  username: string;
  createdAt: string;
}
