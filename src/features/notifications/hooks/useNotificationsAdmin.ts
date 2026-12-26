import { useState, useEffect, useCallback } from 'react';
import {
  AdminService,
  type SMSLogItem,
  type SMSTemplateItem,
  type SMSApiClientItem,
  type GatewayStatusItem,
  type PaginatedResult,
} from '../../../core/services/AdminService';
import { useToast } from '../../../context/ToastContext';
import type { NotificationsTab } from '../types';

const PAGE_SIZE = 20;

export const useNotificationsAdmin = () => {
  const [logsData, setLogsData] = useState<PaginatedResult<SMSLogItem>>({ count: 0, results: [] });
  const [templates, setTemplates] = useState<SMSTemplateItem[]>([]);
  const [apiClients, setApiClients] = useState<SMSApiClientItem[]>([]);
  const [revealedApiKey, setRevealedApiKey] = useState<{ name: string; apiKey: string } | null>(null);
  const [savingApiKeyId, setSavingApiKeyId] = useState<string | null>(null);
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatusItem | null>(null);
  const [activeTab, setActiveTab] = useState<NotificationsTab>('LOGS');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPingingGateway, setIsPingingGateway] = useState<boolean>(false);
  const [isBroadcastOpen, setIsBroadcastOpen] = useState<boolean>(false);

  // Filter, Search & Pagination state for logs
  const [phoneFilter, setPhoneFilter] = useState<string>('');
  const [debouncedPhone, setDebouncedPhone] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceAppFilter, setSourceAppFilter] = useState<string>('ALL');
  const [page, setPage] = useState<number>(1);

  // Single SMS Form state
  const [singlePhone, setSinglePhone] = useState<string>('');
  const [singleMessage, setSingleMessage] = useState<string>('');
  const [singleType, setSingleType] = useState<string>('GENERAL');
  const [isSendingSingle, setIsSendingSingle] = useState<boolean>(false);
  const [lastSingleResult, setLastSingleResult] = useState<any | null>(null);

  // Inspection modal state
  const [inspectLog, setInspectLog] = useState<SMSLogItem | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isSeedingTemplates, setIsSeedingTemplates] = useState<boolean>(false);
  const [savingTemplateId, setSavingTemplateId] = useState<string | null>(null);

  const adminService = AdminService.getInstance();
  const { success, warning, error: toastError } = useToast();

  // Debounce phone filter so typing does not fire an API request on every keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedPhone(phoneFilter.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [phoneFilter]);

  const handleStatusFilterChange = useCallback((nextStatus: string) => {
    setStatusFilter(nextStatus);
    setPage(1);
  }, []);

  const handleSourceAppFilterChange = useCallback((nextApp: string) => {
    setSourceAppFilter(nextApp);
    setPage(1);
  }, []);

  // Load SMS logs only (never pings external SMS gateway)
  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const logsRes = await adminService.getSmsLogs({
        page,
        phone: debouncedPhone || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        source_app: sourceAppFilter !== 'ALL' ? sourceAppFilter : undefined,
      });
      setLogsData(logsRes);
    } catch (err) {
      console.error('Failed loading SMS logs:', err);
    } finally {
      setIsLoading(false);
    }
  }, [adminService, page, debouncedPhone, statusFilter, sourceAppFilter]);

  // Load templates, connected API clients & gateway diagnostics once on mount (or explicit refresh)
  const loadMeta = useCallback(async () => {
    const [templatesRes, clientsRes, gatewayRes] = await Promise.allSettled([
      adminService.getSmsTemplates(),
      adminService.getSmsApiClients(),
      adminService.getGatewayStatus(),
    ]);
    if (templatesRes.status === 'fulfilled') {
      setTemplates(templatesRes.value);
    }
    if (clientsRes.status === 'fulfilled') {
      setApiClients(clientsRes.value);
    }
    if (gatewayRes.status === 'fulfilled') {
      setGatewayStatus(gatewayRes.value);
    }
  }, [adminService]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const loadData = useCallback(async () => {
    await Promise.all([loadLogs(), loadMeta()]);
  }, [loadLogs, loadMeta]);

  const handlePingGateway = async () => {
    setIsPingingGateway(true);
    try {
      const res = await adminService.getGatewayStatus();
      setGatewayStatus(res);
      if (res.connected && res.warning) {
        warning(res.warning);
      } else if (res.connected) {
        success(`Gateway ping succeeded: ${res.message || `${res.provider} online`}`);
      } else {
        warning(`Gateway error: ${res.error || 'Connection failed'}`);
      }
    } catch (err: any) {
      toastError(err?.message || 'Could not ping gateway');
    } finally {
      setIsPingingGateway(false);
    }
  };

  const handleSendSingleSMS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singlePhone.trim() || !singleMessage.trim()) {
      warning('Recipient phone and message body are required.');
      return;
    }

    setIsSendingSingle(true);
    setLastSingleResult(null);

    try {
      const res = await adminService.sendTestSms(singlePhone.trim(), singleMessage.trim(), singleType);
      setLastSingleResult(res);
      if (res?.success) {
        const providerLabel = gatewayStatus?.provider || 'SMS Gateway';
        success(`SMS dispatched to ${singlePhone} via ${providerLabel}.`);
        setSingleMessage('');
      } else {
        toastError(res?.error_message || 'SMS gateway rejected the message.');
      }
    } catch (err: any) {
      const failureReceipt =
        err?.details && typeof err.details === 'object'
          ? err.details
          : {
              success: false,
              status: 'FAILED',
              error_message: err?.message || 'Failed to dispatch SMS.',
            };
      setLastSingleResult(failureReceipt);
      toastError(failureReceipt.error_message || err?.message || 'Failed to dispatch SMS.');
    } finally {
      setIsSendingSingle(false);
      loadLogs();
    }
  };

  const handleRetry = async (logItem: SMSLogItem) => {
    setRetryingId(logItem.id);
    try {
      const updated = await adminService.retrySms(logItem.id);
      success(`Retry dispatched for ${logItem.recipient_phone || logItem.recipient}.`);
      if (inspectLog && inspectLog.id === logItem.id) {
        setInspectLog(updated || null);
      }
    } catch (err: any) {
      toastError(err?.message || 'Failed to retry SMS transmission.');
      if (inspectLog && inspectLog.id === logItem.id && err?.details && typeof err.details === 'object') {
        setInspectLog(err.details as SMSLogItem);
      }
    } finally {
      setRetryingId(null);
      loadLogs();
    }
  };

  const handleUseTemplate = (tpl: SMSTemplateItem) => {
    const text = tpl.body_template || tpl.body || '';
    setSingleMessage(text);
    if (tpl.notification_type) {
      setSingleType(tpl.notification_type);
    }
    setActiveTab('SINGLE_SMS');
    success(`Loaded template "${tpl.name || tpl.code || tpl.template_code}" into Single SMS dispatcher.`);
  };

  const handleSeedDefaultTemplates = async () => {
    setIsSeedingTemplates(true);
    try {
      const res = await adminService.seedDefaultSmsTemplates();
      if (Array.isArray(res?.templates)) {
        setTemplates(res.templates);
      } else {
        const refreshed = await adminService.getSmsTemplates();
        setTemplates(refreshed);
      }
      const created = res?.stats?.created ?? 0;
      const total = res?.stats?.total ?? 0;
      success(
        created > 0
          ? `Added ${created} default SMS template${created === 1 ? '' : 's'} (${total} total).`
          : `All ${total} default SMS templates are already synced.`
      );
    } catch (err: any) {
      toastError(err?.message || 'Failed to sync default SMS templates.');
    } finally {
      setIsSeedingTemplates(false);
    }
  };

  const handleSaveTemplate = async (
    id: string | null,
    payload: {
      template_code: string;
      notification_type: string;
      language: string;
      title_template: string;
      body_template: string;
      description: string;
      is_active: boolean;
    }
  ): Promise<boolean> => {
    setSavingTemplateId(id || 'new');
    try {
      if (id) {
        const updated = await adminService.updateSmsTemplate(id, payload);
        setTemplates((prev) => prev.map((t) => (t.id === id ? updated : t)));
        success(`Template "${updated.template_code || payload.template_code}" updated.`);
      } else {
        const created = await adminService.createSmsTemplate(payload);
        setTemplates((prev) => [...prev, created]);
        success(`Template "${created.template_code || payload.template_code}" created.`);
      }
      return true;
    } catch (err: any) {
      toastError(err?.message || 'Failed to save SMS template.');
      return false;
    } finally {
      setSavingTemplateId(null);
    }
  };

  const handleToggleTemplateActive = async (tpl: SMSTemplateItem) => {
    setSavingTemplateId(tpl.id);
    const nextActive = tpl.is_active === false;
    try {
      const updated = await adminService.updateSmsTemplate(tpl.id, { is_active: nextActive });
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? updated : t)));
      success(
        nextActive
          ? `Enabled automated SMS for ${tpl.template_code || tpl.notification_type}.`
          : `Paused automated SMS for ${tpl.template_code || tpl.notification_type}.`
      );
    } catch (err: any) {
      toastError(err?.message || 'Failed to update template status.');
    } finally {
      setSavingTemplateId(null);
    }
  };

  const handleDeleteTemplate = async (tpl: SMSTemplateItem) => {
    if (!window.confirm(`Delete template "${tpl.template_code || tpl.code}"?`)) return;
    setSavingTemplateId(tpl.id);
    try {
      await adminService.deleteSmsTemplate(tpl.id);
      setTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
      success(`Deleted template "${tpl.template_code || tpl.code}".`);
    } catch (err: any) {
      toastError(err?.message || 'Failed to delete SMS template.');
    } finally {
      setSavingTemplateId(null);
    }
  };

  const handleCreateApiClient = async (payload: {
    name: string;
    description: string;
    sender_id_override: string;
    daily_limit: number;
    rate_limit_per_minute: number;
    allow_single_sms: boolean;
    allow_template_sms: boolean;
    allowed_ips: string;
  }): Promise<boolean> => {
    setSavingApiKeyId('new');
    try {
      const created = await adminService.createSmsApiClient(payload);
      setApiClients((prev) => [created, ...prev]);
      if (created.api_key) {
        setRevealedApiKey({ name: created.name, apiKey: created.api_key });
      }
      success(`API key created for "${created.name}".`);
      return true;
    } catch (err: any) {
      toastError(err?.message || 'Failed to create API key.');
      return false;
    } finally {
      setSavingApiKeyId(null);
    }
  };

  const handleUpdateApiClient = async (
    id: string,
    payload: {
      name: string;
      description: string;
      sender_id_override: string;
      daily_limit: number;
      rate_limit_per_minute: number;
      allow_single_sms: boolean;
      allow_template_sms: boolean;
      allowed_ips: string;
    }
  ): Promise<boolean> => {
    setSavingApiKeyId(id);
    try {
      const updated = await adminService.updateSmsApiClient(id, payload);
      setApiClients((prev) => prev.map((c) => (c.id === id ? updated : c)));
      success(`Updated "${updated.name}".`);
      return true;
    } catch (err: any) {
      toastError(err?.message || 'Failed to update API client.');
      return false;
    } finally {
      setSavingApiKeyId(null);
    }
  };

  const handleToggleApiClientActive = async (client: SMSApiClientItem) => {
    setSavingApiKeyId(client.id);
    const nextActive = !client.is_active;
    try {
      const updated = await adminService.updateSmsApiClient(client.id, { is_active: nextActive });
      setApiClients((prev) => prev.map((c) => (c.id === client.id ? updated : c)));
      success(nextActive ? `Enabled API key for "${client.name}".` : `Paused API key for "${client.name}".`);
    } catch (err: any) {
      toastError(err?.message || 'Failed to update API key status.');
    } finally {
      setSavingApiKeyId(null);
    }
  };

  const handleRotateApiClientKey = async (client: SMSApiClientItem) => {
    if (!window.confirm(`Rotate API key for "${client.name}"? The current key will stop working immediately.`)) {
      return;
    }
    setSavingApiKeyId(client.id);
    try {
      const rotated = await adminService.rotateSmsApiClientKey(client.id);
      setApiClients((prev) => prev.map((c) => (c.id === client.id ? rotated : c)));
      if (rotated.api_key) {
        setRevealedApiKey({ name: rotated.name, apiKey: rotated.api_key });
      }
      success(`Rotated API key for "${client.name}".`);
    } catch (err: any) {
      toastError(err?.message || 'Failed to rotate API key.');
    } finally {
      setSavingApiKeyId(null);
    }
  };

  const handleDeleteApiClient = async (client: SMSApiClientItem) => {
    if (!window.confirm(`Revoke and delete API key for "${client.name}"?`)) return;
    setSavingApiKeyId(client.id);
    try {
      await adminService.deleteSmsApiClient(client.id);
      setApiClients((prev) => prev.filter((c) => c.id !== client.id));
      success(`Revoked API key for "${client.name}".`);
    } catch (err: any) {
      toastError(err?.message || 'Failed to revoke API key.');
    } finally {
      setSavingApiKeyId(null);
    }
  };

  const sourceAppOptions = Array.from(
    new Set(['SifoDrive', ...apiClients.map((c) => c.name)])
  );

  const charCount = singleMessage.length;
  const segments = Math.ceil(charCount / 160) || 1;

  return {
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
    setStatusFilter: handleStatusFilterChange,
    sourceAppFilter,
    setSourceAppFilter: handleSourceAppFilterChange,
    sourceAppOptions,
    page,
    setPage,
    pageSize: PAGE_SIZE,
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
    loadLogs,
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
  };
};
