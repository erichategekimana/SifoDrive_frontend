import React, { Suspense } from 'react';
import { useAgentsStaffData } from '../../../features/agents-staff/hooks/useAgentsStaffData';
import { StaffSection } from '../../../features/agents-staff/components/staff/StaffSection';
import { Spinner } from '../../../components/common/Spinner';
import { lazyLoad } from '../../../routes/lazyLoad';
import { AgentsStaffHeader } from './AgentsStaffHeader';
import { AgentsStaffTabsNav } from './AgentsStaffTabsNav';

const StaffAuditModal = lazyLoad(() => import('../../../features/agents-staff/components/staff/StaffAuditModal'), 'StaffAuditModal');
const CreateStaffModal = lazyLoad(() => import('../../../features/agents-staff/components/staff/CreateStaffModal'), 'CreateStaffModal');
const EditStaffModal = lazyLoad(() => import('../../../features/agents-staff/components/staff/EditStaffModal'), 'EditStaffModal');
const AgentDirectorySection = lazyLoad(() => import('../../../features/agents-staff/components/agents/AgentDirectorySection'), 'AgentDirectorySection');
const AgentLedgerModal = lazyLoad(() => import('../../../features/agents-staff/components/agents/AgentLedgerModal'), 'AgentLedgerModal');
const AgentPayoutModal = lazyLoad(() => import('../../../features/agents-staff/components/agents/AgentPayoutModal'), 'AgentPayoutModal');
const CommissionRatesSection = lazyLoad(() => import('../../../features/agents-staff/components/commissions/CommissionRatesSection'), 'CommissionRatesSection');

