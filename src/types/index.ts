export type StorageMode = 'local' | 'fallback';
export type AccountType = 'personal' | 'company';
export type OrganizationMemberRole = 'owner' | 'admin' | 'operator';

export interface PlanFeatures {
  invitations: boolean;
  checkin: boolean;
  whatsappDispatch: boolean;
  djPlaylist: boolean;
  messageWall: boolean;
  staffLinks: boolean;
  reports: boolean;
  satisfactionSurvey: boolean;
  aiModeration: boolean;
  manualPhotoReview: boolean;
  hideAds: boolean;
}

export interface PlanDefinition {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  segment: AccountType;
  priceCents: number;
  billingInterval: string;
  storageLimitBytes: number;
  aiCreditsMonthly: number;
  maxActiveEvents: number | null;
  maxMembers: number | null;
  retentionDays: number | null;
  features: PlanFeatures;
}

export interface AccountOrganization {
  id: number;
  name: string;
  slug: string;
  type: AccountType;
  memberRole: OrganizationMemberRole;
}

export interface AccountUsage {
  storageBytesUsed: number;
  storageLimitBytes: number;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  aiPeriodStart: string;
  activeEventsCount: number;
  maxActiveEvents: number | null;
}

export interface AccountSubscription {
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  /** Plan subscribed to: differs from the plan in use once the trial or the paid term is over. */
  planSlug: string;
  planName: string;
  /** Asked for by the customer; the plan stays until currentPeriodEnd. */
  canceledAt?: string | null;
  /** The next term may be paid for: the current one is ending or over. */
  renewable: boolean;
  extraStorageBytes: number;
  extraAiCredits: number;
}

export interface OrganizationMemberItem {
  id: number;
  userId: number;
  name: string;
  email: string;
  role: OrganizationMemberRole;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
  accountType?: AccountType;
  avatar_url?: string;
  created_at?: string;
  organization?: AccountOrganization;
  plan?: Omit<PlanDefinition, 'description' | 'storageLimitBytes' | 'aiCreditsMonthly'>;
  subscription?: AccountSubscription;
  usage?: AccountUsage;
  /**
   * Set when this session was opened by a DJ/reader exclusive link: it may only use that console
   * (the dashboard and the rest of the app are off-limits).
   */
  scope?: { kind: 'dj' | 'reader'; eventId: number; eventUuid: string };
  /** Super admin without two-step verification: the API refuses everything else until it is on. */
  twoFactorSetupRequired?: boolean;
}

