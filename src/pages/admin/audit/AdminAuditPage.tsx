import React from 'react';
import {
  useAdminAuditData,
  AuditHeader,
  AuditFiltersBar,
  AuditLogsTable,
  AuditDetailModal,
} from '../../../features/audit';

export const AdminAuditPage: React.FC = () => {
  const {
    logsData,
    integrityStats,
    isLoading,
    isVerifying,
    search,
    setSearch,
    actionFilter,
    setActionFilter,
    severityFilter,
    setSeverityFilter,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    includeReads,
    setIncludeReads,
    page,
    setPage,
    selectedLog,
    isDetailLoading,
    openDetail,
    closeDetail,
    loadLogs,
    handleVerifyIntegrity,
    resetFilters,
  } = useAdminAuditData();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <AuditHeader
        integrityStats={integrityStats}
        isVerifying={isVerifying}
        isLoading={isLoading}
        onRefresh={loadLogs}
        onVerify={handleVerifyIntegrity}
      />

      <AuditFiltersBar
        search={search}
        setSearch={setSearch}
        actionFilter={actionFilter}
        setActionFilter={setActionFilter}
        severityFilter={severityFilter}
        setSeverityFilter={setSeverityFilter}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        includeReads={includeReads}
        setIncludeReads={setIncludeReads}
        onReset={resetFilters}
      />

      <AuditLogsTable
        logsData={logsData}
        isLoading={isLoading}
        page={page}
        setPage={setPage}
        onSelectLog={openDetail}
      />

      <AuditDetailModal
        log={selectedLog}
        isLoading={isDetailLoading}
        onClose={closeDetail}
      />
    </div>
  );
};

export default AdminAuditPage;
