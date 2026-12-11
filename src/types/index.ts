/**
 * ARS Computer Repair Service — Type Definitions
 * Centralized contract for the entire application data model.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Repair domain
// ─────────────────────────────────────────────────────────────────────────────

export type DeviceType = 'Laptop' | 'Desktop' | string;

export type RepairStatus = 'Pending' | 'Repaired' | 'Return';

export type PaymentStatus = 'Paid' | 'Unpaid';

/** A part/product attached to a repair job (denormalized snapshot). */
export interface JobProduct {
  /** Unique id for this assignment. */
  id: string;
  /** Associated repair job id (internal). */
  job_id: string;
  /** Reference to product in inventory (null for custom one-off parts). */
  product_id: string | null;
  /** Product name (denormalized snapshot at assignment time). */
  name: string;
  /** Price (₹) at time of assignment. */
  price: number;
  /** Quantity used. */
  quantity: number;
}

/** A repair job — the core entity of the system. */
export interface RepairJob {
  /** Internal unique id: `{timestamp}-{random7}`. */
  id: string;
  /** Display job id: `ARS-{YYYY}-{NNNN}`. */
  job_id: string;
  client_name: string;
  mobile_number: string;
  address?: string;
  device_type: DeviceType;
  device_brand: string;
  device_model: string;
  serial_number?: string;
  repair_issue: string;
  repair_notes?: string;
  status: RepairStatus;
  /** Labor charge in ₹. */
  repair_charge: number;
  payment_status: PaymentStatus;
  /** Advance payment received in ₹. */
  advance_paid: number;
  /** Job creation/intake timestamp (ISO). */
  created_at: string;
  /** Last update timestamp (ISO). */
  updated_at: string;
  /** Parts/products attached to job. */
  job_products: JobProduct[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Inventory
// ─────────────────────────────────────────────────────────────────────────────

/** An inventory product / part. */
export interface Product {
  /** `prod-{timestamp}-{random7}`. */
  id: string;
  name: string;
  /** Default selling price in ₹. */
  standard_price: number;
  /** Current quantity in stock. */
  stock_level: number;
  /** Alert threshold. */
  min_stock_alert: number;
  /** Product creation timestamp (ISO). */
  created_at: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Licensing
// ─────────────────────────────────────────────────────────────────────────────

export type LicenseStatus = 'licensed' | 'trial' | 'expired' | 'revoked';

/** A signed license payload (signed by the issuer console). */
export interface LicensePayload {
  installationId: string;
  /** Unix timestamp (ms) of expiration. */
  expiry: number;
  plan: string;
  /** Base64 ECDSA signature over `{installationId}|{expiry}|{plan}`. */
  signature: string;
  /** Optional client metadata. */
  clientDetails?: string;
}

/** Deactivation payload carried inside an `ARS-DEACT-...` code. */
export interface DeactivationPayload {
  type: 'deactivation';
  oldInstallationId: string;
  oldLicenseKey: string;
  deactivatedAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Aggregates & helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Computed client aggregate (not stored). */
export interface ClientAggregate {
  name: string;
  mobile: string;
  address?: string;
  totalJobs: number;
  totalRevenue: number;
  jobs: RepairJob[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Settings & theming
// ─────────────────────────────────────────────────────────────────────────────

export interface LocalAccount {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
}

export interface ShopSettings {
  owner_name: string;
  shop_name: string;
  shop_contact: string;
  shop_email: string;
  shop_address: string;
  demo_password: string;
}

export type ThemeName =
  | 'elite-light'
  | 'premium-dark'
  | 'deep-amoled'
  | 'cyber-neon'
  | 'soft-pastel'
  | 'auto-system';

export interface ThemeOption {
  key: ThemeName;
  label: string;
  description: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Backup
// ─────────────────────────────────────────────────────────────────────────────

export interface BackupData {
  version: string;
  timestamp: string;
  appName: string;
  data: {
    repair_jobs: RepairJob[];
    products: Product[];
    settings: ShopSettings;
    license: {
      installation_id: string;
      license_key: string | null;
      printed_invoices: string[];
    };
    accounts?: LocalAccount[];
  };
}

/** Result of validating an imported backup file. */
export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  data?: BackupData;
}
