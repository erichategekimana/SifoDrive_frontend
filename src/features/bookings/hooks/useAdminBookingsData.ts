import { useState, useEffect, useCallback } from 'react';
import {
  AdminService,
  type AdminUserItem,
  type BookingOrderItem,
  type BookingOrderDetailItem,
  type BookingStateValue,
  type CategoryPricingItem,
  type PaginatedResult,
} from '../../../core/services/AdminService';
import { useToast } from '../../../context/ToastContext';
import type { BookingsTab, BookingActionType } from '../types';

export const useAdminBookingsData = () => {
  const [ordersData, setOrdersData] = useState<PaginatedResult<BookingOrderItem>>({ count: 0, results: [] });
  const [pricing, setPricing] = useState<CategoryPricingItem[]>([]);
  const [assignableAgents, setAssignableAgents] = useState<AdminUserItem[]>([]);
  const [activeTab, setActiveTab] = useState<BookingsTab>('ORDERS');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Selected Order for Detail Modal
  const [detailOrder, setDetailOrder] = useState<BookingOrderDetailItem | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);

  // Selected Order for Action Dialog
  const [actionOrder, setActionOrder] = useState<BookingOrderItem | null>(null);
  const [actionType, setActionType] = useState<BookingActionType | null>(null);
  const [agentId, setAgentId] = useState<string>('');
  const [nextStatus, setNextStatus] = useState<BookingStateValue>('PROCESSING');
  const [agentNotes, setAgentNotes] = useState<string>('');
  const [billingNumber, setBillingNumber] = useState<string>('');
  const [applicationNumber, setApplicationNumber] = useState<string>('');
  const [confirmedTestDate, setConfirmedTestDate] = useState<string>('');
  const [confirmedTestTime, setConfirmedTestTime] = useState<string>('');
  const [confirmedVenue, setConfirmedVenue] = useState<string>('');
  const [confirmationPdf, setConfirmationPdf] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const adminService = AdminService.getInstance();
  const { success, error: toastError } = useToast();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [ordersRes, pricingRes] = await Promise.allSettled([
        adminService.getBookingOrders({
          state: statusFilter,
          search: searchTerm.trim() || undefined,
        }),
        adminService.getCategoryPricing(),
      ]);

      if (ordersRes.status === 'fulfilled') setOrdersData(ordersRes.value);
      if (pricingRes.status === 'fulfilled') setPricing(pricingRes.value);
    } catch (err) {
      console.error('Failed to load booking orders:', err);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    Promise.allSettled([
      adminService.getUsers({ role: 'AGENT', status: 'ACTIVE' }),
      adminService.getUsers({ role: 'TRAINING_ADMIN', status: 'ACTIVE' }),
      adminService.getUsers({ role: 'SYSTEM_ADMIN', status: 'ACTIVE' }),
    ]).then((results) => {
      const seen = new Set<string>();
      const list: AdminUserItem[] = [];
      for (const r of results) {
        if (r.status === 'fulfilled') {
          for (const u of r.value.results || []) {
            if (!seen.has(u.id)) {
              seen.add(u.id);
              list.push(u);
            }
          }
        }
      }
      setAssignableAgents(list);
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const resetActionFields = (order?: BookingOrderItem | null) => {
    setAgentId(order?.assigned_agent || '');
    setNextStatus(
      order && order.state !== 'COMPLETED' && order.state !== 'CANCELLED'
        ? order.state
        : 'PROCESSING'
    );
    setAgentNotes('');
    setBillingNumber(order?.irembo_billing_number || '');
    setApplicationNumber(order?.irembo_application_number || '');
    setConfirmedTestDate(order?.confirmed_test_date || '');
    setConfirmedTestTime(order?.confirmed_test_time ? order.confirmed_test_time.slice(0, 5) : '');
    setConfirmedVenue(order?.confirmed_venue || order?.testing_center || order?.working_site || '');
    setConfirmationPdf(null);
  };

  const openDetail = async (order: BookingOrderItem) => {
    setDetailOrder(order as BookingOrderDetailItem);
    setIsDetailLoading(true);
    try {
      const fresh = await adminService.getBookingOrderDetail(order.id);
      setDetailOrder(fresh);
    } catch (err: any) {
      toastError(err?.message || 'Failed to load full booking details.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setDetailOrder(null);
  };

  const openAction = (order: BookingOrderItem, type: BookingActionType) => {
    resetActionFields(order);
    setActionOrder(order);
    setActionType(type);
  };

  const closeAction = () => {
    setActionOrder(null);
    setActionType(null);
    resetActionFields(null);
  };

  const handleExecuteAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionOrder || !actionType) return;

    setIsSubmitting(true);
    try {
      let updated: BookingOrderDetailItem | null = null;
      if (actionType === 'ASSIGN') {
        if (!agentId.trim()) throw new Error('Please select an agent.');
        updated = await adminService.assignBookingAgent(actionOrder.id, agentId.trim());
        success('Assigned agent to booking.');
      } else if (actionType === 'STATUS') {
        updated = await adminService.updateBookingStatus(actionOrder.id, {
          state: nextStatus,
          agent_notes: agentNotes.trim() || undefined,
        });
        success(`Booking status updated to ${nextStatus.replace(/_/g, ' ')}.`);
      } else if (actionType === 'COMPLETE') {
        if (!billingNumber.trim()) throw new Error('Irembo Billing Number is required.');
        updated = await adminService.completeBookingOrder(actionOrder.id, {
          irembo_billing_number: billingNumber.trim(),
          irembo_application_number: applicationNumber.trim() || undefined,
          confirmed_test_date: confirmedTestDate || undefined,
          confirmed_test_time: confirmedTestTime || undefined,
          confirmed_venue: confirmedVenue.trim() || undefined,
          confirmation_pdf: confirmationPdf,
          agent_notes: agentNotes.trim() || undefined,
        });
        success('Booking completed and applicant notified.');
      }

      if (updated && detailOrder?.id === actionOrder.id) {
        setDetailOrder(updated);
      }
      closeAction();
      loadData();
    } catch (err: any) {
      toastError(err?.message || 'Operation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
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
  };
};
