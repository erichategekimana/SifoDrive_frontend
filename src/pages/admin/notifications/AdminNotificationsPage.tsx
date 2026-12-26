import React from 'react';
import { BroadcastModal } from '../../../components/admin/BroadcastModal';
import {
  useNotificationsAdmin,
  NotificationsHeader,
  GatewayBanner,
  SMSLogsSection,
  SingleSMSDispatchSection,
  SMSTemplatesSection,
  SMSApiKeysSection,
  SMSGatewayStatusSection,
  SMSLogDetailModal,
} from '../../../features/notifications';
import { NotificationsTabsNav } from './NotificationsTabsNav';

export const AdminNotificationsPage: React.FC = () => {
  const {
    logsData,
    templates,
    apiClients,
    revealedApiKey,
    setRevealedApiKey,
    savingApiKeyId,
    gatewayStatus,
    activeTab,
    setActiveTab,
    isLoading,
    isPingingGateway,
    isBroadcastOpen,
    setIsBroadcastOpen,
    phoneFilter,
    setPhoneFilter,
    statusFilter,
    setStatusFilter,
    sourceAppFilter,
    setSourceAppFilter,
    sourceAppOptions,
    page,
    setPage,
    pageSize,
    singlePhone,
    setSinglePhone,
    singleMessage,
    setSingleMessage,
    singleType,
    setSingleType,
    isSendingSingle,
    lastSingleResult,
    inspectLog,
    setInspectLog,
    retryingId,
    isSeedingTemplates,
    savingTemplateId,
    charCount,
    segments,
    loadData,
    handlePingGateway,
    handleSendSingleSMS,
    handleRetry,
    handleUseTemplate,
    handleSeedDefaultTemplates,
    handleSaveTemplate,
    handleToggleTemplateActive,
    handleDeleteTemplate,
    handleCreateApiClient,
    handleUpdateApiClient,
    handleToggleApiClientActive,
    handleRotateApiClientKey,
    handleDeleteApiClient,
  } = useNotificationsAdmin();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Title & Actions Bar */}
      <NotificationsHeader
        gatewayStatus={gatewayStatus}
        isLoading={isLoading}
        onRefresh={loadData}
        onOpenBroadcast={() => setIsBroadcastOpen(true)}
      />

      {/* Gateway Quick Status Banner */}
      <GatewayBanner
        gatewayStatus={gatewayStatus}
        isPingingGateway={isPingingGateway}
        onPingGateway={handlePingGateway}
      />

      {/* Main Tabs Navigation */}
      <NotificationsTabsNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        logsCount={logsData.count}
        templatesCount={templates.length}
        apiKeysCount={apiClients.length}
      />

      {/* Tab 1: Delivery Audit Logs */}
      {activeTab === 'LOGS' && (
        <SMSLogsSection
          logsData={logsData}
          isLoading={isLoading}
          phoneFilter={phoneFilter}
          setPhoneFilter={setPhoneFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          sourceAppFilter={sourceAppFilter}
          setSourceAppFilter={setSourceAppFilter}
          sourceAppOptions={sourceAppOptions}
          page={page}
          setPage={setPage}
          pageSize={pageSize}
          retryingId={retryingId}
          onInspect={setInspectLog}
          onRetry={handleRetry}
        />
      )}

      {/* Tab 2: Send Single SMS */}
      {activeTab === 'SINGLE_SMS' && (
        <SingleSMSDispatchSection
          singlePhone={singlePhone}
          setSinglePhone={setSinglePhone}
          singleMessage={singleMessage}
          setSingleMessage={setSingleMessage}
          singleType={singleType}
          setSingleType={setSingleType}
          isSendingSingle={isSendingSingle}
          senderId={gatewayStatus?.sender_id || '—'}
          endpointUrl={gatewayStatus?.send_endpoint || gatewayStatus?.endpoint}
          providerName={gatewayStatus?.provider}
          lastSingleResult={lastSingleResult}
          charCount={charCount}
          segments={segments}
          onSubmit={handleSendSingleSMS}
        />
      )}

      {/* Tab 3: Automated SMS & Templates */}
      {activeTab === 'TEMPLATES' && (
        <SMSTemplatesSection
          templates={templates}
          isSeedingTemplates={isSeedingTemplates}
          savingTemplateId={savingTemplateId}
          onUseTemplate={handleUseTemplate}
          onSeedDefaults={handleSeedDefaultTemplates}
          onSaveTemplate={handleSaveTemplate}
          onToggleTemplateActive={handleToggleTemplateActive}
          onDeleteTemplate={handleDeleteTemplate}
        />
      )}

      {/* Tab 4: External API Keys & Connected Apps */}
      {activeTab === 'API_KEYS' && (
        <SMSApiKeysSection
          apiClients={apiClients}
          revealedApiKey={revealedApiKey}
          onDismissRevealedKey={() => setRevealedApiKey(null)}
          savingApiKeyId={savingApiKeyId}
          onCreateClient={handleCreateApiClient}
          onUpdateClient={handleUpdateApiClient}
          onToggleActive={handleToggleApiClientActive}
          onRotateKey={handleRotateApiClientKey}
          onDeleteClient={handleDeleteApiClient}
        />
      )}

      {/* Tab 5: Gateway Diagnostics */}
      {activeTab === 'GATEWAY' && (
        <SMSGatewayStatusSection
          gatewayStatus={gatewayStatus}
          isPingingGateway={isPingingGateway}
          onPingGateway={handlePingGateway}
        />
      )}

      {/* Inspect Log Detail Modal */}
      <SMSLogDetailModal
        inspectLog={inspectLog}
        onClose={() => setInspectLog(null)}
        onRetry={handleRetry}
        retryingId={retryingId}
      />

      {/* Broadcast SMS Modal */}
      <BroadcastModal
        isOpen={isBroadcastOpen}
        onClose={() => setIsBroadcastOpen(false)}
        onSuccess={() => loadData()}
      />
    </div>
  );
};

export default AdminNotificationsPage;
