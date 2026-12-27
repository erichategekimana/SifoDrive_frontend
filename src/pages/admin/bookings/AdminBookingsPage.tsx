import React from 'react';
import {
  useAdminBookingsData,
  BookingsHeader,
  BookingFiltersBar,
  BookingOrdersTable,
  CategoryPricingSection,
  BookingActionDialog,
  BookingDetailModal,
} from '../../../features/bookings';
import { BookingsTabsNav } from './BookingsTabsNav';

export const AdminBookingsPage: React.FC = () => {
  const {
    ordersData,
    pricing,
    assignableAgents,
    activeTab,
    setActiveTab,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    isLoading,
    detailOrder,
    isDetailLoading,
    openDetail,
    closeDetail,
    actionOrder,
    actionType,
    agentId,
    setAgentId,
    nextStatus,
    setNextStatus,
    agentNotes,
    setAgentNotes,
    billingNumber,
    setBillingNumber,
    applicationNumber,
    setApplicationNumber,
    confirmedTestDate,
    setConfirmedTestDate,
    confirmedTestTime,
    setConfirmedTestTime,
    confirmedVenue,
    setConfirmedVenue,
    confirmationPdf,
    setConfirmationPdf,
    isSubmitting,
    loadData,
    handleSearch,
    handleExecuteAction,
    openAction,
    closeAction,
  } = useAdminBookingsData();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Title & Actions */}
      <BookingsHeader
        isLoading={isLoading}
        onRefresh={loadData}
      />

      {/* Tabs */}
      <BookingsTabsNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ordersCount={ordersData.count}
      />

      {activeTab === 'ORDERS' ? (
        <>
          <BookingFiltersBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onSearch={handleSearch}
          />

          <BookingOrdersTable
            ordersData={ordersData}
            isLoading={isLoading}
            onOpenAction={openAction}
            onSelectOrder={openDetail}
          />
        </>
      ) : (
        <CategoryPricingSection pricing={pricing} />
      )}

      {/* Detail Modal */}
      <BookingDetailModal
        order={detailOrder}
        isLoading={isDetailLoading}
        onClose={closeDetail}
        onOpenAction={openAction}
      />

      {/* Action Dialog Modal */}
      <BookingActionDialog
        actionOrder={actionOrder}
        actionType={actionType}
        assignableAgents={assignableAgents}
        onClose={closeAction}
        onSubmit={handleExecuteAction}
        agentId={agentId}
        setAgentId={setAgentId}
        nextStatus={nextStatus}
        setNextStatus={setNextStatus}
        agentNotes={agentNotes}
        setAgentNotes={setAgentNotes}
        billingNumber={billingNumber}
        setBillingNumber={setBillingNumber}
        applicationNumber={applicationNumber}
        setApplicationNumber={setApplicationNumber}
        confirmedTestDate={confirmedTestDate}
        setConfirmedTestDate={setConfirmedTestDate}
        confirmedTestTime={confirmedTestTime}
        setConfirmedTestTime={setConfirmedTestTime}
        confirmedVenue={confirmedVenue}
        setConfirmedVenue={setConfirmedVenue}
        confirmationPdf={confirmationPdf}
        setConfirmationPdf={setConfirmationPdf}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default AdminBookingsPage;
