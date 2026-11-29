import {
  PaymentGatewayAppRule,
  PaymentGatewayConfig,
  PaymentGatewayId,
} from '../types';

export const DEFAULT_GATEWAY_RULE: PaymentGatewayAppRule = {
  razorpay: true,
  cashfree: true,
  google_play: true,
};

export const DEFAULT_PAYMENT_GATEWAY_CONFIG: PaymentGatewayConfig = {
  defaults: { ...DEFAULT_GATEWAY_RULE },
  appOverrides: {},
};

export function normalizePaymentGatewayConfig(
  config?: PaymentGatewayConfig | null
): PaymentGatewayConfig {
  if (!config || typeof config !== 'object') {
    return {
      defaults: { ...DEFAULT_GATEWAY_RULE },
      appOverrides: {},
    };
  }

  return {
    defaults: {
      razorpay:
        typeof config.defaults?.razorpay === 'boolean'
          ? config.defaults.razorpay
          : true,
      cashfree:
        typeof config.defaults?.cashfree === 'boolean'
          ? config.defaults.cashfree
          : true,
      google_play:
        typeof config.defaults?.google_play === 'boolean'
          ? config.defaults.google_play
          : true,
    },
    appOverrides:
      config.appOverrides && typeof config.appOverrides === 'object'
        ? { ...config.appOverrides }
        : {},
    updatedAt: config.updatedAt,
  };
}

/**
 * Resolves the effective enabled/disabled state for all 3 payment gateways
 * for a given appId (app-specific override takes precedence over global default).
 */
export function resolveAppPaymentGateways(
  config: PaymentGatewayConfig | undefined | null,
  appId?: string
): PaymentGatewayAppRule {
  const norm = normalizePaymentGatewayConfig(config);
  const override = appId ? norm.appOverrides[appId] : undefined;

  return {
    razorpay:
      typeof override?.razorpay === 'boolean'
        ? override.razorpay
        : norm.defaults.razorpay,
    cashfree:
      typeof override?.cashfree === 'boolean'
        ? override.cashfree
        : norm.defaults.cashfree,
    google_play:
      typeof override?.google_play === 'boolean'
        ? override.google_play
        : norm.defaults.google_play,
  };
}

export function getEnabledGatewaysForApp(
  config: PaymentGatewayConfig | undefined | null,
  appId?: string
): PaymentGatewayId[] {
  const rule = resolveAppPaymentGateways(config, appId);
  const list: PaymentGatewayId[] = [];
  if (rule.razorpay) list.push('razorpay');
  if (rule.cashfree) list.push('cashfree');
  if (rule.google_play) list.push('google_play');
  return list;
}

/**
 * Updates payment gateway enable/disable settings across:
 * - 'all': updates global defaults and clears conflicting per-app overrides for those keys
 * - 'selective': applies patch to the selected list of appIds
 * - 'single': applies patch to a single appId
 */
export function applyGatewayScopeUpdate(
  currentConfig: PaymentGatewayConfig | undefined | null,
  scope: 'all' | 'selective' | 'single',
  targetAppIds: string[],
  patch: Partial<PaymentGatewayAppRule>
): PaymentGatewayConfig {
  const norm = normalizePaymentGatewayConfig(currentConfig);
  const nextDefaults: PaymentGatewayAppRule = { ...norm.defaults };
  const nextOverrides: Record<string, Partial<PaymentGatewayAppRule>> = {};

  Object.entries(norm.appOverrides).forEach(([id, rule]) => {
    nextOverrides[id] = { ...rule };
  });

  if (scope === 'all') {
    if (typeof patch.razorpay === 'boolean') nextDefaults.razorpay = patch.razorpay;
    if (typeof patch.cashfree === 'boolean') nextDefaults.cashfree = patch.cashfree;
    if (typeof patch.google_play === 'boolean') nextDefaults.google_play = patch.google_play;

    // Remove overridden keys that were updated globally so ALL apps reflect the global change immediately
    Object.keys(nextOverrides).forEach((appId) => {
      const ov = { ...nextOverrides[appId] };
      if (typeof patch.razorpay === 'boolean') delete ov.razorpay;
      if (typeof patch.cashfree === 'boolean') delete ov.cashfree;
      if (typeof patch.google_play === 'boolean') delete ov.google_play;
      if (Object.keys(ov).length === 0) {
        delete nextOverrides[appId];
      } else {
        nextOverrides[appId] = ov;
      }
    });
  } else {
    targetAppIds.forEach((appId) => {
      if (!appId) return;
      const existing = nextOverrides[appId] || {};
      const merged: Partial<PaymentGatewayAppRule> = { ...existing, ...patch };

      // Clean up keys that match global defaults to keep state tidy
      if (merged.razorpay === nextDefaults.razorpay) delete merged.razorpay;
      if (merged.cashfree === nextDefaults.cashfree) delete merged.cashfree;
      if (merged.google_play === nextDefaults.google_play) delete merged.google_play;

      if (Object.keys(merged).length === 0) {
        delete nextOverrides[appId];
      } else {
        nextOverrides[appId] = merged;
      }
    });
  }

  return {
    defaults: nextDefaults,
    appOverrides: nextOverrides,
    updatedAt: new Date().toISOString(),
  };
}
