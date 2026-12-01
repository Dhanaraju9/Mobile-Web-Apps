import React, { useState, useMemo } from 'react';
import {
  AppState,
  PaymentGatewayAppRule,
  PaymentGatewayId,
} from '../types';
import {
  applyGatewayScopeUpdate,
  normalizePaymentGatewayConfig,
  resolveAppPaymentGateways,
} from '../lib/paymentGateways';
import {
  Check,
  CheckCircle2,
  Globe,
  Layers,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface AdminPaymentGatewaysPanelProps {
  state: AppState;
  onSaveState: (newState: AppState) => Promise<void>;
}

type ScopeMode = 'all' | 'selective' | 'single';

const GATEWAYS: Array<{
  id: PaymentGatewayId;
  name: string;
  description: string;
  accent: string;
  badgeColor: string;
}> = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    description: 'UPI, Debit/Credit Cards, NetBanking & Wallets',
    accent: 'bg-[#0C2E6B]',
    badgeColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    description: 'Instant UPI, Cards, EMI & NetBanking PG',
    accent: 'bg-[#5D2EE8]',
    badgeColor: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'google_play',
    name: 'Google Play Billing',
    description: 'Android Play Store In-App Billing & Play Balance',
    accent: 'bg-[#0F766E]',
    badgeColor: 'text-emerald-600 dark:text-emerald-400',
  },
];

