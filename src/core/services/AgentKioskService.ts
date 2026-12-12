import { ApiEndpoints } from '../api/ApiEndpoints';
import { HttpClient } from '../api/HttpClient';

export interface AgentServiceConfigDTO {
  id: string;
  service_type: string;
  service_name: string;
  default_client_price_rwf: number;
  commission_fee_rwf: number;
  is_active: boolean;
  permitted_for_agent: boolean;
}

export interface AgentCommissionDTO {
  id: string;
  service_type: string;
  service_reference?: string;
  amount_paid_by_client_rwf?: number;
  commission_amount_rwf: number;
  status: 'ACCRUED' | 'PAID_OUT' | 'CANCELLED';
  client_phone?: string;
  client_name?: string;
  payout_batch_id?: string;
  notes?: string;
  created_at: string;
}

export interface AgentDashboardDTO {
  agent_code: string;
  business_name: string;
  district: string;
  sector?: string;
  is_approved: boolean;
  allowed_services: string[];
  total_accrued_rwf: number;
  total_paid_out_rwf: number;
  pending_balance_rwf: number;
  last_payout_date: string | null;
  next_payout_due_date: string | null;
  days_until_payout: number;
  total_clients_onboarded: number;
  total_services_facilitated: number;
  services: AgentServiceConfigDTO[];
}

export interface AgentClientDTO {
  id: string;
  full_name: string;
  phone_number: string;
  email: string;
  role: string;
  status: string;
  created_at: string | null;
}

export interface AgentBookingOrderDTO {
  id: string;
  ticket_number: string;
  applicant_name?: string;
  applicant_phone?: string;
  category?: string;
  district?: string;
  state: string;
  preferred_date?: string;
  irembo_billing_number?: string;
  agent_notes?: string;
  created_at: string;
}

export class AgentKioskService {
  private static instance: AgentKioskService;
  private readonly http: HttpClient;

  private constructor() {
    this.http = HttpClient.getInstance();
  }

  public static getInstance(): AgentKioskService {
    if (!AgentKioskService.instance) {
      AgentKioskService.instance = new AgentKioskService();
    }
    return AgentKioskService.instance;
  }

  public async getDashboard(): Promise<AgentDashboardDTO> {
    const res = await this.http.get<any>(ApiEndpoints.AGENT.DASHBOARD);
    return res?.data || res;
  }

  public async getClients(): Promise<AgentClientDTO[]> {
    const res = await this.http.get<any>(ApiEndpoints.AGENT.CLIENTS);
    const data = res?.data || res;
    return Array.isArray(data) ? data : data?.results || [];
  }

  public async getCommissions(): Promise<AgentCommissionDTO[]> {
    const res = await this.http.get<any>(ApiEndpoints.AGENT.COMMISSIONS);
    const data = res?.data || res;
    return Array.isArray(data) ? data : data?.results || [];
  }

  public async getAssignedBookings(): Promise<AgentBookingOrderDTO[]> {
    const res = await this.http.get<any>(ApiEndpoints.AGENT.BOOKING_ORDERS);
    const data = res?.data || res;
    return Array.isArray(data) ? data : data?.results || [];
  }

  public async completeAssignedBooking(
    bookingId: string,
    payload: {
      irembo_billing_number: string;
      confirmed_test_date?: string;
      confirmed_test_time?: string;
      confirmed_venue?: string;
      agent_notes?: string;
    }
  ): Promise<any> {
    const res = await this.http.post<any>(ApiEndpoints.AGENT.BOOKING_COMPLETE(bookingId), payload);
    return res?.data || res;
  }

  public async requestPayout(notes?: string): Promise<any> {
    const res = await this.http.post<any>(ApiEndpoints.AGENT.PAYOUT_REQUEST, { notes: notes || '' });
    return res?.data || res;
  }

  public async onboardClient(data: {
    phone_number: string;
    first_name: string;
    last_name: string;
    email?: string;
    role?: 'GUEST' | 'STUDENT';
  }): Promise<any> {
    const res = await this.http.post<any>(ApiEndpoints.AGENT.ONBOARD, data);
    return res?.data || res;
  }

  public async facilitateService(data: {
    client_phone: string;
    service_type: string;
    service_reference?: string;
    notes?: string;
  }): Promise<any> {
    const res = await this.http.post<any>(ApiEndpoints.AGENT.FACILITATE, data);
    return res?.data || res;
  }
}
