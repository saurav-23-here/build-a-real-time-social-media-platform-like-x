import React, { useEffect, useState } from 'react';
import { Check, Clock, CreditCard, FileText, ShieldAlert, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Subscriptions() {
  const { updateUser } = useAuth();
  const [plans, setPlans] = useState([]);
  const [currentPlan, setCurrentPlan] = useState('free');
  const [tweetsPostedCount, setTweetsPostedCount] = useState(0);
  const [paymentWindow, setPaymentWindow] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [gateway, setGateway] = useState('razorpay'); // 'razorpay' | 'stripe'
  const [processingPlan, setProcessingPlan] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadSubscriptionData = async () => {
    try {
      const { data } = await api.get('/subscriptions/plans');
      setPlans(data.plans || []);
      setCurrentPlan(data.currentPlan);
      setTweetsPostedCount(data.tweetsPostedCount);
      setPaymentWindow(data.paymentWindow);
      setInvoices(data.invoices || []);
    } catch (_err) {}
  };

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const handleSubscribe = async (plan) => {
    setError('');
    setMessage('');
    setProcessingPlan(plan.id);

    try {
      // Step 1: Create order (Server checks 10:00 AM - 11:00 AM IST window)
      const { data: orderData } = await api.post('/subscriptions/create-order', {
        planId: plan.id,
        gateway,
      });

      // Step 2: Complete checkout (Sandbox or Razorpay/Stripe confirmation)
      const { data: verifyData } = await api.post('/subscriptions/verify-payment', {
        planId: plan.id,
        gateway,
        orderId: orderData.orderId,
        paymentId: `pay_${gateway}_${Date.now()}`,
        sandbox: Boolean(orderData.sandbox),
      });

      setMessage(verifyData.message);
      setCurrentPlan(verifyData.user.subscriptionPlan);
      updateUser({
        subscriptionPlan: verifyData.user.subscriptionPlan,
        tweetLimit: verifyData.user.tweetLimit,
      });
      await loadSubscriptionData();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed.');
    } finally {
      setProcessingPlan('');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-xblue" />
          Subscription Plans &amp; Billing
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Upgrade your account to unlock higher tweet limits and receive instant email invoices.
        </p>
      </div>

      {/* IST Payment Window Banner (10:00 AM - 11:00 AM IST) */}
      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          paymentWindow?.allowed
            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
            : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <Clock className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs space-y-0.5">
            <div className="font-bold">
              Payment Window: 10:00 AM – 11:00 AM IST ({paymentWindow?.allowed ? 'OPEN NOW' : 'CLOSED'})
            </div>
            <div>Current Server IST Time: <strong>{paymentWindow?.currentIST || 'Checking...'}</strong></div>
          </div>
        </div>

        {/* Gateway Selector */}
        <div className="flex items-center gap-1.5 bg-black/60 p-1 rounded-full border border-xborder self-start">
          {['razorpay', 'stripe'].map((gw) => (
            <button
              key={gw}
              onClick={() => setGateway(gw)}
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase transition ${
                gateway === gw ? 'bg-xblue text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {gw}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/50 text-red-200 text-xs flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-emerald-200 text-xs">
          {message}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const isGold = plan.id === 'gold';
          return (
            <div
              key={plan.id}
              className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
                isGold
                  ? 'bg-gradient-to-br from-sky-950/60 to-xdark border-sky-500/50'
                  : 'bg-xdark border-xborder'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-white">{plan.name}</h2>
                  {isCurrent && (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                      Active Plan
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">₹{plan.priceINR}</span>
                  <span className="text-xs text-slate-400">/ month</span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-xblue shrink-0" />
                    <span>
                      {plan.tweetLimit === -1
                        ? 'Unlimited tweets per month'
                        : `Post up to ${plan.tweetLimit} tweet${plan.tweetLimit === 1 ? '' : 's'}`}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-xblue shrink-0" />
                    <span>Real-time feed &amp; audio tweet access</span>
                  </li>
                  {plan.priceINR > 0 && (
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-xblue shrink-0" />
                      <span>Automated PDF/HTML Email Invoice</span>
                    </li>
                  )}
                </ul>
              </div>

              {plan.priceINR === 0 ? (
                <div className="py-2.5 text-center rounded-full bg-white/5 text-xs text-slate-400 font-semibold">
                  Default Starter Tier ({tweetsPostedCount}/1 used)
                </div>
              ) : (
                <button
                  disabled={isCurrent || processingPlan === plan.id}
                  onClick={() => handleSubscribe(plan)}
                  className="w-full py-2.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 transition"
                >
                  <CreditCard className="w-4 h-4" />
                  {isCurrent
                    ? 'Current Plan'
                    : processingPlan === plan.id
                    ? 'Processing...'
                    : `Pay ₹${plan.priceINR} via ${gateway.toUpperCase()}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Billing & Invoices History */}
      <div className="bg-xdark border border-xborder rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-white">
          <FileText className="w-4 h-4 text-sky-400" />
          <span>Payment Invoices</span>
        </div>

        {invoices.length === 0 ? (
          <p className="text-xs text-slate-500">No subscription invoices yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-xborder">
                <tr>
                  <th className="py-2 pr-3">Invoice #</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Gateway</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-xborder text-slate-200">
                {invoices.map((inv) => (
                  <tr key={inv._id}>
                    <td className="py-2.5 pr-3 font-mono text-sky-400">{inv.invoiceNumber}</td>
                    <td className="py-2.5 pr-3 uppercase font-bold">{inv.plan}</td>
                    <td className="py-2.5 pr-3 text-emerald-400 font-semibold">₹{inv.amountINR}</td>
                    <td className="py-2.5 pr-3 uppercase">{inv.gateway}</td>
                    <td className="py-2.5 text-slate-400">{new Date(inv.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
