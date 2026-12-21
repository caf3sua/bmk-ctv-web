import { useCallback, useEffect, useState } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import {
  downloadServiceFeeHistoryFile,
  listServiceFeeHistory,
} from '../services/api/serviceFees';
import type { ServiceFeeHistoryItem } from '../types/serviceFee';
import { formatDateTime } from '../utils/date';

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];
const PAGE_SIZE_OPTIONS = [20, 50, 100];

const ACTION_OPTIONS = [
  { value: '', label: 'Tất cả thao tác' },
  { value: 'IMPORT', label: 'Import Excel phí dịch vụ' },
  { value: 'DELETE', label: 'Xóa dữ liệu phí dịch vụ' },
  { value: 'EXPORT', label: 'Export Excel phí dịch vụ' },
  { value: 'EXPORT_HOLD_TRACKING', label: 'Export Theo dõi Hoàn & Hold' },
  { value: 'UPDATE_STANDARD_WORKDAYS', label: 'Cập nhật ngày công chuẩn' },
  { value: 'IMPORT_STANDARD_WORKDAYS', label: 'Import ngày công chuẩn' },
  { value: 'SPLIT', label: 'Chạy tách chi phí' },
];

function actionBadgeClass(action: string): string {
  if (action === 'IMPORT' || action === 'IMPORT_STANDARD_WORKDAYS') {
    return 'bg-sky-100 text-sky-800 border-sky-200';
  }
  if (action === 'DELETE') {
    return 'bg-rose-100 text-rose-800 border-rose-200';
  }
  if (action === 'EXPORT' || action === 'EXPORT_HOLD_TRACKING') {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  }
  if (action === 'UPDATE_STANDARD_WORKDAYS') {
    return 'bg-amber-100 text-amber-800 border-amber-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export default function ServiceFeeHistoryPage() {
  const [year, setYear] = useState<string>('');
  const [action, setAction] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const [items, setItems] = useState<ServiceFeeHistoryItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [loading, setLoading] = useState<boolean>(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [detailModal, setDetailModal] = useState<ServiceFeeHistoryItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listServiceFeeHistory({
        year: year ? Number(year) : undefined,
        action: action || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
        page,
        pageSize,
      });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được lịch sử thay đổi');
    } finally {
      setLoading(false);
    }
  }, [year, action, statusFilter, search, page, pageSize]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleDownload = async (item: ServiceFeeHistoryItem) => {
    if (downloadingId || !item.s3Key) return;
    setDownloadingId(item.id);
    try {
      await downloadServiceFeeHistoryFile(item.id, item.filename || 'import.xlsx');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải xuống file');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <Layout>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Lịch sử thay đổi phí dịch vụ</h1>
            <p className="mt-1 text-sm text-slate-500">
              Theo dõi toàn bộ thao tác Import, Export, Xóa dữ liệu, Cấu hình ngày công chuẩn và lưu vết file import.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadData()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Làm mới
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4">
            <input
              type="text"
              placeholder="Tìm tên file, người thực hiện, thông báo..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-house-green focus:outline-none"
            />
            <select
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">Tất cả năm</option>
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="success">Thành công</option>
              <option value="fail">Thất bại</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">Thời gian</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Người thực hiện</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Thao tác</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Năm</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Trạng thái</th>
                  <th className="px-3 py-2.5 text-left font-semibold">File / Thông báo</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Chưa có lịch sử thay đổi nào.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const warnCount = item.warnings?.length ?? 0;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-medium text-slate-900">{item.actorName || '—'}</div>
                          {item.username && (
                            <div className="text-[11px] text-slate-400">@{item.username}</div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${actionBadgeClass(
                              item.action,
                            )}`}
                          >
                            {item.actionLabel || item.action}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-medium text-slate-800">
                          {item.year || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              item.status === 'success'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {item.status === 'success' ? 'Thành công' : 'Thất bại'}
                          </span>
                        </td>
                        <td className="max-w-md px-3 py-2.5">
                          {item.filename && (
                            <div className="truncate font-mono text-[11px] font-medium text-slate-800">
                              {item.filename}
                            </div>
                          )}
                          <div className="line-clamp-2 text-slate-600">{item.message}</div>
                          {warnCount > 0 && (
                            <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                              {warnCount} cảnh báo
                            </span>
                          )}
                          {item.errorDetail && (
                            <div className="mt-1 truncate text-[11px] text-rose-600">
                              Lỗi: {item.errorDetail}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailModal(item)}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Chi tiết
                            </button>
                            {item.s3Key && (
                              <button
                                type="button"
                                disabled={downloadingId === item.id}
                                onClick={() => void handleDownload(item)}
                                className="rounded bg-house-green px-2.5 py-1 text-[11px] font-medium text-white hover:bg-house-green/90 disabled:opacity-60"
                              >
                                {downloadingId === item.id ? 'Đang tải...' : 'Tải file'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>
                Tổng cộng: <strong className="text-slate-800">{total}</strong> bản ghi
              </span>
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

      {/* Detail Modal */}
      {detailModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setDetailModal(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Chi tiết lịch sử — {detailModal.actionLabel || detailModal.action}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatDateTime(detailModal.createdAt)} • {detailModal.actorName} (
                  {detailModal.username}) • Năm {detailModal.year}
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

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="font-semibold text-slate-700">Thông báo:</div>
                <p className="mt-1 text-slate-800">{detailModal.message}</p>
                {detailModal.filename && (
                  <p className="mt-1.5 text-slate-600">
                    File: <span className="font-mono font-medium">{detailModal.filename}</span>
                  </p>
                )}
              </div>

              {detailModal.errorDetail && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-800">
                  <div className="font-semibold">Chi tiết lỗi:</div>
                  <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px]">
                    {detailModal.errorDetail}
                  </pre>
                </div>
              )}

              {detailModal.warnings && detailModal.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <div className="font-semibold">
                    Cảnh báo khi xử lý ({detailModal.warnings.length}):
                  </div>
                  <ul className="mt-1.5 max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-[11px]">
                    {detailModal.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {detailModal.details && Object.keys(detailModal.details).length > 0 && (
                <div>
                  <div className="mb-1.5 font-semibold text-slate-700">Thông tin chi tiết:</div>
                  <pre className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700">
                    {JSON.stringify(detailModal.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-3">
              {detailModal.s3Key && (
                <button
                  type="button"
                  disabled={downloadingId === detailModal.id}
                  onClick={() => void handleDownload(detailModal)}
                  className="rounded-lg bg-house-green px-3.5 py-1.5 text-xs font-medium text-white hover:bg-house-green/90 disabled:opacity-60"
                >
                  {downloadingId === detailModal.id ? 'Đang tải...' : 'Tải file đã import'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
