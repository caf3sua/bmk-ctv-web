import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import {
  deleteServiceFees,
  exportServiceFees,
  getServiceFeeDetail,
  getServiceFeeStats,
  importServiceFees,
  listServiceFees,
  listServiceFeeSplits,
} from '../services/api/serviceFees';
import type {
  ServiceFeeItem,
  ServiceFeeSplitItem,
  ServiceFeeStatsResponse,
} from '../types/serviceFee';

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];
const PAGE_SIZE_OPTIONS = [20, 50, 100];

function fmtMoney(v: number): string {
  return Math.round(v || 0).toLocaleString('vi-VN');
}

function fmtPeriod(p: string): string {
  if (p && p.length === 6 && /^\d{6}$/.test(p)) {
    return `${p.slice(4)}/${p.slice(0, 4)}`;
  }
  return p || '—';
}

function splitBadgeClass(splitType: string): string {
  if (splitType === 'HOLD_RELEASE' || splitType === 'HOLD_RELEASE_PRIOR_YEAR') {
    return 'bg-amber-100 text-amber-800 border-amber-200';
  }
  if (splitType === 'RESIGN_CURRENT' || splitType === 'RESIGN_NEXT') {
    return 'bg-sky-100 text-sky-800 border-sky-200';
  }
  if (splitType === 'NO_SPLIT_JAN') {
    return 'bg-purple-100 text-purple-800 border-purple-200';
  }
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

export default function ServiceFeesPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [year, setYear] = useState<number>(2026);
  const [activeTab, setActiveTab] = useState<'raw' | 'split'>('raw');
  const [period, setPeriod] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>('');
  const [classification, setClassification] = useState<string>('');
  const [splitType, setSplitType] = useState<string>('');
  const [onlySplit, setOnlySplit] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const [stats, setStats] = useState<ServiceFeeStatsResponse | null>(null);
  const [rawItems, setRawItems] = useState<ServiceFeeItem[]>([]);
  const [splitItems, setSplitItems] = useState<ServiceFeeSplitItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [loading, setLoading] = useState<boolean>(false);

  const [importing, setImporting] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string; warnings?: string[] } | null>(null);

  const [detailModal, setDetailModal] = useState<{ item: ServiceFeeItem; splits: ServiceFeeSplitItem[] } | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [splitsByFeeId, setSplitsByFeeId] = useState<Record<string, ServiceFeeSplitItem[]>>({});
  const [loadingSplitIds, setLoadingSplitIds] = useState<Set<string>>(() => new Set());

  const loadStats = useCallback(async () => {
    try {
      const s = await getServiceFeeStats(year, period || undefined, paymentDate || undefined);
      setStats(s);
    } catch {
      setStats(null);
    }
  }, [year, period, paymentDate]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'raw') {
        const res = await listServiceFees({
          year,
          period: period || undefined,
          classification: classification || undefined,
          paymentDate: paymentDate || undefined,
          search: search || undefined,
          page,
          pageSize,
        });
        setRawItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      } else {
        const res = await listServiceFeeSplits({
          year,
          targetPeriod: period || undefined,
          splitType: splitType || undefined,
          onlySplit: onlySplit || undefined,
          paymentDate: paymentDate || undefined,
          search: search || undefined,
          page,
          pageSize,
        });
        setSplitItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không tải được danh sách phí dịch vụ',
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, year, period, paymentDate, classification, splitType, onlySplit, search, page, pageSize]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleImport = async (file: File) => {
    setImporting(true);
    setBanner(null);
    try {
      const res = await importServiceFees(year, file);
      setBanner({
        type: 'success',
        text: `${res.message} (Kỳ năm trước quy về T1: ${res.priorYearCount}, kỳ range: ${res.rangePeriodCount}, trùng trong file: ${res.duplicateInFileCount})`,
        warnings: res.warnings.slice(0, 5),
      });
      setActiveTab('split');
      setExpandedIds(new Set());
      setSplitsByFeeId({});
      setPage(1);
      await Promise.all([loadStats(), loadList()]);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Import file thất bại',
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExport = async (mode: 'split' | 'raw') => {
    setExporting(true);
    try {
      await exportServiceFees(year, mode, period || undefined, paymentDate || undefined);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Xuất Excel thất bại',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setBanner(null);
    try {
      const res = await deleteServiceFees(year);
      setShowDeleteConfirm(false);
      setDetailModal(null);
      setExpandedIds(new Set());
      setSplitsByFeeId({});
      setPage(1);
      setBanner({ type: 'success', text: res.message });
      await Promise.all([loadStats(), loadList()]);
    } catch (err) {
      setShowDeleteConfirm(false);
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Xóa dữ liệu thất bại',
      });
    } finally {
      setDeleting(false);
    }
  };

  const openDetail = async (feeId: string) => {
    try {
      const data = await getServiceFeeDetail(feeId);
      setDetailModal(data);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không tải được chi tiết dòng',
      });
    }
  };

  const toggleExpand = async (feeId: string) => {
    const isOpen = expandedIds.has(feeId);
    if (isOpen) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.delete(feeId);
        return next;
      });
      return;
    }

    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(feeId);
      return next;
    });

    if (!splitsByFeeId[feeId]) {
      setLoadingSplitIds((prev) => new Set(prev).add(feeId));
      try {
        const data = await getServiceFeeDetail(feeId);
        setSplitsByFeeId((prev) => ({ ...prev, [feeId]: data.splits }));
      } catch (err) {
        setBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không tải được dữ liệu tách',
        });
        setExpandedIds((prev) => {
          const next = new Set(prev);
          next.delete(feeId);
          return next;
        });
      } finally {
        setLoadingSplitIds((prev) => {
          const next = new Set(prev);
          next.delete(feeId);
          return next;
        });
      }
    }
  };

  const periodOptions = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, '0');
    return `${year}${m}`;
  });

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Quản lý phí dịch vụ CTV</h1>
            <p className="mt-1 text-sm text-slate-500">
              Import bảng tổng hợp phí dịch vụ, tách chi phí Hoàn KPIs (FIFO) &amp; Nghỉ việc về đúng tháng.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setPeriod('');
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xlsm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImport(f);
              }}
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {importing ? 'Đang import & tách...' : 'Import Excel'}
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport(activeTab)}
              className="rounded-lg bg-house-green px-3.5 py-2 text-sm font-medium text-white hover:bg-house-green/90 disabled:opacity-60"
            >
              {exporting ? 'Đang xuất...' : `Export ${activeTab === 'split' ? 'sau tách' : 'gốc'}`}
            </button>
            <button
              type="button"
              disabled={deleting || importing}
              onClick={() => setShowDeleteConfirm(true)}
              className="rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
            >
              Xóa dữ liệu
            </button>
          </div>
        </div>

        {banner && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <p className="font-medium">{banner.text}</p>
            {banner.warnings && banner.warnings.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-xs">
                {banner.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Tổng dòng gốc</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{fmtMoney(stats?.totalRows ?? 0)}</p>
            <p className="text-xs text-slate-400">{fmtMoney(stats?.totalCollaborators ?? 0)} CTV</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Tổng HOLD KPIs</p>
            <p className="mt-1 text-lg font-bold text-amber-700">{fmtMoney(stats?.totalHoldKpi ?? 0)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Tổng HOÀN KPIs</p>
            <p className="mt-1 text-lg font-bold text-sky-700">{fmtMoney(stats?.totalReleaseKpi ?? 0)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Tổng TN chia giờ (N)</p>
            <p className="mt-1 text-lg font-bold text-house-green">{fmtMoney(stats?.totalIncome ?? 0)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Dòng sau tách</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{fmtMoney(stats?.totalSplitRows ?? 0)}</p>
            <p className="text-xs text-slate-400">
              Hoàn: {stats?.releaseSplitRows ?? 0} • Nghỉ việc: {stats?.resignSplitRows ?? 0}
            </p>
          </div>
        </div>

        {/* Tabs & Filters */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('raw');
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === 'raw' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Dữ liệu gốc
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('split');
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === 'split' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Kết quả sau tách
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Tìm MNV, họ tên, MST..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-house-green focus:outline-none"
              />
              <select
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              >
                <option value="">Tất cả kỳ lương</option>
                {periodOptions.map((p) => (
                  <option key={p} value={p}>
                    Tháng {fmtPeriod(p)}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Ngày BMK TT:</span>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => {
                    setPaymentDate(e.target.value);
                    setPage(1);
                  }}
                  title="Lọc theo Ngày BMK thanh toán"
                  className="bg-transparent text-sm text-slate-700 focus:outline-none"
                />
                {paymentDate && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentDate('');
                      setPage(1);
                    }}
                    title="Xóa lọc ngày BMK thanh toán"
                    className="rounded px-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    ✕
                  </button>
                )}
              </div>
              {activeTab === 'raw' ? (
                <select
                  value={classification}
                  onChange={(e) => {
                    setClassification(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="">Tất cả loại</option>
                  <option value="HOLD">Có HOLD KPIs</option>
                  <option value="HOAN">Có HOÀN KPIs</option>
                  <option value="BOTH">Cả HOLD &amp; HOÀN</option>
                  <option value="NGHI_VIEC">Nhãn Nghỉ việc</option>
                  <option value="PRIOR_YEAR">Năm trước → T1</option>
                </select>
              ) : (
                <>
                  <select
                    value={splitType}
                    onChange={(e) => {
                      setSplitType(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  >
                    <option value="">Tất cả trạng thái tách</option>
                    <option value="HOLD_RELEASE">Tách Hoàn KPI</option>
                    <option value="HOLD_RELEASE_PRIOR_YEAR">Tách Hoàn KPI (năm trước → T1)</option>
                    <option value="RESIGN_CURRENT">Tách Nghỉ việc (kỳ hiện tại)</option>
                    <option value="RESIGN_NEXT">Tách Nghỉ việc (kỳ sau)</option>
                    <option value="NO_SPLIT_JAN">Tháng 1 (không tách HOLD)</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={onlySplit}
                      onChange={(e) => {
                        setOnlySplit(e.target.checked);
                        setPage(1);
                      }}
                    />
                    Chỉ dòng bị tách
                  </label>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">MNV</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Họ và tên</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Ngày công</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Phí HĐ (I)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">HOLD (K)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">HOÀN (L)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Tổng TN (N)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Thuế (R)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Thực lĩnh (T)</th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {activeTab === 'raw' ? 'Kỳ gốc (AA)' : 'Kỳ sau tách'}
                  </th>
                  <th className="px-3 py-2.5 text-left font-semibold">
                    {activeTab === 'raw' ? 'Phân loại' : 'Trạng thái tách (AF)'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : activeTab === 'raw' ? (
                  rawItems.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                        Chưa có dữ liệu. Hãy import file TH Phí dịch vụ CTV {year}.xlsx.
                      </td>
                    </tr>
                  ) : (
                    rawItems.map((item) => {
                      const isExpanded = expandedIds.has(item.id);
                      const isLoadingSub = loadingSplitIds.has(item.id);
                      const subRows = splitsByFeeId[item.id] ?? [];
                      return (
                        <Fragment key={item.id}>
                          <tr
                            onClick={() => void openDetail(item.id)}
                            className={`cursor-pointer hover:bg-slate-50 ${isExpanded ? 'bg-slate-50/80' : ''}`}
                          >
                            <td className="px-3 py-2 font-mono font-medium text-slate-900 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                {item.hasSplit ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void toggleExpand(item.id);
                                    }}
                                    title={isExpanded ? 'Thu gọn dữ liệu tách' : `Xem ${item.splitCount ?? ''} dòng sau tách`}
                                    className="inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border border-slate-300 bg-white text-xs font-bold leading-none text-slate-700 hover:border-house-green hover:text-house-green"
                                  >
                                    {isExpanded ? '−' : '+'}
                                  </button>
                                ) : (
                                  <span className="inline-block w-5 flex-shrink-0" />
                                )}
                                <span>{item.employeeCode}</span>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-slate-800 whitespace-nowrap">{item.fullName}</td>
                            <td className="px-3 py-2 text-right">{item.actualWorkdays}</td>
                            <td className="px-3 py-2 text-right">{fmtMoney(item.contractFee)}</td>
                            <td className="px-3 py-2 text-right text-amber-700">{item.holdKpi ? fmtMoney(item.holdKpi) : '-'}</td>
                            <td className="px-3 py-2 text-right text-sky-700">{item.releaseKpi ? fmtMoney(item.releaseKpi) : '-'}</td>
                            <td className="px-3 py-2 text-right font-semibold">{fmtMoney(item.totalIncome)}</td>
                            <td className="px-3 py-2 text-right">{item.personalIncomeTax ? fmtMoney(item.personalIncomeTax) : '-'}</td>
                            <td className="px-3 py-2 text-right">{fmtMoney(item.netIncome)}</td>
                            <td className="px-3 py-2 text-center whitespace-nowrap">
                              {item.rawPeriod}
                              {item.isPriorYearCarryover && (
                                <span className="ml-1 rounded bg-purple-100 px-1 py-0.5 text-[10px] text-purple-700">
                                  → T1
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-slate-600">{item.rawClassification || '—'}</td>
                          </tr>
                          {isExpanded && isLoadingSub && (
                            <tr className="bg-slate-50/60">
                              <td colSpan={11} className="px-10 py-2 text-xs text-slate-500">
                                Đang tải dữ liệu tách...
                              </td>
                            </tr>
                          )}
                          {isExpanded && !isLoadingSub && subRows.map((s) => (
                            <tr
                              key={`sub-${s.id}`}
                              className={
                                s.splitType === 'HOLD_RELEASE' || s.splitType === 'HOLD_RELEASE_PRIOR_YEAR'
                                  ? 'bg-amber-50/60'
                                  : s.splitType === 'RESIGN_CURRENT' || s.splitType === 'RESIGN_NEXT'
                                    ? 'bg-sky-50/60'
                                    : 'bg-slate-50/70'
                              }
                            >
                              <td className="py-1.5 pl-9 pr-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                ↳ #{s.splitIndex}
                              </td>
                              <td className="px-3 py-1.5 text-[11px] text-slate-700 whitespace-nowrap">{s.fullName}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] text-slate-500">{s.actualWorkdays}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] text-slate-500">{fmtMoney(s.contractFee)}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] text-amber-700">{s.holdKpi ? fmtMoney(s.holdKpi) : '-'}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] text-sky-700">{s.releaseKpi ? fmtMoney(s.releaseKpi) : '-'}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] font-semibold text-slate-800">{fmtMoney(s.totalIncome)}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] text-slate-700">{s.personalIncomeTax ? fmtMoney(s.personalIncomeTax) : '-'}</td>
                              <td className="px-3 py-1.5 text-right text-[11px] text-slate-700">{fmtMoney(s.netIncome)}</td>
                              <td className="px-3 py-1.5 text-center text-[11px] whitespace-nowrap">
                                <span className="font-semibold text-house-green">{fmtPeriod(s.targetPeriod)}</span>
                              </td>
                              <td className="px-3 py-1.5 whitespace-nowrap">
                                <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${splitBadgeClass(s.splitType)}`}>
                                  {s.splitLabel}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </Fragment>
                      );
                    })
                  )
                ) : splitItems.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                      Chưa có dữ liệu tách. Hãy import file TH Phí dịch vụ CTV {year}.xlsx để hệ thống tự động tách chi phí.
                    </td>
                  </tr>
                ) : (
                  splitItems.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => void openDetail(s.sourceFeeId)}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        s.splitType === 'HOLD_RELEASE' || s.splitType === 'HOLD_RELEASE_PRIOR_YEAR'
                          ? 'bg-amber-50/40'
                          : s.splitType === 'RESIGN_CURRENT' || s.splitType === 'RESIGN_NEXT'
                            ? 'bg-sky-50/40'
                            : ''
                      }`}
                    >
                      <td className="px-3 py-2 font-mono font-medium text-slate-900">{s.employeeCode}</td>
                      <td className="px-3 py-2 text-slate-800 whitespace-nowrap">{s.fullName}</td>
                      <td className="px-3 py-2 text-right">{s.actualWorkdays}</td>
                      <td className="px-3 py-2 text-right">{fmtMoney(s.contractFee)}</td>
                      <td className="px-3 py-2 text-right text-amber-700">{s.holdKpi ? fmtMoney(s.holdKpi) : '-'}</td>
                      <td className="px-3 py-2 text-right text-sky-700">{s.releaseKpi ? fmtMoney(s.releaseKpi) : '-'}</td>
                      <td className="px-3 py-2 text-right font-semibold">{fmtMoney(s.totalIncome)}</td>
                      <td className="px-3 py-2 text-right">{s.personalIncomeTax ? fmtMoney(s.personalIncomeTax) : '-'}</td>
                      <td className="px-3 py-2 text-right">{fmtMoney(s.netIncome)}</td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        <span className="font-semibold text-house-green">{fmtPeriod(s.targetPeriod)}</span>
                        {s.originalPeriod !== s.targetPeriod && (
                          <span className="block text-[10px] text-slate-400">gốc: {s.originalPeriod}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${splitBadgeClass(s.splitType)}`}>
                          {s.splitLabel}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Tổng cộng: <strong className="text-slate-800">{fmtMoney(total)}</strong> bản ghi</span>
              <span>•</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} / trang
                  </option>
                ))}
              </select>
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        title={`Xóa dữ liệu phí dịch vụ năm ${year}`}
        message={
          <>
            Bạn có chắc chắn muốn xóa toàn bộ dữ liệu quản lý phí dịch vụ CTV của <strong>năm {year}</strong>?
          </>
        }
        note="Thao tác này sẽ xóa dữ liệu gốc (bmk_ctv_service_fees), dữ liệu sau tách (bmk_ctv_service_fee_splits) và sổ cái HOLD/HOÀN của năm đang chọn. Không thể hoàn tác."
        confirmLabel="OK, Xóa dữ liệu"
        cancelLabel="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {/* Detail Modal */}
      {detailModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setDetailModal(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Chi tiết tách chi phí — {detailModal.item.employeeCode} ({detailModal.item.fullName})
                </h2>
                <p className="text-xs text-slate-500">
                  Kỳ gốc: {detailModal.item.rawPeriod} | Ngày công: {detailModal.item.actualWorkdays} | Phí HĐ: {fmtMoney(detailModal.item.contractFee)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-4">
              <div><span className="text-slate-500">HOLD (K):</span> <strong className="text-amber-700">{fmtMoney(detailModal.item.holdKpi)}</strong></div>
              <div><span className="text-slate-500">HOÀN (L):</span> <strong className="text-sky-700">{fmtMoney(detailModal.item.releaseKpi)}</strong></div>
              <div><span className="text-slate-500">Tổng TN (N):</span> <strong>{fmtMoney(detailModal.item.totalIncome)}</strong></div>
              <div><span className="text-slate-500">Thuế (R):</span> <strong>{fmtMoney(detailModal.item.personalIncomeTax)}</strong></div>
            </div>

            <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-800">
              Các dòng sau tách ({detailModal.splits.length})
            </h3>
            {detailModal.splits.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa chạy tách chi phí cho năm này.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">#</th>
                      <th className="px-3 py-2 text-left">Trạng thái tách (AF)</th>
                      <th className="px-3 py-2 text-center">Kỳ đích</th>
                      <th className="px-3 py-2 text-right">HOLD (K)</th>
                      <th className="px-3 py-2 text-right">HOÀN (L)</th>
                      <th className="px-3 py-2 text-right">Tổng TN (N)</th>
                      <th className="px-3 py-2 text-right">Thuế (R)</th>
                      <th className="px-3 py-2 text-right">Thực lĩnh (T)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailModal.splits.map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2">{s.splitIndex}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${splitBadgeClass(s.splitType)}`}>
                            {s.splitLabel}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center font-semibold">{fmtPeriod(s.targetPeriod)}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(s.holdKpi)}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(s.releaseKpi)}</td>
                        <td className="px-3 py-2 text-right font-semibold">{fmtMoney(s.totalIncome)}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(s.personalIncomeTax)}</td>
                        <td className="px-3 py-2 text-right">{fmtMoney(s.netIncome)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
