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
import { fetchWithFirebaseAuth } from '../lib/supabase';
import { saveAppEntitlement, syncAppEntitlementsFromServer } from '../lib/subscriptionAccess';

interface SubscriptionCheckoutProps {
  activeApp: AppConfig;
  selectedPackage: SubscriptionPackage;
  coupons: CouponCode[];
  state: AppState;
  onSaveState: (newState: AppState) => Promise<void>;
  onClose: () => void;
  onPaymentSuccess: () => void;
  isDesktopMode?: boolean;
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
  badgeText: string;
  badgeClass: string;
  accentRing: string;
  accentBg: string;
  idleBg: string;
  checkBg: string;
  buttonBg: string;
  ctaName: string;
  renderIcon: () => React.ReactNode;
}

const GATEWAY_CATALOG: GatewayOptionMeta[] = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    subtitle: 'UPI · Cards · NetBanking · Wallets',
    badgeText: 'Sapphire Instant',
    badgeClass: 'bg-[#DBEAFE] text-[#1E3A8A] border border-blue-300/80',
    accentRing: 'border-2 border-[#1D4ED8] ring-4 ring-blue-500/15 shadow-lg shadow-blue-900/10',
    accentBg: 'bg-gradient-to-r from-[#DBEAFE] via-[#EFF6FF] to-[#E0F2FE]',
    idleBg: 'bg-gradient-to-r from-[#F0F7FF] via-[#F7FAFF] to-[#EDF5FF] border-blue-200/85 hover:border-blue-400 hover:shadow-md',
    checkBg: 'border-[#1D4ED8] bg-[#1D4ED8] text-white',
    buttonBg: 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] hover:brightness-105 text-white shadow-lg shadow-blue-600/25',
    ctaName: 'Razorpay',
    renderIcon: () => <RazorpayMark className="h-10 w-10 shrink-0 shadow-xs rounded-xl" />,
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    subtitle: 'Instant UPI · Cards · NetBanking · EMI',
    badgeText: 'Royal Express',
    badgeClass: 'bg-[#EDE9FE] text-[#4C1D95] border border-purple-300/80',
    accentRing: 'border-2 border-[#6D28D9] ring-4 ring-purple-500/15 shadow-lg shadow-purple-900/10',
    accentBg: 'bg-gradient-to-r from-[#EDE9FE] via-[#F5F3FF] to-[#FCE7F3]',
    idleBg: 'bg-gradient-to-r from-[#F7F2FF] via-[#FBF8FF] to-[#F3ECFF] border-purple-200/85 hover:border-purple-400 hover:shadow-md',
    checkBg: 'border-[#6D28D9] bg-[#6D28D9] text-white',
    buttonBg: 'bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA] hover:brightness-105 text-white shadow-lg shadow-purple-600/25',
    ctaName: 'Cashfree',
    renderIcon: () => <CashfreeMark className="h-10 w-10 shrink-0 shadow-xs rounded-xl" />,
  },
  {
    id: 'google_play',
    name: 'Google Play Billing',
    subtitle: 'Play Balance · UPI · One-Tap In-App',
    badgeText: 'Mint Verified',
    badgeClass: 'bg-[#CCFBF1] text-[#115E59] border border-teal-300/80',
    accentRing: 'border-2 border-[#0D9488] ring-4 ring-teal-500/15 shadow-lg shadow-teal-900/10',
    accentBg: 'bg-gradient-to-r from-[#CCFBF1] via-[#ECFDF5] to-[#E0F2FE]',
    idleBg: 'bg-gradient-to-r from-[#EEFCF7] via-[#F4FEFA] to-[#E8F8F9] border-teal-200/85 hover:border-teal-400 hover:shadow-md',
    checkBg: 'border-[#0D9488] bg-[#0D9488] text-white',
    buttonBg: 'bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#059669] hover:brightness-105 text-white shadow-lg shadow-teal-600/25',
    ctaName: 'Google Play',
    renderIcon: () => <GooglePlayMark className="h-10 w-10 shrink-0 border border-teal-200 rounded-xl shadow-xs" />,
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
  isDesktopMode = false,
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
      appId: activeApp.id,
      appName: activeApp.name,
      planName: selectedPackage.name,
      date: startDateStr,
      type: 'purchase' as const,
      status: 'active' as const,
      expiryDate: expiryDateStr,
      amount: paidAmount,
    };

    const paymentItem = {
      id: `pay-${Date.now()}`,
      appId: activeApp.id,
      appName: activeApp.name,
      date: startDateStr,
      amount: paidAmount,
      currencySymbol,
      status: 'success' as const,
      method: methodLabel,
      orderId,
      transactionId: paymentId,
      expiryDate: expiryDateObj.toISOString(),
    };

    await onSaveState({
      ...state,
      purchases: [newPurchase, ...(state.purchases || [])],
      subscriptionHistory: [historyItem, ...(state.subscriptionHistory || [])],
      paymentHistory: [paymentItem, ...(state.paymentHistory || [])],
    });

    // Persist strictly per-app independent entitlement (never leaks to any other exam app)
    saveAppEntitlement({
      id: `ent_${activeApp.id}_${Date.now()}`,
      userId: userInfo.uid || userInfo.email || 'student_guest',
      userEmail: userInfo.email,
      appId: activeApp.id,
      examId: activeApp.id,
      subscriptionId: orderId,
      planId: selectedPackage.id,
      planName: selectedPackage.name,
      subscriptionStatus: 'active',
      subscriptionExpiry: expiryDateObj.toISOString(),
      startDate: new Date().toISOString(),
      source: methodLabel,
      amount: paidAmount,
      currency: 'INR',
      currencySymbol,
      contentAccessPermissions: {
        mcqs: true,
        mockTests: true,
        pdfs: true,
        theory: true,
      },
    });
    syncAppEntitlementsFromServer().catch(() => {});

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
      // 1. Server-side order creation (enforces Admin gateway toggle, Firebase Auth token & server price)
      const createRes = await fetchWithFirebaseAuth('/api/payments/create-order', {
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
              const verifyRes = await fetchWithFirebaseAuth('/api/payments/verify', {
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
          const verifyRes = await fetchWithFirebaseAuth('/api/payments/verify', {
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

      const verifyRes = await fetchWithFirebaseAuth('/api/payments/verify', {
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
    <div
      className={`fixed inset-y-0 right-0 flex bg-indigo-950/55 backdrop-blur-sm font-sans ${
        isDesktopMode
          ? 'left-0 lg:left-64 xl:left-[264px] z-40 items-center justify-center p-4 lg:p-6'
          : 'left-0 z-50 items-end sm:items-center justify-center sm:p-4'
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.99 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full bg-gradient-to-br from-[#FBF6FF] via-[#FFF9EE] to-[#ECFBF8] rounded-t-3xl sm:rounded-3xl shadow-2xl border-2 border-purple-200/85 overflow-hidden flex flex-col max-h-[92vh] text-slate-900 ${
          isDesktopMode ? 'sm:max-w-5xl xl:max-w-6xl' : 'sm:max-w-[470px]'
        }`}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-gradient-to-r from-[#F9F2FF] via-[#FFF8EA] to-[#ECFBF8]">
          <div className="w-10 h-1 rounded-full bg-purple-300/80" />
        </div>

        {/* LUXURY PLAN SUMMARY HEADER — CHAMPAGNE GOLD, LAVENDER & SAPPHIRE */}
        <div className="px-4 sm:px-6 pt-3.5 pb-4 border-b border-purple-200/75 flex items-center justify-between gap-3 bg-gradient-to-r from-[#F6ECFF] via-[#FFF6E5] to-[#E6FAF6] shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-[#1E1B4B] truncate leading-tight">
                {selectedPackage.name}
              </h3>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-amber-300 text-[10px] font-black text-[#78350F] uppercase tracking-wide shrink-0">
                Premium Pass
              </span>
            </div>
            <p className="text-xs font-semibold text-indigo-900/75 truncate">
              {activeApp.name} <span aria-hidden="true">·</span> {selectedPackage.duration || selectedPackage.billingCycle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right bg-[#FFF9EB] border border-amber-300/80 rounded-2xl px-3 py-1.5 shadow-2xs">
              <div className="text-lg sm:text-xl font-black text-[#1E1B4B] tabular-nums leading-none">
                {currencySymbol}{finalPrice}
              </div>
              <button
                type="button"
                onClick={() => setShowPriceBreakdown((v) => !v)}
                className="text-[11px] font-bold text-[#6D28D9] hover:text-[#4C1D95] hover:underline inline-flex items-center gap-0.5 mt-0.5 cursor-pointer"
              >
                <span>Price Details</span>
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
              className="min-h-[42px] min-w-[42px] rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE4E6] border border-purple-200 hover:border-rose-300 text-slate-700 hover:text-rose-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* COLLAPSIBLE PRICE BREAKDOWN */}
        {showPriceBreakdown && (
          <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#FFF5DF] via-[#FBF2FF] to-[#E8FAF5] border-b border-amber-200/80 text-xs space-y-1.5 tabular-nums">
            <div className="flex justify-between text-slate-700 font-medium">
              <span>Plan price</span>
              <span className="font-bold">{currencySymbol}{originalPrice}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Coupon ({appliedCoupon.code})</span>
                <span>−{currencySymbol}{discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Taxes &amp; GST</span>
              <span className="font-semibold text-teal-800">Included</span>
            </div>
            <div className="flex justify-between font-black text-sm text-[#1E1B4B] pt-1.5 border-t border-amber-300/60">
              <span>Total payable</span>
              <span>{currencySymbol}{finalPrice}</span>
            </div>
          </div>
        )}

        {/* SCROLLABLE BODY — LUMINOUS LAVENDER, CHAMPAGNE & MINT WORKSPACE */}
        <div
          className={`flex-1 overflow-y-auto bg-gradient-to-br from-[#F7F1FF] via-[#FFF9EE] to-[#E9FBF6] ${
            isDesktopMode ? 'px-5 sm:px-7 py-6' : 'px-4 sm:px-5 py-4'
          }`}
        >
          <AnimatePresence mode="wait">
            {step === 'checkout' && (
              <motion.div
                key="checkout"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'space-y-4'}
              >
                {/* LEFT COLUMN IN DESKTOP (PAYMENT OPTION NAVIGATION + PROMO + ORDER SUMMARY) */}
                <div className={isDesktopMode ? 'lg:col-span-5 space-y-4' : 'space-y-4'}>
                  {/* SECTION TITLE + INLINE PROMO TRIGGER */}
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-[#3B0764] block">
                        Choose Payment Option
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600">
                        Select a secure payment gateway below
                      </span>
                    </div>

                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 border border-emerald-300 text-xs font-bold text-emerald-900 hover:bg-emerald-200/70 transition-colors cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{appliedCoupon.code}</span>
                        <X className="h-3 w-3 ml-0.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowCouponInput((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-amber-300 text-xs font-bold text-[#78350F] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Tag className="h-3.5 w-3.5 text-[#B45309]" />
                        <span>{showCouponInput ? 'Hide promo' : 'Promo code'}</span>
                      </button>
                    )}
                  </div>

                  {/* COLLAPSIBLE COMPACT PROMO BAR */}
                  {showCouponInput && !appliedCoupon && (
                    <div className="space-y-1.5 rounded-2xl bg-[#FFFDF8] p-3 border border-amber-300/90 shadow-xs">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Enter code (e.g. ASPIRANT50)"
                          className="flex-1 h-10 px-3 rounded-xl bg-[#FFF9EC] border border-amber-200 text-xs font-bold uppercase text-slate-900 placeholder:normal-case placeholder:font-medium focus:outline-none focus:border-purple-600"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white text-xs font-black hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                        >
                          Apply
                        </button>
                      </div>
                      {couponError && (
                        <p className="text-[11px] font-semibold text-rose-700">
                          {couponError}
                        </p>
                      )}
                    </div>
                  )}

                  {/* PAYMENT OPTIONS LIST (DYNAMICALLY FILTERED BY ADMIN SETTINGS) */}
                  {availableGateways.length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-2xl bg-[#FFFDF9] border border-purple-200 space-y-2.5 shadow-xs">
                      <div className="h-11 w-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                        <Ban className="h-5 w-5" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Online payments unavailable
                      </h4>
                      <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                        Payment gateways are currently paused for {activeApp.name}. Please try again shortly or contact support.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3" role="radiogroup" aria-label="Payment options">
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
                            className={`w-full min-h-[72px] p-3.5 sm:p-4 rounded-2xl border text-left flex items-center gap-3.5 transition-all duration-150 cursor-pointer active:scale-[0.99] ${
                              isSelected ? `${gw.accentBg} ${gw.accentRing}` : gw.idleBg
                            }`}
                          >
                            {gw.renderIcon()}

                            <div className="flex-1 min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-black text-[#1E1B4B] leading-tight truncate">
                                  {gw.name}
                                </p>
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 whitespace-nowrap ${gw.badgeClass}`}>
                                  {gw.badgeText}
                                </span>
                              </div>
                              <p className="text-[11.5px] font-medium text-slate-600 truncate">
                                {gw.subtitle}
                              </p>
                            </div>

                            <div
                              className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                                isSelected
                                  ? `${gw.checkBg} shadow-xs`
                                  : 'border-slate-300 bg-[#FFFDF9]'
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* DESKTOP ORDER SUMMARY CARD — CHAMPAGNE GOLD & CORAL */}
                  {isDesktopMode && (
                    <div className="rounded-2xl bg-gradient-to-br from-[#FFF2D8] via-[#FFF7E6] to-[#FFE8E2] border border-amber-300/90 p-4 space-y-2.5 text-xs tabular-nums shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-[#78350F] uppercase tracking-wider text-[11px]">
                          Order Summary
                        </span>
                        <span className="text-[10px] font-bold text-rose-800 bg-[#FFE0D6] px-2 py-0.5 rounded-md border border-rose-200">
                          Instant Unlock
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-800">
                        <span className="font-semibold">{selectedPackage.name}</span>
                        <span className="font-bold">{currencySymbol}{originalPrice}</span>
                      </div>
                      {appliedCoupon && (
                        <div className="flex justify-between text-emerald-800 font-bold">
                          <span>Coupon ({appliedCoupon.code})</span>
                          <span>−{currencySymbol}{discountAmount}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-700">
                        <span>Taxes &amp; GST</span>
                        <span className="font-semibold text-teal-800">Included</span>
                      </div>
                      <div className="flex justify-between font-black text-base text-[#1E1B4B] pt-2.5 border-t border-amber-300/75">
                        <span>Total Payable</span>
                        <span>{currencySymbol}{finalPrice}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN IN DESKTOP (SELECTED GATEWAY WORKSPACE & CHECKOUT ACTION) */}
                <div className={isDesktopMode ? 'lg:col-span-7 space-y-4' : 'space-y-4'}>
                  {isDesktopMode && activeGatewayMeta && (
                    <div className="rounded-3xl bg-gradient-to-br from-[#FDFBFF] via-[#FFFBF2] to-[#F1FDF9] border-2 border-purple-200/90 p-6 space-y-5 shadow-md">
                      <div className={`rounded-2xl p-4 border flex items-center justify-between gap-3 ${activeGatewayMeta.accentBg} border-purple-200/80`}>
                        <div className="flex items-center gap-3.5 min-w-0">
                          {activeGatewayMeta.renderIcon()}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-black text-[#1E1B4B] truncate">
                                {activeGatewayMeta.name}
                              </h4>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${activeGatewayMeta.badgeClass}`}>
                                Selected
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-700 truncate mt-0.5">
                              {activeGatewayMeta.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-xl bg-[#CCFBF1] border border-teal-300 text-teal-900 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                          256-Bit Encrypted
                        </span>
                      </div>

                      {selectedGateway && (selectedGateway === 'razorpay' || selectedGateway === 'cashfree') && (
                        <div className="space-y-2.5">
                          <span className="text-xs font-black uppercase tracking-wider text-indigo-950 block">
                            Preferred Method inside {activeGatewayMeta.ctaName}
                          </span>
                          <div className="grid grid-cols-3 gap-3">
                            {(
                              [
                                {
                                  id: 'upi',
                                  label: 'UPI / QR',
                                  sub: 'GPay, PhonePe, Paytm',
                                  activeCard: 'bg-gradient-to-br from-[#D1FAE5] to-[#CCFBF1] border-2 border-teal-600 text-teal-950 shadow-sm',
                                },
                                {
                                  id: 'card',
                                  label: 'Card',
                                  sub: 'Visa, Mastercard, RuPay',
                                  activeCard: 'bg-gradient-to-br from-[#DBEAFE] to-[#EDE9FE] border-2 border-indigo-600 text-indigo-950 shadow-sm',
                                },
                                {
                                  id: 'netbanking',
                                  label: 'NetBanking',
                                  sub: 'All major Indian banks',
                                  activeCard: 'bg-gradient-to-br from-[#FEF3C7] to-[#FFE4E6] border-2 border-amber-600 text-amber-950 shadow-sm',
                                },
                              ] as Array<{ id: SubChannel; label: string; sub: string; activeCard: string }>
                            ).map((ch) => (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => setSubChannel(ch.id)}
                                className={`p-3.5 rounded-2xl border text-left transition-all duration-150 cursor-pointer ${
                                  subChannel === ch.id
                                    ? ch.activeCard
                                    : 'bg-[#FAF8FF] border-purple-200/80 text-slate-700 hover:border-purple-400 hover:bg-[#F4EEFF]'
                                }`}
                              >
                                <div className="text-xs font-black">{ch.label}</div>
                                <div className="text-[11px] font-medium opacity-80 mt-0.5 leading-snug">{ch.sub}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {selectedGateway === 'google_play' && (
                        <div className="rounded-2xl bg-gradient-to-r from-[#D9FBE8] via-[#E6FDF5] to-[#E0F2FE] border border-teal-300 p-4 text-xs font-medium text-teal-950 leading-relaxed">
                          Billed securely through your Google Play account with instant plan unlock across all your synced devices.
                        </div>
                      )}

                      {/* CORAL & CHAMPAGNE HIGHLIGHTS STRIP */}
                      <div className="grid grid-cols-3 gap-2.5 text-[11px]">
                        <div className="rounded-xl bg-[#F3E8FF]/70 border border-purple-200 px-3 py-2.5 text-center">
                          <div className="font-black text-purple-950">Instant Access</div>
                          <div className="text-purple-800/80 font-medium mt-0.5">All subjects unlocked</div>
                        </div>
                        <div className="rounded-xl bg-[#D1FAE5]/65 border border-teal-200 px-3 py-2.5 text-center">
                          <div className="font-black text-teal-950">Zero Hidden Fees</div>
                          <div className="text-teal-800/80 font-medium mt-0.5">GST included in price</div>
                        </div>
                        <div className="rounded-xl bg-[#FFE4DE]/70 border border-rose-200 px-3 py-2.5 text-center">
                          <div className="font-black text-rose-950">Verified Receipt</div>
                          <div className="text-rose-800/80 font-medium mt-0.5">Saved to your profile</div>
                        </div>
                      </div>

                      {paymentError && (
                        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 flex items-start gap-2 text-xs font-semibold text-rose-800">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{paymentError}</span>
                        </div>
                      )}

                      <div className="pt-1 space-y-2.5">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={handlePayNow}
                          className={`w-full h-13 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-[0.985] disabled:opacity-60 ${activeGatewayMeta.buttonBg}`}
                        >
                          <Lock className="h-4 w-4 shrink-0" />
                          <span className="tabular-nums">
                            Pay {currencySymbol}{finalPrice} via {activeGatewayMeta.ctaName}
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0" />
                        </button>

                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 pt-1">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                            <span>256-bit SSL encrypted checkout</span>
                          </span>
                          <span>Instant activation after payment</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {!isDesktopMode && (
                    <>
                      {/* PREFERRED CHANNEL BAR FOR RAZORPAY / CASHFREE (MOBILE / TABLET) */}
                      {selectedGateway &&
                        (selectedGateway === 'razorpay' || selectedGateway === 'cashfree') && (
                          <div className="pt-0.5 space-y-1.5 rounded-2xl bg-[#FAF6FF] border border-purple-200/80 p-3">
                            <span className="text-[11px] font-bold text-[#3B0764] block">
                              Preferred method inside {selectedGateway === 'razorpay' ? 'Razorpay' : 'Cashfree'}
                            </span>
                            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EDE9FE]/70">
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
                                  className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                                    subChannel === ch.id
                                      ? 'bg-gradient-to-r from-[#6D28D9] to-[#2563EB] text-white shadow-xs'
                                      : 'text-indigo-950/75 hover:text-indigo-950'
                                  }`}
                                >
                                  {ch.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {/* GOOGLE PLAY BILLING NOTE */}
                      {selectedGateway === 'google_play' && (
                        <div className="rounded-xl bg-[#E6FAF4] border border-teal-200 p-3 text-xs font-medium text-teal-950 leading-relaxed">
                          Billed securely through your Google Play account with instant plan unlock.
                        </div>
                      )}

                      {/* ERROR FEEDBACK */}
                      {paymentError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs font-medium text-rose-800">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{paymentError}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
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
                <div className="h-14 w-14 rounded-2xl bg-[#EDE9FE] border border-purple-200 flex items-center justify-center mx-auto shadow-xs">
                  <Loader2 className="h-7 w-7 text-[#6D28D9] animate-spin" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-[#1E1B4B]">
                    Connecting to {activeGatewayMeta?.name || 'Payment Gateway'}
                  </h4>
                  <p className="text-xs font-medium text-slate-600">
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
                className="py-3 space-y-4 text-center max-w-lg mx-auto"
              >
                <div className="h-14 w-14 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 border border-teal-300 text-teal-700 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <div className="space-y-1">
                  <h4 className="text-lg font-black text-[#1E1B4B]">
                    Payment Successful
                  </h4>
                  <p className="text-xs font-medium text-slate-600">
                    {successDetails.planName} is now active on {activeApp.name}
                  </p>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-[#FFF9EB] via-[#FBF5FF] to-[#ECFBF6] border border-amber-300/80 p-4 text-xs space-y-2 text-left tabular-nums shadow-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Amount paid</span>
                    <span className="font-black text-[#1E1B4B]">
                      {currencySymbol}{successDetails.amount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Gateway</span>
                    <span className="font-bold text-indigo-950">
                      {successDetails.method}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Valid until</span>
                    <span className="font-bold text-teal-800">
                      {successDetails.expiryDate}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-amber-200/80">
                    <span className="text-slate-600">Reference</span>
                    <span className="font-mono text-[11px] text-slate-800 truncate max-w-[200px]">
                      {successDetails.paymentId}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* STICKY BOTTOM THUMB-ZONE ACTION BAR */}
        {(!isDesktopMode || step !== 'checkout') && (
          <div className="px-4 sm:px-6 pt-3 pb-4 sm:pb-5 border-t border-purple-200/80 bg-gradient-to-r from-[#F6ECFF] via-[#FFF7E6] to-[#E6FAF6] shrink-0 space-y-2">
            {step === 'checkout' && (
              <>
                {availableGateways.length > 0 && activeGatewayMeta ? (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handlePayNow}
                    className={`w-full h-12 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 ${activeGatewayMeta.buttonBg}`}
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
                    className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#6D28D9] to-[#2563EB] text-white font-black text-sm cursor-pointer"
                  >
                    Back to Plans
                  </button>
                )}

                <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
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
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#0F766E] to-[#059669] hover:brightness-105 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-[0.98]"
              >
                <span>Continue to App</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
