import { useState, useEffect, useCallback } from 'react';
import {
  AdminService,
  type AuditLogItem,
  type AuditIntegrityStats,
  type PaginatedResult,
} from '../../../core/services/AdminService';
import { useToast } from '../../../context/ToastContext';

export const useAdminAuditData = () => {
  const [logsData, setLogsData] = useState<PaginatedResult<AuditLogItem>>({ count: 0, results: [] });
  const [integrityStats, setIntegrityStats] = useState<AuditIntegrityStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [includeReads, setIncludeReads] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);

  // Detail modal
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);

  const adminService = AdminService.getInstance();
  const { success, error: toastError } = useToast();

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getAuditLogs({
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
        severity: severityFilter !== 'ALL' ? severityFilter : undefined,
        search: search.trim() || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        include_reads: includeReads,
        page,
        page_size: 25,
      });
      setLogsData(res);
    } catch (err: any) {
      toastError(err?.message || 'Failed to load audit logs.');
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter, severityFilter, search, dateFrom, dateTo, includeReads, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleVerifyIntegrity = async () => {
    setIsVerifying(true);
    try {
      const stats = await adminService.getIntegrityStats();
      setIntegrityStats(stats);
      const tampered = stats?.tampered_count ?? stats?.failed ?? 0;
      if (tampered === 0) {
        success(`Verified ${stats?.total_records ?? stats?.checked ?? 0} recent records: intact.`);
      } else {
        toastError(`Integrity check found ${tampered} tampered record(s).`);
      }
    } catch (err: any) {
      toastError(err?.message || 'Failed to verify integrity.');
    } finally {
      setIsVerifying(false);
    }
  };

  const openDetail = async (log: AuditLogItem) => {
    setSelectedLog(log);
    setIsDetailLoading(true);
    try {
      const full = await adminService.getAuditLogDetail(log.id);
      setSelectedLog(full);
    } catch (err: any) {
      toastError(err?.message || 'Failed to load event details.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const closeDetail = () => setSelectedLog(null);

  const resetFilters = () => {
    setSearch('');
    setActionFilter('ALL');
    setSeverityFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setIncludeReads(false);
    setPage(1);
  };

  return {
    logsData,
    integrityStats,
    isLoading,
    isVerifying,
    search,
    setSearch: (v: string) => {
      setSearch(v);
      setPage(1);
    },
    actionFilter,
    setActionFilter: (v: string) => {
      setActionFilter(v);
      setPage(1);
    },
    severityFilter,
    setSeverityFilter: (v: string) => {
      setSeverityFilter(v);
      setPage(1);
    },
    dateFrom,
    setDateFrom: (v: string) => {
      setDateFrom(v);
      setPage(1);
    },
    dateTo,
    setDateTo: (v: string) => {
      setDateTo(v);
      setPage(1);
    },
    includeReads,
    setIncludeReads: (v: boolean) => {
      setIncludeReads(v);
      setPage(1);
    },
    page,
    setPage,
    selectedLog,
    isDetailLoading,
    openDetail,
    closeDetail,
    loadLogs,
    handleVerifyIntegrity,
    resetFilters,
  };
};
