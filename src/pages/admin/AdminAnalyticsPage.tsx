import React from 'react';
import { Spinner } from '../../components/common/Spinner';
import {
  useAdminAnalyticsData,
  AnalyticsHeader,
  AnalyticsExecutiveRibbon,
  AnalyticsTabsNav,
  FinanceAnalyticsTab,
  StudentsAnalyticsTab,
  LmsAnalyticsTab,
  PublicAnalyticsTab,
  UsersAnalyticsTab,
  AppsAnalyticsTab,
  OperationsAnalyticsTab,
} from '../../features/analytics';

export const AdminAnalyticsPage: React.FC = () => {
  const {
    timeframe,
    setTimeframe,
    year,
    setYear,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    activeTab,
    setActiveTab,
    data,
    isLoading,
    isRefreshing,
    handleRefresh,
    handleExportJson,
    handleExportCsv,
    formatCurrency,
    formatNumber,
  } = useAdminAnalyticsData();

  const allowedSections = data?.meta?.sections_allowed || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <AnalyticsHeader
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        year={year}
        onYearChange={setYear}
        customStart={customStart}
        onCustomStartChange={setCustomStart}
        customEnd={customEnd}
        onCustomEndChange={setCustomEnd}
        meta={data?.meta}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onExportJson={handleExportJson}
        onExportCsv={handleExportCsv}
      />

      {isLoading && !data ? (
        <div style={{ padding: '64px 0', display: 'flex', justifyContent: 'center' }}>
          <Spinner size={30} message="Loading platform analytics..." />
        </div>
      ) : (
        <>
          <AnalyticsExecutiveRibbon
            executive={data?.executive}
            allowedSections={allowedSections}
            formatCurrency={formatCurrency}
            formatNumber={formatNumber}
          />

          <AnalyticsTabsNav
            activeTab={activeTab}
            onTabChange={setActiveTab}
            allowedSections={allowedSections}
          />

          {activeTab === 'finance' && (
            <FinanceAnalyticsTab
              finance={data?.finance}
              formatCurrency={formatCurrency}
              formatNumber={formatNumber}
            />
          )}

          {activeTab === 'students' && (
            <StudentsAnalyticsTab
              students={data?.students}
              formatNumber={formatNumber}
            />
          )}

          {activeTab === 'lms' && (
            <LmsAnalyticsTab
              lms={data?.lms}
              formatNumber={formatNumber}
            />
          )}

          {activeTab === 'public' && (
            <PublicAnalyticsTab
              pub={data?.public}
              formatCurrency={formatCurrency}
              formatNumber={formatNumber}
            />
          )}

          {activeTab === 'users' && (
            <UsersAnalyticsTab
              users={data?.users}
              formatNumber={formatNumber}
            />
          )}

          {activeTab === 'apps' && (
            <AppsAnalyticsTab
              apps={data?.apps}
              formatNumber={formatNumber}
            />
          )}

          {activeTab === 'operations' && (
            <OperationsAnalyticsTab
              operations={data?.operations}
              formatNumber={formatNumber}
            />
          )}
        </>
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