function GatewayBrandBadge({ id }: { id: PaymentGatewayId }) {
  if (id === 'razorpay') {
    return (
      <svg className="h-9 w-9 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#072654" />
        <path d="M19.8 6.5L13.2 25.5H9.6L14.2 12.6L11.6 13.8L12.7 10.6L19.8 6.5Z" fill="#3395FF" />
        <path d="M22.4 10.2L17.1 25.5H13.5L18.8 10.2H22.4Z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id === 'cashfree') {
    return (
      <svg className="h-9 w-9 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#5D2EE8" />
        <path
          d="M21.8 11.4C20.5 9.8 18.6 9 16.4 9C12.3 9 9.2 12 9.2 16C9.2 20 12.3 23 16.4 23C18.7 23 20.7 22.1 22 20.4"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M15.5 16H22.5" stroke="#00D09C" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="h-9 w-9 shrink-0 border border-slate-200 rounded-lg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#F8FAFC" />
      <path d="M9.5 7.4C9.2 7.8 9 8.4 9 9.1V22.9C9 23.6 9.2 24.2 9.5 24.6L17.6 16L9.5 7.4Z" fill="#2196F3" />
      <path d="M20.6 19.1L17.6 16L20.6 12.9L23.9 14.8C24.8 15.3 24.8 16.7 23.9 17.2L20.6 19.1Z" fill="#FFC107" />
      <path d="M20.6 19.1L17.6 16L9.5 24.6C10 25.1 10.8 25.2 11.7 24.7L20.6 19.1Z" fill="#4CAF50" />
      <path d="M20.6 12.9L11.7 7.3C10.8 6.8 10 6.9 9.5 7.4L17.6 16L20.6 12.9Z" fill="#F44336" />
    </svg>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
        checked ? 'bg-emerald-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function AdminPaymentGatewaysPanel({
  state,
  onSaveState,
}: AdminPaymentGatewaysPanelProps) {
  const apps = state.apps || [];
  const config = useMemo(
    () => normalizePaymentGatewayConfig(state.paymentGatewayConfig),
    [state.paymentGatewayConfig]
  );

  const [scopeMode, setScopeMode] = useState<ScopeMode>('all');
  const [singleAppId, setSingleAppId] = useState<string>(apps[0]?.id || '');
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>(
    apps.slice(0, 2).map((a) => a.id)
  );
  const [appSearch, setAppSearch] = useState('');
  const [matrixSearch, setMatrixSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Draft values for Selective Apps bulk mode
  const [selectiveDraft, setSelectiveDraft] = useState<PaymentGatewayAppRule>({
    razorpay: config.defaults.razorpay,
    cashfree: config.defaults.cashfree,
    google_play: config.defaults.google_play,
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3200);
  };

  const persistConfig = async (nextConfig: typeof config, message: string) => {
    setIsSaving(true);
    try {
      await onSaveState({
        ...state,
        paymentGatewayConfig: nextConfig,
      });
      showToast(message);
    } finally {
      setIsSaving(false);
    }
  };

  const activeSingleRule = useMemo(
    () => resolveAppPaymentGateways(config, singleAppId),
    [config, singleAppId]
  );

  const hasSingleOverride = Boolean(singleAppId && config.appOverrides[singleAppId]);

  const filteredAppsForPicker = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        (a.stateName || '').toLowerCase().includes(q)
    );
  }, [apps, appSearch]);

  const filteredMatrixApps = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        (a.stateName || '').toLowerCase().includes(q)
    );
  }, [apps, matrixSearch]);

  const handleToggleInCurrentScope = async (gwId: PaymentGatewayId, nextVal: boolean) => {
    const gwName = GATEWAYS.find((g) => g.id === gwId)?.name || gwId;

    if (scopeMode === 'all') {
      const nextCfg = applyGatewayScopeUpdate(config, 'all', [], { [gwId]: nextVal });
      await persistConfig(
        nextCfg,
        `${gwName} ${nextVal ? 'enabled' : 'disabled'} for all ${apps.length} apps.`
      );
      return;
    }

    if (scopeMode === 'single') {
      if (!singleAppId) return;
      const appName = apps.find((a) => a.id === singleAppId)?.name || singleAppId;
      const nextCfg = applyGatewayScopeUpdate(config, 'single', [singleAppId], {
        [gwId]: nextVal,
      });
      await persistConfig(
        nextCfg,
        `${gwName} ${nextVal ? 'enabled' : 'disabled'} for ${appName}.`
      );
      return;
    }

    // Selective mode updates draft immediately; Admin clicks "Apply to Selected Apps" (or toggles inline)
    setSelectiveDraft((prev) => ({ ...prev, [gwId]: nextVal }));
  };

  const handleApplySelective = async () => {
    if (selectedAppIds.length === 0) return;
    const nextCfg = applyGatewayScopeUpdate(
      config,
      'selective',
      selectedAppIds,
      selectiveDraft
    );
    await persistConfig(
      nextCfg,
      `Updated payment options for ${selectedAppIds.length} selected ${
        selectedAppIds.length === 1 ? 'app' : 'apps'
      }.`
    );
  };

  const handleResetSingleApp = async () => {
    if (!singleAppId || !config.appOverrides[singleAppId]) return;
    const nextOverrides = { ...config.appOverrides };
    delete nextOverrides[singleAppId];
    await persistConfig(
      {
        ...config,
        appOverrides: nextOverrides,
        updatedAt: new Date().toISOString(),
      },
      'App reset to global payment gateway defaults.'
    );
  };

  const handleMatrixToggle = async (
    appId: string,
    gwId: PaymentGatewayId,
    nextVal: boolean
  ) => {
    const appName = apps.find((a) => a.id === appId)?.name || appId;
    const gwName = GATEWAYS.find((g) => g.id === gwId)?.name || gwId;
    const nextCfg = applyGatewayScopeUpdate(config, 'single', [appId], {
      [gwId]: nextVal,
    });
    await persistConfig(
      nextCfg,
      `${gwName} ${nextVal ? 'enabled' : 'disabled'} for ${appName}.`
    );
  };

  const currentRuleForCards: PaymentGatewayAppRule =
    scopeMode === 'all'
      ? config.defaults
      : scopeMode === 'single'
      ? activeSingleRule
      : selectiveDraft;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* MAIN CONTROL CARD */}
      <div className="bg-gradient-to-br from-[#F4F6FF] via-[#F7F2FF] to-[#FFF6EA] text-indigo-950 rounded-2xl sm:rounded-3xl border border-amber-200/85 shadow-sm p-4 sm:p-6 space-y-5">
        {/* Header + Scope Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-200/75">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-indigo-950 leading-tight">
                Payment Options Control
              </h3>
              <p className="text-xs text-indigo-900/80 mt-0.5">
                Enable or disable Razorpay, Cashfree Payments, and Google Play Billing anytime.
              </p>
            </div>
          </div>

          {/* 3-Mode Scope Selector */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#ECEBFF] border border-indigo-200/80 shrink-0">
            {(
              [
                { id: 'all', label: 'All Apps', icon: Globe },
                { id: 'selective', label: 'Selective Apps', icon: Layers },
                { id: 'single', label: 'Single App', icon: Smartphone },
              ] as Array<{ id: ScopeMode; label: string; icon: any }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = scopeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScopeMode(tab.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-amber-500 to-indigo-600 text-white shadow-xs'
                      : 'text-indigo-900 hover:bg-[#E1DFFF]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Save confirmation banner */}
        {toastMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* SCOPE TARGET PICKER (Selective or Single App) */}
        {scopeMode === 'single' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F1F3FF]/85 border border-indigo-200/80">
            <div className="flex-1 min-w-0">
              <label className="text-xs font-bold text-indigo-900 block mb-1">
                Select App
              </label>
              <select
                value={singleAppId}
                onChange={(e) => setSingleAppId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F4FF] border border-indigo-300/80 text-xs font-bold text-indigo-950 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {apps.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.id})
                  </option>
                ))}
              </select>
            </div>

            {hasSingleOverride && (
              <button
                type="button"
                onClick={handleResetSingleApp}
                disabled={isSaving}
                className="h-10 px-3.5 rounded-xl bg-[#F4F6FF] hover:bg-[#E7ECFF] border border-indigo-300/80 text-xs font-bold text-indigo-950 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 sm:mt-5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset to Default</span>
              </button>
            )}
          </div>
        )}

        {scopeMode === 'selective' && (
          <div className="p-3.5 rounded-2xl bg-[#F1F3FF]/85 border border-indigo-200/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold text-indigo-950">
                Selected {selectedAppIds.length} of {apps.length} apps
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="h-3.5 w-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    placeholder="Filter apps..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#F5F4FF] border border-indigo-200/90 text-xs text-indigo-950 placeholder:text-indigo-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAppIds(apps.map((a) => a.id))}
                  className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAppIds([])}
                  className="text-xs font-bold text-amber-800 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
              {filteredAppsForPicker.map((app) => {
                const checked = selectedAppIds.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() =>
                      setSelectedAppIds((prev) =>
                        prev.includes(app.id)
                          ? prev.filter((id) => id !== app.id)
                          : [...prev, app.id]
                      )
                    }
                    className={`px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-gradient-to-r from-amber-500 to-indigo-600 border-amber-500 text-white shadow-xs'
                        : 'bg-[#ECEBFF] border-indigo-200/80 text-indigo-950 hover:bg-[#E1DFFF]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded flex items-center justify-center shrink-0 border ${
                        checked
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-indigo-300 bg-[#F4F6FF]'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className="text-xs font-semibold truncate">{app.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* THREE GATEWAY SWITCH CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {GATEWAYS.map((gw) => {
            const isEnabled = currentRuleForCards[gw.id];
            return (
              <div
                key={gw.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                  isEnabled
                    ? 'bg-gradient-to-br from-[#ECF3FF] to-[#F3ECFF] border-indigo-300/80 shadow-2xs'
                    : 'bg-[#EEF2FF]/75 border-indigo-200/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <GatewayBrandBadge id={gw.id} />
                    <div className="min-w-0">
                      <h4 className="text-sm font-black text-indigo-950 truncate">
                        {gw.name}
                      </h4>
                      <p className="text-[11px] text-indigo-900/75 leading-snug mt-0.5">
                        {gw.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-indigo-200/70">
                  <span
                    className={`text-xs font-bold ${
                      isEnabled ? 'text-emerald-700' : 'text-indigo-800/70'
                    }`}
                  >
                    {isEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                  <ToggleSwitch
                    checked={isEnabled}
                    disabled={isSaving}
                    label={`Toggle ${gw.name}`}
                    onChange={(next) => handleToggleInCurrentScope(gw.id, next)}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* APPLY BUTTON FOR SELECTIVE APPS */}
        {scopeMode === 'selective' && (
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-amber-200/70">
            <span className="text-xs text-indigo-900/80">
              Applies the 3 gateway toggles above only to the {selectedAppIds.length} selected apps.
            </span>
            <button
              type="button"
              disabled={isSaving || selectedAppIds.length === 0}
              onClick={handleApplySelective}
              className="h-10 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 disabled:opacity-40 text-white text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-sm"
            >
              {isSaving ? 'Saving...' : `Apply to ${selectedAppIds.length} Apps`}
            </button>
          </div>
        )}
      </div>

      {/* LIVE PER-APP MATRIX TABLE (QUICK 1-CLICK OVERRIDES) */}
      <div className="bg-[#F5F4FF]/95 text-indigo-950 rounded-2xl sm:rounded-3xl border border-amber-200/85 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#FFEAB8]/70 via-[#E2E8FF]/70 to-[#E8DBFF]/70 border-b border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-black text-indigo-950">
              App-by-App Live Gateway Matrix ({apps.length})
            </h4>
            <p className="text-xs text-indigo-900/80">
              Click any toggle to instantly enable or disable a payment gateway for that specific app.
            </p>
          </div>
          <div className="relative sm:w-60">
            <Search className="h-3.5 w-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={matrixSearch}
              onChange={(e) => setMatrixSearch(e.target.value)}
              placeholder="Search app..."
              className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#F4F6FF] border border-indigo-200/90 text-xs text-indigo-950 placeholder:text-indigo-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E5EAFF]/75 border-b border-indigo-200/80 text-[11px] font-black text-indigo-900 uppercase tracking-wider">
                <th className="py-3 px-4 sm:px-6">App Name</th>
                <th className="py-3 px-3 text-center">Razorpay</th>
                <th className="py-3 px-3 text-center">Cashfree</th>
                <th className="py-3 px-3 text-center">Google Play</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-200/60 text-xs">
              {filteredMatrixApps.map((app) => {
                const eff = resolveAppPaymentGateways(config, app.id);
                const isCustom = Boolean(config.appOverrides[app.id]);
                return (
                  <tr key={app.id} className="hover:bg-[#ECEBFF]/60 transition-colors">
                    <td className="py-3 px-4 sm:px-6">
                      <div className="font-bold text-indigo-950">{app.name}</div>
                      <div className="text-[11px] text-indigo-800/75">
                        {isCustom ? 'Custom app override' : 'Using global default'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <ToggleSwitch
                        checked={eff.razorpay}
                        disabled={isSaving}
                        label={`Razorpay for ${app.name}`}
                        onChange={(v) => handleMatrixToggle(app.id, 'razorpay', v)}
                      />
                    </td>
                    <td className="py-3 px-3 text-center">
                      <ToggleSwitch
                        checked={eff.cashfree}
                        disabled={isSaving}
                        label={`Cashfree for ${app.name}`}
                        onChange={(v) => handleMatrixToggle(app.id, 'cashfree', v)}
                      />
                    </td>
                    <td className="py-3 px-3 text-center">
                      <ToggleSwitch
                        checked={eff.google_play}
                        disabled={isSaving}
                        label={`Google Play for ${app.name}`}
                        onChange={(v) => handleMatrixToggle(app.id, 'google_play', v)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
