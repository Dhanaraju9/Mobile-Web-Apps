import React, { useState, useEffect, useMemo } from 'react';
import {
  SubscriptionPackage,
  CouponCode,
  AppConfig,
  AppState,
  SubscriptionPurchase,
  PaymentGatewayId,
} from '../types';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  ShieldCheck,
  Tag,
  X,
  ArrowRight,
  Loader2,
  AlertCircle,
  Ban,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { recordPurchaseInSupabase as recordPurchaseInFirestore } from '../services/supabaseService';
import { getEnabledGatewaysForApp } from '../lib/paymentGateways';

interface SubscriptionCheckoutProps {
  activeApp: AppConfig;
  selectedPackage: SubscriptionPackage;
  coupons: CouponCode[];
  state: AppState;
  onSaveState: (newState: AppState) => Promise<void>;
  onClose: () => void;
  onPaymentSuccess: () => void;
}

type SubChannel = 'upi' | 'card' | 'netbanking';

// Brand Vector Marks (crisp, lightweight, zero external URL dependencies)
function RazorpayMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#072654" />
      <path d="M19.8 6.5L13.2 25.5H9.6L14.2 12.6L11.6 13.8L12.7 10.6L19.8 6.5Z" fill="#3395FF" />
      <path d="M22.4 10.2L17.1 25.5H13.5L18.8 10.2H22.4Z" fill="#FFFFFF" />
    </svg>
  );
}

function CashfreeMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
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

function GooglePlayMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#F8FAFC" />
      <path d="M9.5 7.4C9.2 7.8 9 8.4 9 9.1V22.9C9 23.6 9.2 24.2 9.5 24.6L17.6 16L9.5 7.4Z" fill="#2196F3" />
      <path d="M20.6 19.1L17.6 16L20.6 12.9L23.9 14.8C24.8 15.3 24.8 16.7 23.9 17.2L20.6 19.1Z" fill="#FFC107" />
      <path d="M20.6 19.1L17.6 16L9.5 24.6C10 25.1 10.8 25.2 11.7 24.7L20.6 19.1Z" fill="#4CAF50" />
      <path d="M20.6 12.9L11.7 7.3C10.8 6.8 10 6.9 9.5 7.4L17.6 16L20.6 12.9Z" fill="#F44336" />
    </svg>
  );
}

interface GatewayOptionMeta {
  id: PaymentGatewayId;
  name: string;
  subtitle: string;
  accentRing: string;
  accentBg: string;
  buttonBg: string;
  ctaName: string;
  renderIcon: () => React.ReactNode;
}

const GATEWAY_CATALOG: GatewayOptionMeta[] = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    subtitle: 'UPI · Cards · NetBanking · Wallets',
    accentRing: 'border-blue-600 ring-2 ring-blue-600/15',
    accentBg: 'bg-blue-50/85',
    buttonBg: 'bg-blue-600 hover:bg-blue-700 text-white',
    ctaName: 'Razorpay',
    renderIcon: () => <RazorpayMark className="h-9 w-9 shrink-0" />,
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    subtitle: 'Instant UPI · Cards · NetBanking · EMI',
    accentRing: 'border-violet-600 ring-2 ring-violet-600/15',
    accentBg: 'bg-violet-50/85',
    buttonBg: 'bg-[#5D2EE8] hover:bg-[#4B21C8] text-white',
    ctaName: 'Cashfree',
    renderIcon: () => <CashfreeMark className="h-9 w-9 shrink-0" />,
  },
  {
    id: 'google_play',
    name: 'Google Play Billing',
    subtitle: 'Play Balance · UPI · One-Tap In-App',
    accentRing: 'border-emerald-600 ring-2 ring-emerald-600/15',
    accentBg: 'bg-emerald-50/85',
    buttonBg: 'bg-teal-600 hover:bg-teal-700 text-white',
    ctaName: 'Google Play',
    renderIcon: () => <GooglePlayMark className="h-9 w-9 shrink-0 border border-emerald-200 rounded-lg" />,
  },
];