export const AdminAgentsStaffPage: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    agentSubTab,
    setAgentSubTab,
    staffRoleFilter,
    setStaffRoleFilter,
    selectedAgentFilter,
    setSelectedAgentFilter,
    agentLedgerModal,
    agentModalSearchQuery,
    setAgentModalSearchQuery,
    auditingStaff,
    staffAuditLogs,
    isAuditLoading,
    auditSearchQuery,
    setAuditSearchQuery,
    auditSeverityFilter,
    setAuditSeverityFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
    isSubmitting,
    staffList,
    commissionRates,
    commissionsLedger,
    isCreateStaffModalOpen,
    setIsCreateStaffModalOpen,
    isEditStaffModalOpen,
    setIsEditStaffModalOpen,
    isPayoutModalOpen,
    setIsPayoutModalOpen,
    selectedStaff,
    newPhone,
    setNewPhone,
    newFirstName,
    setNewFirstName,
    newLastName,
    setNewLastName,
    newEmail,
    setNewEmail,
    newRole,
    setNewRole,
    newPassword,
    setNewPassword,
    newBusinessName,
    setNewBusinessName,
    newNationalId,
    setNewNationalId,
    newDistrict,
    setNewDistrict,
    newSector,
    setNewSector,
    newSchoolName,
    setNewSchoolName,
    editFirstName,
    setEditFirstName,
    editLastName,
    setEditLastName,
    editEmail,
    setEditEmail,
    editBusinessName,
    setEditBusinessName,
    editDistrict,
    setEditDistrict,
    editSector,
    setEditSector,
    editSchoolName,
    setEditSchoolName,
    editIsApproved,
    setEditIsApproved,
    editAllowedServices,
    setEditAllowedServices,
    messagingStaff,
    setMessagingStaff,
    messageSubject,
    setMessageSubject,
    messageBody,
    setMessageBody,
    handleSendDirectMessage,
    payoutAmount,
    setPayoutAmount,
    payoutNotes,
    setPayoutNotes,
    editingRate,
    setEditingRate,
    newRateFee,
    setNewRateFee,
    filteredStaffList,
    filteredAgentList,
    filteredStaffAuditLogs,
    filteredLedger,
    agentModalLedger,
    handleViewAgentLedger,
    handleCloseAgentLedgerModal,
    handleAuditStaff,
    handleCloseAudit,
    handleRefreshAudit,
    handleCreateStaff,
    handleOpenEdit,
    handleSaveEdit,
    handleToggleStaffActive,
    handleOpenPayout,
    handleProcessPayout,
    handleUpdateCommissionRate,
    totalStaffCount,
    totalAgentCount,
  } = useAgentsStaffData();

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px 20px', minHeight: '100vh' }}>
      {/* 1. Header */}
      <AgentsStaffHeader
        activeTab={activeTab}
        onAddStaff={() => {
          setNewRole('TUTOR');
          setIsCreateStaffModalOpen(true);
        }}
        onAddAgent={() => {
          setNewRole('AGENT');
          setIsCreateStaffModalOpen(true);
        }}
      />

      {/* 2. Main Section Tabs */}
      <AgentsStaffTabsNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSearchQuery('');
        }}
        totalStaffCount={totalStaffCount}
        totalAgentCount={totalAgentCount}
        ratesCount={commissionRates.length}
      />

      {/* 3. Section 1: Staffs */}
      {activeTab === 'staffs' && (
        <StaffSection
          staffList={filteredStaffList}
          isLoading={isLoading}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          staffRoleFilter={staffRoleFilter}
          setStaffRoleFilter={setStaffRoleFilter}
          onAuditStaff={handleAuditStaff}
          onOpenEdit={handleOpenEdit}
          onToggleStaffActive={handleToggleStaffActive}
        />
      )}

      {/* 4. Section 2: Agents */}
      {activeTab === 'agents' && (
        <Suspense fallback={<div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}><Spinner /></div>}>
          <AgentDirectorySection
            agentSubTab={agentSubTab}
            setAgentSubTab={setAgentSubTab}
            filteredAgentList={filteredAgentList}
            commissionsLedger={commissionsLedger}
            filteredLedger={filteredLedger}
            selectedAgentFilter={selectedAgentFilter}
            setSelectedAgentFilter={setSelectedAgentFilter}
            staffList={staffList}
            totalAgentCount={totalAgentCount}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isLoading={isLoading}
            onViewAgentLedger={handleViewAgentLedger}
            onOpenPayout={handleOpenPayout}
            onOpenEdit={handleOpenEdit}
            onToggleStaffActive={handleToggleStaffActive}
            onMessageAgent={(agent) => {
              setMessagingStaff(agent);
              setMessageSubject('');
              setMessageBody('');
            }}
          />
        </Suspense>
      )}

      {/* 5. Section 3: Commission Rates */}
      {activeTab === 'rates' && (
        <Suspense fallback={<div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}><Spinner /></div>}>
          <CommissionRatesSection
            commissionRates={commissionRates}
            editingRate={editingRate}
            setEditingRate={setEditingRate}
            newRateFee={newRateFee}
            setNewRateFee={setNewRateFee}
            isSubmitting={isSubmitting}
            onUpdateCommissionRate={handleUpdateCommissionRate}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>
        {/* MODAL: Staff Activity Audit */}
        {auditingStaff && (
          <StaffAuditModal
            auditingStaff={auditingStaff}
            staffList={staffList}
            staffAuditLogs={staffAuditLogs}
            filteredStaffAuditLogs={filteredStaffAuditLogs}
            isAuditLoading={isAuditLoading}
            auditSearchQuery={auditSearchQuery}
            setAuditSearchQuery={setAuditSearchQuery}
            auditSeverityFilter={auditSeverityFilter}
            setAuditSeverityFilter={setAuditSeverityFilter}
            onAuditStaff={handleAuditStaff}
            onClose={handleCloseAudit}
            onRefreshAudit={handleRefreshAudit}
          />
        )}

        {/* MODAL: Create Staff / Agent */}
        {isCreateStaffModalOpen && (
          <CreateStaffModal
            isOpen={isCreateStaffModalOpen}
            onClose={() => setIsCreateStaffModalOpen(false)}
            onSubmit={handleCreateStaff}
            isSubmitting={isSubmitting}
            newRole={newRole}
            setNewRole={setNewRole}
            newPhone={newPhone}
            setNewPhone={setNewPhone}
            newFirstName={newFirstName}
            setNewFirstName={setNewFirstName}
            newLastName={newLastName}
            setNewLastName={setNewLastName}
            newEmail={newEmail}
            setNewEmail={setNewEmail}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            newBusinessName={newBusinessName}
            setNewBusinessName={setNewBusinessName}
            newNationalId={newNationalId}
            setNewNationalId={setNewNationalId}
            newDistrict={newDistrict}
            setNewDistrict={setNewDistrict}
            newSector={newSector}
            setNewSector={setNewSector}
            newSchoolName={newSchoolName}
            setNewSchoolName={setNewSchoolName}
          />
        )}

        {/* MODAL: Edit Staff */}
        {isEditStaffModalOpen && (
          <EditStaffModal
            isOpen={isEditStaffModalOpen}
            onClose={() => setIsEditStaffModalOpen(false)}
            onSubmit={handleSaveEdit}
            isSubmitting={isSubmitting}
            selectedStaff={selectedStaff}
            editFirstName={editFirstName}
            setEditFirstName={setEditFirstName}
            editLastName={editLastName}
            setEditLastName={setEditLastName}
            editEmail={editEmail}
            setEditEmail={setEditEmail}
            editBusinessName={editBusinessName}
            setEditBusinessName={setEditBusinessName}
            editDistrict={editDistrict}
            setEditDistrict={setEditDistrict}
            editSector={editSector}
            setEditSector={setEditSector}
            editSchoolName={editSchoolName}
            setEditSchoolName={setEditSchoolName}
            editIsApproved={editIsApproved}
            setEditIsApproved={setEditIsApproved}
            editAllowedServices={editAllowedServices}
            setEditAllowedServices={setEditAllowedServices}
          />
        )}
      </Suspense>

      {/* MODAL: Message Agent / Staff */}
      {messagingStaff && (
        <div
          onClick={() => setMessagingStaff(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '440px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px 24px' }}
          >
            <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Message {messagingStaff.full_name || messagingStaff.phone_number}
            </h3>
            <form onSubmit={handleSendDirectMessage} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                placeholder="Subject"
                value={messageSubject}
                onChange={(e) => setMessageSubject(e.target.value)}
                className="input"
                style={{ width: '100%' }}
              />
              <textarea
                required
                rows={4}
                placeholder="Write a message or instruction..."
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                className="input"
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setMessagingStaff(null)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-sm">
                  {isSubmitting ? 'Sending...' : 'Send'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {/* MODAL: Individual Agent Commission Ledger */}
        {agentLedgerModal && (
          <AgentLedgerModal
            agentLedgerModal={agentLedgerModal}
            agentModalLedger={agentModalLedger}
            commissionsLedger={commissionsLedger}
            agentModalSearchQuery={agentModalSearchQuery}
            setAgentModalSearchQuery={setAgentModalSearchQuery}
            onClose={handleCloseAgentLedgerModal}
            onOpenPayout={handleOpenPayout}
          />
        )}

        {/* MODAL: Payout Modal */}
        {isPayoutModalOpen && (
          <AgentPayoutModal
            isOpen={isPayoutModalOpen}
            onClose={() => setIsPayoutModalOpen(false)}
            onSubmit={handleProcessPayout}
            isSubmitting={isSubmitting}
            selectedStaff={selectedStaff}
            payoutAmount={payoutAmount}
            setPayoutAmount={setPayoutAmount}
            payoutNotes={payoutNotes}
            setPayoutNotes={setPayoutNotes}
          />
        )}
      </Suspense>
    </div>
  );
};

export default AdminAgentsStaffPage;