export interface Event {
  id: string;
  uuid: string;
  user_id?: string;
  owner_name?: string;
  owner_email?: string;
  title: string;
  description?: string;
  category?: string;
  start_at?: string;
  end_at?: string;
  location?: string;
  location_maps_url?: string;
  capacity?: number;
  cover_image?: string;
  background_image?: string;
  /** Ready-made invitation design id (see utils/invitationTemplates). */
  invitation_template?: string;
  status?: string;
  max_entries_per_invitation?: number;
  event_date?: string;
  start_date?: string;
  end_date?: string;
  storage_mode: StorageMode;
  is_active: boolean;
  enable_dj_playlist: boolean;
  require_photo_approval: boolean;
  /** Guests can leave messages on the wall (shown on the Telão). */
  enable_message_wall?: boolean;
  qr_code_url?: string;
  photo_count?: number;
  storage_bytes_used?: number;
  hide_ads?: boolean;
  satisfaction_enabled?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Photo {
  id: string;
  event_id: string;
  filename: string;
  original_name?: string;
  url: string;
  thumbnail_url?: string;
  size: number;
  mime_type?: string;
  storage_provider?: string;
  uploaded_at: string;
  review_status?: 'approved' | 'pending';
  /** Reason the photo is awaiting manual review (owner's pending list only) */
  review_reason?: string | null;
}

export interface EventStats {
  total_photos: number;
  pending_photos?: number;
  total_size_bytes?: number;
  last_upload_at?: string | null;
  active_events_count?: number;
  ai_analyses_count?: number;
  storage_limit_bytes?: number;
  org_storage_used_bytes?: number;
  ai_credits_used?: number;
  ai_credits_limit?: number;
  hide_ads?: boolean;
}

export interface CreateEventData {
  title: string;
  description?: string;
  category?: string;
  start_at?: string;
  end_at?: string;
  location?: string;
  location_maps_url?: string;
  capacity?: number;
  max_entries_per_invitation?: number;
  event_date?: string;
  start_date?: string;
  end_date?: string;
  storage_mode?: StorageMode;
  enable_dj_playlist?: boolean;
  require_photo_approval?: boolean;
}

export interface UploadResult {
  success: boolean;
  message?: string;
  photos?: Photo[];
  uploaded_count?: number;
  failed_count?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
  details?: unknown;
}

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadProgressItem {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: UploadStatus;
  error?: string;
}

// ── DJ Music Request ───────────────────────────────────────────────────────

export type MusicRequestStatus = 'pending' | 'approved' | 'rejected' | 'played';

export interface MusicRequest {
  id: string;
  eventId: string;
  spotifyTrackId: string | null;
  title: string;
  artist: string;
  albumName: string | null;
  albumArtUrl: string | null;
  spotifyPreviewUrl: string | null;
  guestName: string | null;
  status: MusicRequestStatus;
  position: number;
  requestedAt: string;
}

export interface SpotifyTrack {
  id: string;
  source?: 'spotify' | 'deezer';
  title: string;
  artist: string;
  albumName: string;
  albumArtUrl: string | null;
  previewUrl: string | null;
  durationMs: number;
  spotifyUrl: string;
  deezerUrl?: string;
}

export interface MusicListResponse {
  data: MusicRequest[];
  total: number;
  max: number;
  enabled: boolean;
  spotifyEnabled: boolean;
  providers?: { spotify: boolean; deezer: boolean };
}

// ── Guests & Invitations Module ──────────────────────────────────────────

export type GuestCategory = 'VIP' | 'Convidado' | 'Equipe' | 'Imprensa' | 'Organizador' | 'Personalizado';

export interface Guest {
  id: number;
  eventId: number;
  name: string;
  email: string | null;
  phone: string | null;
  category: GuestCategory | string;
  notes: string | null;
  externalId: string | null;
  hasInvitation?: boolean;
  invitationId?: number | null;
  invitationStatus?: 'pending' | 'sent' | 'used' | 'expired' | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGuestPayload {
  name: string;
  email?: string;
  phone?: string;
  category?: string;
  notes?: string;
  externalId?: string;
}

export interface ImportResult {
  total: number;
  imported: number;
  duplicates: number;
  errors: Array<{ row: number; reason: string }>;
}

export interface Invitation {
  id: number;
  eventId: number;
  guestId: number;
  guestName: string;
  guestEmail: string | null;
  guestPhone: string | null;
  guestCategory: string;
  tokenHash: string;
  entryCode: string;
  status: 'pending' | 'sent' | 'used' | 'cancelled' | 'expired';
  maxEntries: number;
  usedEntries: number;
  validFrom: string | null;
  validUntil: string | null;
  issuedAt: string | null;
  revokedAt: string | null;
}

export interface PublicInvitation {
  marketingConsent: boolean;
  canOptIntoMarketing: boolean;
  invitation: {
    id: number;
    status: string;
    entryCode: string;
    maxEntries: number;
    usedEntries: number;
    validFrom: string | null;
    validUntil: string | null;
    issuedAt: string | null;
    qrCodeUrl: string;
  };
  guest: {
    id: number;
    name: string;
    category: string;
  };
  event: {
    id: number;
    uuid: string;
    title: string;
    description: string | null;
    category: string | null;
    startAt: string | null;
    endAt: string | null;
    location: string | null;
    locationMapsUrl?: string | null;
    coverImage: string | null;
    backgroundImage: string | null;
    invitationTemplate?: string | null;
  };
}

export interface ReaderUser {
  id: number;
  userId: number;
  name: string;
  email: string;
  active: boolean;
  createdAt: string;
  /** Exclusive link that opens only the portaria QR reader */
  accessLink?: string;
}

export interface CheckinValidationResult {
  status: 'VALIDO' | 'JA_UTILIZADO' | 'CANCELADO' | 'EXPIRADO' | 'INVALIDO' | 'EVENTO_INCORRETO';
  allowed: boolean;
  color: 'verde' | 'vermelho' | 'laranja';
  message: string;
  guest?: {
    id: number;
    name: string;
    category: string;
  };
  event?: {
    id: number;
    title: string;
  };
  checkin?: {
    id: number;
    checkedInAt: string;
    deviceIdentifier?: string | null;
  };
  entriesCount?: {
    used: number;
    max: number;
  };
}

export interface DashboardMetrics {
  totalGuests: number;
  totalInvitations: number;
  sentEmail: number;
  sentWhatsApp: number;
  pendingDeliveries: number;
  failedDeliveries: number;
  totalCheckins: number;
  absentGuests: number;
  attendanceRate: number;
  recentCheckins: Array<{
    id: number;
    guestName: string;
    category: string;
    checkedInAt: string;
    readerName: string | null;
    result: string;
  }>;
  categoryBreakdown: Array<{ category: string; total: number; present: number }>;
}

/** One entry of the platform audit trail (super admin screen). */
export interface AuditLogEntry {
  id: number;
  action: string;
  entityType: string;
  entityId: number | null;
  eventId: number | null;
  eventTitle: string | null;
  description: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { id: number | null; name: string | null; email: string | null } | null;
}

export interface AuditLogPage {
  items: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** Every action present in the trail, for the filter */
  actions: string[];
}

/** Totals of the last 24 hours. */
export interface AccessSummary {
  logins: number;
  refused: number;
  alerts: number;
}

export type ManagedUserRole = 'user' | 'dj' | 'reader' | 'super_admin';

/** A platform account as listed in the super admin user management screen. */
export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: string;
  accountType?: AccountType;
  organizationId?: number | null;
  planSlug?: string | null;
  planName?: string | null;
  subscriptionStatus?: string | null;
  storageBytesUsed?: number;
  storageLimitBytes?: number;
  aiCreditsUsed?: number;
  aiCreditsLimit?: number;
  isActive: boolean;
  createdAt: string;
  eventCount: number;
  photoCount: number;
  hasPassword: boolean;
  /** Without a password nor Google: a DJ/reader account that only enters through an exclusive link */
  hasGoogle: boolean;
  /** Super admin defined in the server configuration: cannot be changed from the screen */
  isProtected: boolean;
}

export interface ManagedUserPage {
  items: ManagedUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
