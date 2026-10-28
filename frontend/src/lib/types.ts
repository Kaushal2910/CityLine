export type Role = 'PASSENGER' | 'CLERK' | 'ADMIN';

export type PassStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED';

export type RenewalStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED';

export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  phone: string | null;
  dateOfBirth: string | null;
  address: string | null;
  initials: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresIn: number;
  user: User;
}

export interface RouteInfo {
  id: number;
  code: string;
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
  zone: number;
  active: boolean;
  accent: string;
}

export interface PassType {
  id: number;
  code: string;
  name: string;
  description: string | null;
  concessionPercent: number;
  requiresVerification: boolean;
  active: boolean;
  displayOrder: number;
}

export interface FareQuote {
  passTypeId: number;
  passTypeName: string;
  routeId: number;
  routeCode: string;
  routeName: string;
  durationMonths: number;
  durationLabel: string;
  monthlyBase: number;
  baseFare: number;
  concessionPercent: number;
  concessionAmount: number;
  processingFee: number;
  taxAmount: number;
  totalAmount: number;
  effectiveMonthly: number;
  currency: string;
}

export interface FareConfig {
  ratePerKm: number;
  minimumMonthlyFare: number;
  processingFee: number;
  taxPercent: number;
  allowedDurations: number[];
}

export interface BusPass {
  id: number;
  passNumber: string;
  holderName: string;
  holderInitials: string;
  passType: PassType;
  route: RouteInfo;
  validFrom: string;
  validTo: string;
  status: PassStatus;
  daysRemaining: number;
  progressPercent: number;
  qrToken: string;
  issuedAt: string;
}

export interface Payment {
  id: number;
  reference: string;
  amount: number;
  method: PaymentMethod;
  status: 'SUCCESS' | 'REFUNDED' | 'FAILED';
  gatewayReference: string | null;
  paidAt: string;
  renewalReference: string;
}

export interface Renewal {
  id: number;
  reference: string;
  status: RenewalStatus;
  statusLabel: string;
  applicant: User;
  passNumber: string | null;
  passType: PassType;
  route: RouteInfo;
  durationMonths: number;
  durationLabel: string;
  baseFare: number;
  concessionAmount: number;
  processingFee: number;
  taxAmount: number;
  totalAmount: number;
  documentName: string | null;
  contactPhone: string | null;
  passengerNote: string | null;
  decisionRemark: string | null;
  decidedBy: string | null;
  createdAt: string;
  decidedAt: string | null;
  paidAt: string | null;
  canPay: boolean;
  canCancel: boolean;
  payment: Payment | null;
}

export interface Receipt {
  payment: Payment;
  passNumber: string;
  issuedAt: string;
}

export interface PassSummary {
  activePasses: number;
  expiringSoon: number;
  pendingApplications: number;
  completedRenewals: number;
  spentThisYear: number;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING';
  read: boolean;
  link: string | null;
  createdAt: string;
}

export interface NotificationFeed {
  items: NotificationItem[];
  unread: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface ClerkStats {
  pendingReview: number;
  approvedToday: number;
  declinedToday: number;
  completedToday: number;
  averageDecisionHours: number;
}

export interface TrendPoint {
  label: string;
  month: string;
  renewals: number;
  revenue: number;
}

export interface MixSlice {
  name: string;
  count: number;
  amount: number;
}

export interface RouteLoad {
  code: string;
  name: string;
  accent: string;
  passes: number;
}

export interface AdminOverview {
  activePasses: number;
  totalPassengers: number;
  pendingReview: number;
  expiringSoon: number;
  revenueThisMonth: number;
  revenueLifetime: number;
  approvalRate: number;
  trend: TrendPoint[];
  passTypeMix: MixSlice[];
  routeLoad: RouteLoad[];
}

export interface ActivityItem {
  reference: string;
  holder: string;
  passType: string;
  status: RenewalStatus;
  amount: number;
  at: string;
}
