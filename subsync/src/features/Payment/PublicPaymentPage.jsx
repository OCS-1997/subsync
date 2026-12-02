import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  AlertCircle,
  Building2,
  Lock,
  ArrowRight,
  Download,
  FileText,
  Mail
} from 'lucide-react';
import Hamster from '@/components/animations/Hamster.jsx';
import { dynaura, toast } from '@/utils/toast';
import { downloadPaymentReceiptPdf } from './receiptPdf';

const API_BASE = import.meta.env.VITE_API_URL || 'https://ocs365.in/api';

/**
 * Dynamically loads the Razorpay checkout.js script
 */
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function BrandLogo({ companyName, logoUrl, className = '' }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div className={`w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0 ${className}`}>
        <Building2 className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div className={`h-10 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-sm flex items-center justify-center shrink-0 ${className}`}>
      <img
        src={logoUrl || '/logo.png'}
        alt={companyName || 'OCS'}
        onError={() => setImgError(true)}
        className="h-7 w-auto object-contain"
      />
    </div>
  );
}

export default function PublicPaymentPage() {
  const { token } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [paying, setPaying] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(null);

  // Fetch checkout details on mount
  useEffect(() => {
    async function fetchCheckoutDetails() {
      if (!token) {
        setError('Please open the payment link sent to your email to view and pay your invoice.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/public/pay/details/${token}`);
        if (res.data?.success) {
          setData(res.data.data);
          // Check if already paid
          if (
            res.data.data.is_paid ||
            res.data.data.cycle?.status === 'paid' ||
            res.data.data.subscription?.payment_status === 'paid' ||
            res.data.data.subscription?.status === 'renewed'
          ) {
            setPaymentSuccess({
              message: 'This subscription has already been renewed.',
              payment_id: res.data.data.payment_id || 'Captured',
              paid_at: res.data.data.paid_at,
              payment_method: res.data.data.payment_method,
              new_end_date: res.data.data.subscription?.end_date,
              alreadyPaid: true
            });
          }
        } else {
          const errMsg = res.data?.error || 'Unable to load payment details.';
          setError(errMsg);
          toast.error(errMsg);
        }
      } catch (err) {
        const errMsg = err.response?.data?.error || err.message || 'This renewal link is invalid or has expired.';
        setError(errMsg);
        toast.error(errMsg);
      } finally {
        setLoading(false);
      }
    }

    fetchCheckoutDetails();
  }, [token]);

  // Handle Pay with Razorpay
  const handlePayNow = async () => {
    if (!data) return;

    setPaying(true);
    dynaura.info({
      id: 'rzp-init',
      title: 'Connecting to Gateway',
      description: 'Opening Razorpay secure checkout...',
      duration: 2000
    });

    const resLoaded = await loadRazorpayScript();
    if (!resLoaded) {
      dynaura.dismiss('rzp-init');
      toast.error('Payment gateway failed to load. Please check your internet connection.');
      setPaying(false);
      return;
    }

    const {
      razorpay_key_id,
      order_id,
      amount_in_paise,
      currency,
      subscription,
      customer,
      cycle,
      company
    } = data;

    const logoFullUrl = company?.logo_url?.startsWith('http')
      ? company.logo_url
      : `${window.location.origin}${company?.logo_url || '/logo.png'}`;

    const options = {
      key: razorpay_key_id,
      amount: amount_in_paise,
      currency: currency || 'INR',
      name: company?.name || 'Online Consultancy Services',
      description: `Renewal for ${subscription?.domain_name || subscription?.sub_id}`,
      image: logoFullUrl,
      order_id: order_id,
      handler: async function (response) {
        try {
          setPaying(true);
          dynaura.info({
            id: 'verify-payment',
            title: 'Verifying Payment',
            description: 'Confirming transaction and renewing subscription...',
            duration: null
          });

          const verifyRes = await axios.post(`${API_BASE}/public/pay/verify`, {
            token,
            cycle_id: cycle?.cycle_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            payment_method: response.razorpay_payment_method || 'razorpay'
          });

          dynaura.dismiss('verify-payment');

          if (verifyRes.data?.success) {
            dynaura.success({
              title: 'Payment Successful',
              description: 'Your subscription has been renewed successfully.',
              confetti: true,
              duration: 4000
            });

            setPaymentSuccess({
              message: 'Payment received successfully. Your subscription has been renewed.',
              payment_id: response.razorpay_payment_id,
              paid_at: new Date().toISOString(),
              payment_method: response.razorpay_payment_method || 'Razorpay',
              new_end_date: verifyRes.data.new_end_date
            });
          } else {
            toast.error(verifyRes.data?.error || 'Payment verification encountered an issue. Please contact support.');
          }
        } catch (vErr) {
          dynaura.dismiss('verify-payment');
          console.error('Verification error:', vErr);
          toast.error(vErr.response?.data?.error || 'Payment verification failed. Please contact support.');
        } finally {
          setPaying(false);
        }
      },
      prefill: {
        name: customer?.display_name || '',
        email: customer?.email || '',
        contact: customer?.phone || ''
      },
      notes: {
        sub_id: subscription?.sub_id,
        cycle_id: cycle?.cycle_id
      },
      theme: {
        color: '#1d4ed8'
      },
      modal: {
        ondismiss: function () {
          setPaying(false);
          toast.warning('Payment was cancelled or closed.');
        }
      }
    };

    try {
      const paymentObject = new window.Razorpay(options);
      paymentObject.open();
    } catch (openErr) {
      console.error('Razorpay open error:', openErr);
      toast.error('Unable to initiate checkout. Please try again.');
      setPaying(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const formatCurrency = (val) =>
    `₹${parseFloat(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // 1. Loading State: Centered Hamster Animation Only
  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Hamster />
      </div>
    );
  }

  // 2. Error State
  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 text-center shadow-sm">
          <div className="flex justify-center mb-6">
            <BrandLogo companyName="Online Consultancy Services" logoUrl="/logo.png" />
          </div>
          <div className="w-12 h-12 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Link Unavailable
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
            {error}
          </p>
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
            For assistance, please email{' '}
            <a href="mailto:support@ocsindia.net" className="text-blue-600 dark:text-blue-400 font-medium hover:underline">
              support@ocsindia.net
            </a>
          </div>
        </div>
      </div>
    );
  }

  const {
    subscription,
    customer,
    items,
    company,
    amount,
    convenience_fee = 0,
    convenience_fee_percent = 0
  } = data || {};

  // 3. Success / Already Paid State with Receipt Scroll-Unroll Motion & Clean Print Invoice
  if (paymentSuccess) {
    return (
      <>
        <style>{`
          @media print {
            @page { size: A4; margin: 14mm; }
            html, body {
              background: #ffffff !important;
              color: #0f172a !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}</style>

        {/* On-Screen Animated Receipt (Hidden when printing) */}
        <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 print:hidden">
          <div className="w-full max-w-md sm:max-w-lg">
            {/* Receipt Printer Slot Bar */}
            <div className="mx-auto w-[92%] h-3 rounded-full bg-slate-800 dark:bg-slate-800 shadow-inner border border-slate-700/60 relative z-10" />

            {/* Unrolling Receipt Paper */}
            <div className="overflow-hidden -mt-1.5 px-2 sm:px-3 pb-4">
              <motion.div
                initial={{ opacity: 0, y: -32, scaleY: 0.88 }}
                animate={{ opacity: 1, y: 0, scaleY: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 24, mass: 0.9 }}
                style={{ transformOrigin: 'top center' }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-b-2xl shadow-xl shadow-slate-900/5 dark:shadow-black/40 p-5 sm:p-8"
              >
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.28 }}
                  className="text-center"
                >
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <BrandLogo companyName={company?.name} logoUrl={company?.logo_url} />
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Paid
                    </span>
                  </div>

                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Total Paid
                  </p>
                  <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums mt-1 mb-2">
                    {formatCurrency(amount)}
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mb-6">
                    {paymentSuccess.message}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.24, duration: 0.28 }}
                  className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-4 text-left text-xs sm:text-sm space-y-2.5 mb-6 border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex justify-between items-center gap-3 text-slate-600 dark:text-slate-400">
                    <span className="text-xs shrink-0">Service / Domain</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 text-right truncate">
                      {subscription?.domain_name || 'Service'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-3 text-slate-600 dark:text-slate-400">
                    <span className="text-xs shrink-0">Billed To</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200 text-right truncate">
                      {customer?.display_name || 'Customer'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-3 text-slate-600 dark:text-slate-400">
                    <span className="text-xs shrink-0">Reference ID</span>
                    <span className="font-mono text-xs text-slate-900 dark:text-slate-100 text-right break-all">
                      {paymentSuccess.payment_id}
                    </span>
                  </div>
                  {paymentSuccess.new_end_date && (
                    <div className="flex justify-between items-center gap-3 text-slate-600 dark:text-slate-400">
                      <span className="text-xs shrink-0">Valid Until</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatDate(paymentSuccess.new_end_date)}
                      </span>
                    </div>
                  )}
                  {parseFloat(convenience_fee) > 0 && (
                    <div className="flex justify-between items-center gap-3 text-slate-600 dark:text-slate-400">
                      <span className="text-xs shrink-0">Gateway Fee</span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrency(convenience_fee)}
                      </span>
                    </div>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.32, duration: 0.25 }}
                >
                  <button
                    onClick={async () => {
                      try {
                        setDownloadingPdf(true);
                        await downloadPaymentReceiptPdf({
                          company,
                          customer,
                          subscription,
                          items,
                          paymentSuccess,
                          amount,
                          convenienceFee: convenience_fee,
                          convenienceFeePercent: convenience_fee_percent
                        });
                        toast.success('Receipt PDF downloaded');
                      } catch (err) {
                        console.error('Receipt PDF error:', err);
                        toast.error('Failed to generate receipt PDF');
                      } finally {
                        setDownloadingPdf(false);
                      }
                    }}
                    disabled={downloadingPdf}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-75 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingPdf ? 'Generating Receipt...' : 'Download Receipt (PDF)'}</span>
                  </button>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Dedicated Print-Only Formal Invoice (Visible only during print / PDF save) */}
        <div className="hidden print:block bg-white text-slate-900 font-sans max-w-[780px] mx-auto">
          {/* Top Accent Strip */}
          <div className="h-1.5 w-full bg-blue-600 rounded-t mb-6" />

          {/* Invoice Header */}
          <div className="flex items-start justify-between pb-6 mb-6 border-b border-slate-200">
            <div className="flex items-center gap-3.5">
              <img
                src={company?.logo_url || '/logo.png'}
                alt={company?.name || 'OCS'}
                className="h-11 w-auto object-contain"
              />
              <div>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">
                  {company?.name || 'Online Consultancy Services'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">{company?.support_email || 'support@ocsindia.net'}</p>
                {company?.support_phone && (
                  <p className="text-xs text-slate-500">{company.support_phone}</p>
                )}
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">
                Payment Receipt
              </div>
              <div className="inline-block px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-600 text-emerald-700 font-bold text-[11px] uppercase tracking-wider mb-2">
                PAID
              </div>
              <p className="text-xs text-slate-600">
                Ref: <span className="font-mono font-semibold text-slate-900">{paymentSuccess.payment_id}</span>
              </p>
              <p className="text-xs text-slate-600">
                Date: <span className="font-medium text-slate-900">{formatDate(paymentSuccess.paid_at || new Date())}</span>
              </p>
            </div>
          </div>

          {/* Customer & Subscription Grid */}
          <div className="grid grid-cols-2 gap-5 mb-7 text-xs">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Billed To</p>
              <p className="text-sm font-bold text-slate-900">{customer?.display_name || 'Customer'}</p>
              {customer?.email && <p className="text-slate-600 mt-0.5">{customer.email}</p>}
              {customer?.phone && <p className="text-slate-600">{customer.phone}</p>}
              {customer?.gstin && <p className="font-mono text-slate-700 mt-1">GSTIN: {customer.gstin}</p>}
            </div>

            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Subscription Details</p>
              <p className="text-sm font-bold text-slate-900">{subscription?.domain_name || 'Subscription Renewal'}</p>
              <p className="text-slate-600 mt-0.5">
                Subscription ID: <span className="font-mono text-slate-800">{subscription?.sub_id}</span>
              </p>
              {paymentSuccess.new_end_date && (
                <p className="text-slate-600">
                  Valid Until: <span className="font-semibold text-slate-900">{formatDate(paymentSuccess.new_end_date)}</span>
                </p>
              )}
              {paymentSuccess.payment_method && (
                <p className="text-slate-600 uppercase">Method: {paymentSuccess.payment_method}</p>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden mb-7">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                  <th className="py-2.5 px-3.5 font-bold">Service Description</th>
                  <th className="py-2.5 px-3 font-bold text-center w-16">Qty</th>
                  <th className="py-2.5 px-3 font-bold text-right w-24">Rate</th>
                  <th className="py-2.5 px-3 font-bold text-right w-20">Tax %</th>
                  <th className="py-2.5 px-3.5 font-bold text-right w-28">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items && items.length > 0 ? (
                  items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                      <td className="py-3 px-3.5 font-medium text-slate-900">{item.service_name || 'Service Item'}</td>
                      <td className="py-3 px-3 text-center text-slate-700 tabular-nums">{parseFloat(item.quantity || 1).toFixed(0)}</td>
                      <td className="py-3 px-3 text-right text-slate-700 tabular-nums">{formatCurrency(item.rate)}</td>
                      <td className="py-3 px-3 text-right text-slate-700 tabular-nums">{parseFloat(item.tax_percent || 0).toFixed(2)}%</td>
                      <td className="py-3 px-3.5 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(item.amount)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="py-4 text-center text-slate-400">Subscription Renewal</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex justify-end mb-10 break-inside-avoid">
            <div className="w-72 border border-slate-200 rounded-lg overflow-hidden text-xs">
              <div className="p-3.5 space-y-2 bg-white">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-900 tabular-nums">{formatCurrency(subscription?.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST / Tax</span>
                  <span className="font-medium text-slate-900 tabular-nums">{formatCurrency(subscription?.tax_total)}</span>
                </div>
                {parseFloat(convenience_fee) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Convenience Fee ({convenience_fee_percent}%)</span>
                    <span className="font-medium text-slate-900 tabular-nums">{formatCurrency(convenience_fee)}</span>
                  </div>
                )}
              </div>
              <div className="flex justify-between items-center px-3.5 py-3 bg-slate-900 text-white text-sm font-bold">
                <span>Total Paid</span>
                <span className="tabular-nums">{formatCurrency(amount)}</span>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 text-center text-[11px] text-slate-500">
            <p>This is a computer-generated payment receipt and requires no physical signature.</p>
            <p className="mt-1">© {new Date().getFullYear()} {company?.name || 'Online Consultancy Services'}.</p>
          </div>
        </div>
      </>
    );
  }

  // 4. Main Executive Checkout UI
  const { cycle } = data || {};

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased py-6 sm:py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        {/* Clean Brand Navbar with OCS Logo */}
        <header className="flex items-center justify-between pb-6 mb-8 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo companyName={company?.name} logoUrl={company?.logo_url} />
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white block truncate">
                {company?.name || 'Online Consultancy Services'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Billing & Invoice
              </span>
            </div>
          </div>

          <a
            href={`mailto:${company?.support_email || 'support@ocsindia.net'}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors shrink-0"
          >
            <Mail className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{company?.support_email || 'support@ocsindia.net'}</span>
            <span className="sm:hidden">Help</span>
          </a>
        </header>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Invoice Details & Items */}
          <div className="lg:col-span-7 space-y-6">
            {/* Title & Metadata Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white break-words">
                  {subscription?.domain_name || 'Subscription Renewal'}
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
                  Renewal Due
                </span>
              </div>

              {/* Grid of Key Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 uppercase tracking-wider text-[10px] font-semibold block mb-1">
                    Billed To
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                    {customer?.display_name || 'Customer'}
                  </p>
                  {customer?.email && (
                    <p className="text-slate-500 truncate mt-0.5">{customer.email}</p>
                  )}
                  {customer?.gstin && (
                    <p className="font-mono text-slate-500 text-[11px] mt-1">GSTIN: {customer.gstin}</p>
                  )}
                </div>

                <div>
                  <span className="text-slate-400 uppercase tracking-wider text-[10px] font-semibold block mb-1">
                    Validity Period
                  </span>
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    Due: <span className="font-semibold text-slate-900 dark:text-slate-100">{formatDate(cycle?.due_date || subscription?.end_date)}</span>
                  </p>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Expiry: {formatDate(subscription?.end_date)}
                  </p>
                </div>
              </div>
            </div>

            {/* Line Items Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Line Items
              </h2>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {items && items.length > 0 ? (
                  items.map((item, idx) => (
                    <div key={idx} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                          {item.service_name || 'Service Item'}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Qty: {parseFloat(item.quantity || 1).toFixed(0)} • Rate: ₹{parseFloat(item.rate || 0).toLocaleString('en-IN')}
                          {parseFloat(item.tax_percent || 0) > 0 && ` • Tax: ${item.tax_percent}%`}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-4 text-center text-sm text-slate-400">
                    No line items listed
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Summary & Checkout Button */}
          <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
              <h2 className="font-bold uppercase tracking-wider text-[11px] text-slate-400 mb-4">
                Payment Summary
              </h2>

              <div className="space-y-3 text-sm pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(subscription?.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>GST / Tax</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(subscription?.tax_total)}
                  </span>
                </div>

                {parseFloat(convenience_fee) > 0 && (
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Gateway Convenience Fee ({convenience_fee_percent}%)</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatCurrency(convenience_fee)}
                    </span>
                  </div>
                )}
              </div>

              {/* Total Amount */}
              <div className="pt-4 pb-6 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Total Payable
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
                  {formatCurrency(amount)}
                </span>
              </div>

              {/* Primary Action Button */}
              <button
                onClick={handlePayNow}
                disabled={paying}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-75 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                {paying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Launching Payment...</span>
                  </>
                ) : (
                  <>
                    <span>Pay {formatCurrency(amount)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Payment Methods & Security */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Secured by Razorpay • UPI, Cards & NetBanking</span>
                </div>
              </div>
            </div>

            <p className="text-center text-[11px] text-slate-400">
              © {new Date().getFullYear()} {company?.name || 'Online Consultancy Services'}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