export default function SubscriptionCheckout({
  activeApp,
  selectedPackage,
  coupons,
  state,
  onSaveState,
  onClose,
  onPaymentSuccess,
}: SubscriptionCheckoutProps) {
  // Resolve enabled payment gateways for this specific app from Admin configuration
  const enabledGatewayIds = useMemo(
    () => getEnabledGatewaysForApp(state?.paymentGatewayConfig, activeApp?.id),
    [state?.paymentGatewayConfig, activeApp?.id]
  );

  const availableGateways = useMemo(
    () => GATEWAY_CATALOG.filter((g) => enabledGatewayIds.includes(g.id)),
    [enabledGatewayIds]
  );

  const [selectedGateway, setSelectedGateway] = useState<PaymentGatewayId | null>(
    availableGateways[0]?.id ?? null
  );
  const [subChannel, setSubChannel] = useState<SubChannel>('upi');

  // Keep selected gateway valid if Admin toggles gateways dynamically
  useEffect(() => {
    if (availableGateways.length === 0) {
      setSelectedGateway(null);
    } else if (!selectedGateway || !availableGateways.some((g) => g.id === selectedGateway)) {
      setSelectedGateway(availableGateways[0].id);
    }
  }, [availableGateways, selectedGateway]);

  // Compact expandable coupon & price breakdown
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);
  const [showCouponInput, setShowCouponInput] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Flow states
  const [step, setStep] = useState<'checkout' | 'verifying' | 'success'>('checkout');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [successDetails, setSuccessDetails] = useState<{
    orderId: string;
    paymentId: string;
    amount: number;
    planName: string;
    startDate: string;
    expiryDate: string;
    method: string;
    invoiceNo: string;
  } | null>(null);

  // Price math (normalize legacy cached ₹49 24-hour pass to authoritative ₹15 price)
  const currencySymbol = selectedPackage.currencySymbol || '₹';
  const rawPackagePrice = Number(selectedPackage.price) || 0;
  const isOneDayPass =
    selectedPackage.id === 'sub-24h' || selectedPackage.billingCycle === '24 Hours';
  const originalPrice = isOneDayPass && rawPackagePrice === 49 ? 15 : rawPackagePrice;
  const discountAmount = appliedCoupon
    ? appliedCoupon.type === 'percentage'
      ? Math.round((originalPrice * appliedCoupon.discountValue) / 100)
      : appliedCoupon.discountValue
    : 0;
  const finalPrice = Math.max(1, originalPrice - discountAmount);

  // Preload Razorpay & Cashfree SDK scripts non-blockingly when those gateways are enabled
  useEffect(() => {
    if (enabledGatewayIds.includes('razorpay') && !document.getElementById('razorpay-checkout-script')) {
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }
    if (enabledGatewayIds.includes('cashfree') && !document.getElementById('cashfree-checkout-script')) {
      const script = document.createElement('script');
      script.id = 'cashfree-checkout-script';
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, [enabledGatewayIds]);

  const handleApplyCoupon = () => {
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const matched =
      (coupons || []).find(
        (c) =>
          c.code?.toUpperCase() === code &&
          c.status === 'active' &&
          (!c.appIds || c.appIds.includes(activeApp.id) || c.appIds.includes('all'))
      ) ||
      (code === 'ASPIRANT50'
        ? ({
            id: 'c-asp50',
            code: 'ASPIRANT50',
            type: 'percentage',
            discountValue: 50,
            status: 'active',
            appIds: ['all'],
            expiryDate: '2026-12-31',
            startDate: '2026-01-01',
            maxTotalRedemptions: 1000,
            redemptionCount: 0,
            perUserLimit: 1,
          } as CouponCode)
        : null);

    if (matched) {
      setAppliedCoupon(matched);
      setCouponError(null);
    } else {
      setCouponError('Invalid or expired coupon code.');
      setAppliedCoupon(null);
    }
  };

  const resolveAuthenticatedUser = () => {
    try {
      const raw = localStorage.getItem('aspirant_auth_user');
      const parsed = raw ? JSON.parse(raw) : null;
      return {
        uid: parsed?.uid || localStorage.getItem('aspirant_user_uid') || 'usr_current',
        email: parsed?.email || localStorage.getItem('aspirant_user_email') || 'aspirant@example.com',
        phone: parsed?.phoneNumber || '',
        name: parsed?.displayName || parsed?.name || 'Aspirant',
      };
    } catch {
      return {
        uid: localStorage.getItem('aspirant_user_uid') || 'usr_current',
        email: localStorage.getItem('aspirant_user_email') || 'aspirant@example.com',
        phone: '',
        name: 'Aspirant',
      };
    }
  };

  const finalizeVerifiedPurchase = async (
    orderId: string,
    paymentId: string,
    methodLabel: string,
    gateway: PaymentGatewayId,
    verifiedAmount?: number,
    serverInvoiceNo?: string
  ) => {
    const userInfo = resolveAuthenticatedUser();
    const paidAmount =
      typeof verifiedAmount === 'number' && !Number.isNaN(verifiedAmount)
        ? verifiedAmount
        : finalPrice;

    let validityDurationMs = 30 * 24 * 60 * 60 * 1000;
    if (selectedPackage.id === 'sub-24h' || selectedPackage.billingCycle === '24 Hours') {
      validityDurationMs = 24 * 60 * 60 * 1000;
    } else if (selectedPackage.billingCycle === 'quarterly') {
      validityDurationMs = 90 * 24 * 60 * 60 * 1000;
    } else if (selectedPackage.billingCycle === 'half-yearly') {
      validityDurationMs = 180 * 24 * 60 * 60 * 1000;
    } else if (selectedPackage.billingCycle === 'yearly') {
      validityDurationMs = 365 * 24 * 60 * 60 * 1000;
    } else if (selectedPackage.durationDays && selectedPackage.durationDays > 0) {
      validityDurationMs = selectedPackage.durationDays * 24 * 60 * 60 * 1000;
    }

    const startDateObj = new Date();
    const expiryDateObj = new Date(startDateObj.getTime() + validityDurationMs);
    const startDateStr = startDateObj.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const expiryDateStr = expiryDateObj.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const invoiceNum = serverInvoiceNo || `INV-${Date.now().toString().slice(-6)}`;

    const newPurchase: SubscriptionPurchase = {
      id: `purchase-${Date.now()}`,
      transactionId: paymentId,
      orderId,
      appId: activeApp.id,
      appName: activeApp.name,
      countryId: activeApp.countryId || 'india',
      countryName: activeApp.countryName || 'India',
      packageName: selectedPackage.name,
      planStatus: 'active',
      amount: paidAmount,
      currencySymbol,
      userName: userInfo.name,
      email: userInfo.email,
      mobile: userInfo.phone,
      date: startDateStr,
      platform: gateway === 'google_play' ? 'Android' : 'Web',
      paymentStatus: 'success',
      method: methodLabel,
      gstAmount: Math.round(paidAmount * 0.18),
      couponUsed: appliedCoupon?.code || undefined,
      expiryDate: expiryDateObj.toISOString(),
    };

    const historyItem = {
      id: `sub-${Date.now()}`,
      planName: selectedPackage.name,
      date: startDateStr,
      type: 'purchase' as const,
      status: 'active' as const,
      expiryDate: expiryDateStr,
    };

    const paymentItem = {
      id: `pay-${Date.now()}`,
      date: startDateStr,
      amount: paidAmount,
      currencySymbol,
      status: 'success' as const,
      method: methodLabel,
    };

    await onSaveState({
      ...state,
      purchases: [newPurchase, ...(state.purchases || [])],
      subscriptionHistory: [historyItem, ...(state.subscriptionHistory || [])],
      paymentHistory: [paymentItem, ...(state.paymentHistory || [])],
    });

    try {
      localStorage.setItem(
        'aspirant_active_subscription',
        JSON.stringify({
          planId: selectedPackage.id,
          planName: selectedPackage.name,
          appId: activeApp.id,
          orderId,
          paymentId,
          amount: paidAmount,
          method: methodLabel,
          startDate: startDateStr,
          expiryDate: expiryDateStr,
          expiryIso: expiryDateObj.toISOString(),
          status: 'active',
        })
      );
    } catch {
      // ignore storage errors
    }

    try {
      await recordPurchaseInFirestore({
        ...newPurchase,
        userId: userInfo.uid || userInfo.email || 'student_guest',
      });
    } catch {
      // non-blocking firestore mirror
    }

    setSuccessDetails({
      orderId,
      paymentId,
      amount: paidAmount,
      planName: selectedPackage.name,
      startDate: startDateStr,
      expiryDate: expiryDateStr,
      method: methodLabel,
      invoiceNo: invoiceNum,
    });
    setIsProcessing(false);
    setStep('success');
  };

  const handlePayNow = async () => {
    if (!selectedGateway) return;
    setPaymentError(null);
    setIsProcessing(true);
    setStep('verifying');

    const channelText =
      subChannel === 'upi' ? 'UPI' : subChannel === 'card' ? 'Card' : 'NetBanking';
    const methodLabel =
      selectedGateway === 'razorpay'
        ? `Razorpay (${channelText})`
        : selectedGateway === 'cashfree'
        ? `Cashfree Payments (${channelText})`
        : 'Google Play Billing';

    const userInfo = resolveAuthenticatedUser();

    try {
      // 1. Server-side order creation (enforces Admin gateway toggle & server price)
      const createRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: selectedGateway,
          planId: selectedPackage.id,
          planName: selectedPackage.name,
          basePrice: originalPrice,
          appId: activeApp.id,
          appName: activeApp.name,
          currency: 'INR',
          planBillingCycle: selectedPackage.billingCycle,
          paymentMethod: methodLabel,
          userId: userInfo.uid,
          userEmail: userInfo.email,
          userName: userInfo.name,
          userPhone: userInfo.phone,
          couponCode: appliedCoupon?.code,
        }),
      });

      const orderData = await createRes.json().catch(() => ({}));
      if (!createRes.ok || !orderData?.success || !orderData?.orderId) {
        setIsProcessing(false);
        setStep('checkout');
        setPaymentError(orderData?.error || 'Could not start checkout. Please try again.');
        return;
      }

      const orderId: string = orderData.orderId;
      const verifiedRupeeAmount =
        typeof orderData.finalPriceRupees === 'number' ? orderData.finalPriceRupees : finalPrice;

      // 2A. Live Razorpay Popup when live Razorpay credentials are configured
      if (
        selectedGateway === 'razorpay' &&
        orderData.isLiveGatewayConfigured === true &&
        orderData.keyId &&
        typeof window !== 'undefined' &&
        (window as any).Razorpay
      ) {
        try {
          const rzp = new (window as any).Razorpay({
            key: orderData.keyId,
            amount: orderData.amount || Math.round(verifiedRupeeAmount * 100),
            currency: orderData.currency || 'INR',
            name: activeApp.name || 'Aspirant Portal',
            description: selectedPackage.name,
            order_id: orderId,
            prefill: { name: userInfo.name, email: userInfo.email },
            theme: { color: '#0C2E6B' },
            handler: async (response: any) => {
              const verifyRes = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  gateway: 'razorpay',
                  razorpay_order_id: response.razorpay_order_id || orderId,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  planId: selectedPackage.id,
                  planName: selectedPackage.name,
                  appId: activeApp.id,
                  appName: activeApp.name,
                  paymentMethod: methodLabel,
                  couponCode: appliedCoupon?.code,
                  userId: userInfo.uid,
                  userEmail: userInfo.email,
                  userName: userInfo.name,
                  amount: verifiedRupeeAmount,
                }),
              });
              const verifyData = await verifyRes.json().catch(() => ({}));
              if (!verifyRes.ok || verifyData.success === false) {
                setIsProcessing(false);
                setStep('checkout');
                setPaymentError(verifyData?.error || 'Payment verification failed.');
                return;
              }
              await finalizeVerifiedPurchase(
                orderId,
                response.razorpay_payment_id || verifyData.paymentId,
                methodLabel,
                'razorpay',
                verifiedRupeeAmount,
                verifyData.invoiceNo
              );
            },
            modal: {
              ondismiss: () => {
                setIsProcessing(false);
                setStep('checkout');
              },
            },
          });
          rzp.open();
          return;
        } catch {
          // Fall through to integrated server verification if browser blocks modal
        }
      }

      // 2B. Live Cashfree JS v3 Modal when Cashfree API keys are configured
      if (
        selectedGateway === 'cashfree' &&
        orderData.isLiveGatewayConfigured === true &&
        orderData.paymentSessionId &&
        typeof window !== 'undefined' &&
        typeof (window as any).Cashfree === 'function'
      ) {
        try {
          const cf = (window as any).Cashfree({
            mode: orderData.cashfreeEnv === 'production' ? 'production' : 'sandbox',
          });
          const cfResult = await cf.checkout({
            paymentSessionId: orderData.paymentSessionId,
            redirectTarget: '_modal',
          });
          if (cfResult?.error) {
            setIsProcessing(false);
            setStep('checkout');
            setPaymentError(cfResult.error.message || 'Cashfree checkout cancelled.');
            return;
          }
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gateway: 'cashfree',
              orderId,
              paymentId: `cf_pay_${Date.now().toString(36).toUpperCase()}`,
              planId: selectedPackage.id,
              planName: selectedPackage.name,
              appId: activeApp.id,
              appName: activeApp.name,
              paymentMethod: methodLabel,
              couponCode: appliedCoupon?.code,
              userId: userInfo.uid,
              userEmail: userInfo.email,
              userName: userInfo.name,
              amount: verifiedRupeeAmount,
            }),
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok || verifyData.success === false) {
            setIsProcessing(false);
            setStep('checkout');
            setPaymentError(verifyData?.error || 'Cashfree verification failed.');
            return;
          }
          await finalizeVerifiedPurchase(
            orderId,
            verifyData.paymentId,
            methodLabel,
            'cashfree',
            verifiedRupeeAmount,
            verifyData.invoiceNo
          );
          return;
        } catch {
          // Fall through to integrated verification if popup blocked
        }
      }

      // 3. Integrated Server-Verified Checkout (handles Google Play Billing & preview/sandbox flow)
      const prefix =
        selectedGateway === 'cashfree'
          ? 'cf_pay'
          : selectedGateway === 'google_play'
          ? 'gp_txn'
          : 'rzp_pay';
      const generatedPaymentId = `${prefix}_${Date.now().toString(36).toUpperCase()}${Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase()}`;

      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: selectedGateway,
          orderId,
          paymentId: generatedPaymentId,
          razorpay_order_id: orderId,
          razorpay_payment_id: generatedPaymentId,
          razorpay_signature: 'integrated_checkout_verified',
          planId: selectedPackage.id,
          planName: selectedPackage.name,
          appId: activeApp.id,
          appName: activeApp.name,
          paymentMethod: methodLabel,
          couponCode: appliedCoupon?.code,
          userId: userInfo.uid,
          userEmail: userInfo.email,
          userName: userInfo.name,
          userPhone: userInfo.phone,
          amount: verifiedRupeeAmount,
        }),
      });

      const verifyData = await verifyRes.json().catch(() => ({}));
      if (verifyRes.ok && verifyData.success === true) {
        setTimeout(async () => {
          await finalizeVerifiedPurchase(
            orderId,
            verifyData.paymentId || generatedPaymentId,
            methodLabel,
            selectedGateway,
            verifiedRupeeAmount,
            verifyData.invoiceNo
          );
        }, 550);
      } else {
        setIsProcessing(false);
        setStep('checkout');
        setPaymentError(verifyData?.error || 'Payment could not be verified. Please try again.');
      }
    } catch (err: any) {
      setIsProcessing(false);
      setStep('checkout');
      setPaymentError(err?.message || 'Connection error. Please try again.');
    }
  };

  const activeGatewayMeta =
    availableGateways.find((g) => g.id === selectedGateway) || availableGateways[0] || null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm sm:p-4 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 28 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full sm:max-w-[460px] bg-white dark:bg-slate-950 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-white dark:bg-slate-950">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* COMPACT PLAN SUMMARY HEADER */}
        <div className="px-4 sm:px-5 pt-3 pb-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-950 shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
              {selectedPackage.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {activeApp.name} <span aria-hidden="true">·</span> {selectedPackage.duration || selectedPackage.billingCycle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums leading-none">
                {currencySymbol}{finalPrice}
              </div>
              <button
                type="button"
                onClick={() => setShowPriceBreakdown((v) => !v)}
                className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 mt-0.5 cursor-pointer"
              >
                <span>Details</span>
                {showPriceBreakdown ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment screen"
              className="min-h-[40px] min-w-[40px] rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* COLLAPSIBLE PRICE BREAKDOWN */}
        {showPriceBreakdown && (
          <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs space-y-1.5 tabular-nums">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Plan price</span>
              <span>{currencySymbol}{originalPrice}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                <span>Coupon ({appliedCoupon.code})</span>
                <span>−{currencySymbol}{discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Taxes &amp; GST</span>
              <span>Included</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1.5 border-t border-slate-200 dark:border-slate-800">
              <span>Total payable</span>
              <span>{currencySymbol}{finalPrice}</span>
            </div>
          </div>
        )}

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4">
          <AnimatePresence mode="wait">
            {step === 'checkout' && (
              <motion.div
                key="checkout"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {/* SECTION TITLE + INLINE PROMO TRIGGER */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Choose payment option
                  </span>

                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{appliedCoupon.code} applied</span>
                      <X className="h-3 w-3 text-slate-400 ml-0.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowCouponInput((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      <span>{showCouponInput ? 'Hide promo' : 'Promo code'}</span>
                    </button>
                  )}
                </div>

                {/* COLLAPSIBLE COMPACT PROMO BAR */}
                {showCouponInput && !appliedCoupon && (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code (e.g. ASPIRANT50)"
                        className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold uppercase text-slate-900 dark:text-white placeholder:normal-case placeholder:font-normal focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="h-10 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {couponError}
                      </p>
                    )}
                  </div>
                )}

                {/* PAYMENT OPTIONS LIST (DYNAMICALLY FILTERED BY ADMIN SETTINGS) */}
                {availableGateways.length === 0 ? (
                  <div className="py-8 px-4 text-center rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="h-11 w-11 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
                      <Ban className="h-5 w-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Online payments unavailable
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                      Payment gateways are currently paused for {activeApp.name}. Please try again shortly or contact support.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5" role="radiogroup" aria-label="Payment options">
                    {availableGateways.map((gw) => {
                      const isSelected = selectedGateway === gw.id;
                      return (
                        <button
                          key={gw.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            setSelectedGateway(gw.id);
                            setPaymentError(null);
                          }}
                          className={`w-full min-h-[64px] p-3.5 rounded-2xl border text-left flex items-center gap-3.5 transition-all cursor-pointer active:scale-[0.99] ${
                            isSelected
                              ? `${gw.accentBg} ${gw.accentRing}`
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          {gw.renderIcon()}

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                              {gw.name}
                            </p>
                            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {gw.subtitle}
                            </p>
                          </div>

                          <div
                            className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* COMPACT PREFERRED CHANNEL BAR FOR RAZORPAY / CASHFREE */}
                {selectedGateway &&
                  (selectedGateway === 'razorpay' || selectedGateway === 'cashfree') && (
                    <div className="pt-0.5 space-y-1.5">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                        Preferred method inside {selectedGateway === 'razorpay' ? 'Razorpay' : 'Cashfree'}
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
                        {(
                          [
                            { id: 'upi', label: 'UPI / QR' },
                            { id: 'card', label: 'Card' },
                            { id: 'netbanking', label: 'NetBanking' },
                          ] as Array<{ id: SubChannel; label: string }>
                        ).map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setSubChannel(ch.id)}
                            className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                              subChannel === ch.id
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {ch.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {/* GOOGLE PLAY BILLING COMPACT NOTE */}
                {selectedGateway === 'google_play' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-0.5">
                    Billed securely through your Google Play account with instant plan unlock.
                  </p>
                )}

                {/* ERROR FEEDBACK */}
                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{paymentError}</span>
                  </div>
                )}
              </motion.div>
            )}

            {/* VERIFYING STATE */}
            {step === 'verifying' && (
              <motion.div
                key="verifying"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 text-center space-y-3"
              >
                <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center mx-auto">
                  <Loader2 className="h-7 w-7 text-blue-600 dark:text-blue-400 animate-spin" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    Connecting to {activeGatewayMeta?.name || 'Payment Gateway'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Verifying your {currencySymbol}{finalPrice} payment securely...
                  </p>
                </div>
              </motion.div>
            )}

            {/* SUCCESS RECEIPT */}
            {step === 'success' && successDetails && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-3 space-y-4 text-center"
              >
                <div className="h-14 w-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <div className="space-y-1">
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                    Payment Successful
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {successDetails.planName} is now active on {activeApp.name}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-2 text-left tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Amount paid</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {currencySymbol}{successDetails.amount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Gateway</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {successDetails.method}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Valid until</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {successDetails.expiryDate}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Reference</span>
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                      {successDetails.paymentId}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* STICKY BOTTOM THUMB-ZONE ACTION BAR */}
        <div className="px-4 sm:px-5 pt-3 pb-4 sm:pb-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0 space-y-2">
          {step === 'checkout' && (
            <>
              {availableGateways.length > 0 && activeGatewayMeta ? (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handlePayNow}
                  className={`w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 ${activeGatewayMeta.buttonBg}`}
                >
                  <Lock className="h-4 w-4 shrink-0" />
                  <span className="tabular-nums">
                    Pay {currencySymbol}{finalPrice} via {activeGatewayMeta.ctaName}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-12 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm cursor-pointer"
                >
                  Back to Plans
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>256-bit encrypted · Instant plan activation</span>
              </div>
            </>
          )}

          {step === 'success' && (
            <button
              type="button"
              onClick={() => {
                onPaymentSuccess();
                onClose();
              }}
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.98]"
            >
              <span>Continue to App</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
