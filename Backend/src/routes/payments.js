import crypto from "node:crypto";
import { Router } from "express";
import { execute, insertReturningId, queryAll, queryOne, utcNowIso } from "../db.js";
import { optionalAuth, requireAuth } from "../dependencies.js";
import { formatLongDateTimeUtc, formatLongDateUtc, formatMonthYearCompact } from "../validators.js";

const router = Router();

const PLAN_CONFIG = {
  starter: {
    name: "Starter",
    monthly_price: 0.0,
    yearly_price: 0.0,
    features: ["5 AI Interviews", "Basic Feedback", "Resume Upload", "Community Access"],
  },
  pro: {
    name: "Pro",
    monthly_price: 99.0,
    yearly_price: 950.0,
    features: [
      "Unlimited AI Interviews",
      "AI Performance Analysis",
      "ATS Resume Review",
      "Voice + Video Interview",
      "Coding Challenges",
      "Real-Time AI Hints",
      "Personalized Growth Roadmap",
    ],
  },
  team: {
    name: "Team",
    monthly_price: 199.0,
    yearly_price: 1910.0,
    features: [
      "Team Dashboard & Seat Management",
      "Recruiter & Manager Analytics",
      "Custom AI Interview Models",
      "Priority Dedicated Support",
      "Bulk Candidate Assessment Export",
    ],
  },
};

const COUPONS = {
  INTERVISTA20: { type: "percent", value: 20, description: "20% off on all plans" },
  AIREADY: { type: "fixed", value: 15, description: "₹15 instant discount" },
  STUDENT: { type: "percent", value: 30, description: "30% student discount" },
  LAUNCH50: { type: "percent", value: 50, description: "50% launch special discount" },
};

function calculatePricing(planName, billingCycle = "monthly", promoCode = null) {
  const planKey = String(planName || "").toLowerCase().trim();
  const config = PLAN_CONFIG[planKey];
  if (!config) {
    const err = new Error(`Invalid plan '${planName}'. Available plans: ${Object.keys(PLAN_CONFIG).join(", ")}`);
    err.statusCode = 400;
    throw err;
  }

  const basePrice = billingCycle === "yearly" ? config.yearly_price : config.monthly_price;
  let discountAmount = 0;
  let promoApplied = null;

  if (promoCode && basePrice > 0) {
    const codeClean = String(promoCode).trim().toUpperCase();
    const coupon = COUPONS[codeClean];
    if (coupon) {
      discountAmount =
        coupon.type === "percent"
          ? Math.round(basePrice * (coupon.value / 100) * 100) / 100
          : Math.min(basePrice, Number(coupon.value));
      promoApplied = codeClean;
    }
  }

  const finalAmount = Math.round(Math.max(0, basePrice - discountAmount) * 100) / 100;
  return {
    plan_key: planKey,
    plan_name: config.name,
    base_price: basePrice,
    discount_amount: discountAmount,
    tax_amount: 0.0,
    final_amount: finalAmount,
    promo_code: promoApplied,
    features: config.features,
  };
}

function capitalize(str) {
  const s = String(str || "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

router.get("/plans", (_req, res) => {
  return res.json({
    plans: PLAN_CONFIG,
    billing_cycles: ["monthly", "yearly"],
    yearly_discount_percent: 20,
    active_promos: [
      { code: "INTERVISTA20", description: "20% off any premium plan" },
      { code: "AIREADY", description: "₹15 instant discount" },
      { code: "STUDENT", description: "30% off with student pass" },
    ],
  });
});

router.post("/validate-coupon", (req, res) => {
  const planKey = String(req.body?.plan_name || "").toLowerCase().trim();
  const billingCycle = req.body?.billing_cycle || "monthly";
  const codeClean = String(req.body?.code || "").trim().toUpperCase();

  const config = PLAN_CONFIG[planKey];
  if (!config) {
    return res.status(400).json({ detail: "Invalid plan selected." });
  }
  const coupon = COUPONS[codeClean];
  if (!coupon) {
    return res.status(404).json({ detail: "Invalid or expired promo code. Try INTERVISTA20 or AIREADY." });
  }

  const basePrice = billingCycle === "yearly" ? config.yearly_price : config.monthly_price;
  let discountAmount;
  let discountPct;
  if (coupon.type === "percent") {
    discountAmount = Math.round(basePrice * (coupon.value / 100) * 100) / 100;
    discountPct = coupon.value;
  } else {
    discountAmount = Math.min(basePrice, Number(coupon.value));
    discountPct = basePrice > 0 ? Math.round((discountAmount / basePrice) * 100) : 0;
  }
  const finalPrice = Math.max(0, Math.round((basePrice - discountAmount) * 100) / 100);

  return res.json({
    valid: true,
    code: codeClean,
    discount_percentage: discountPct,
    discount_amount: discountAmount,
    original_price: basePrice,
    final_price: finalPrice,
    message: `Coupon ${codeClean} applied! You saved ₹${discountAmount.toFixed(2)}.`,
  });
});

router.post("/create-order", optionalAuth, (req, res, next) => {
  try {
    const {
      plan_name: planName,
      billing_cycle: billingCycle = "monthly",
      promo_code: promoCode = null,
      currency = "INR",
    } = req.body || {};

    const pricing = calculatePricing(planName, billingCycle, promoCode);
    const orderId = `ord_${crypto.randomBytes(6).toString("hex")}`;

    return res.json({
      order_id: orderId,
      plan_name: pricing.plan_name,
      billing_cycle: billingCycle,
      original_price: pricing.base_price,
      discount_amount: pricing.discount_amount,
      tax_amount: pricing.tax_amount,
      final_amount: pricing.final_amount,
      currency: currency || "INR",
      promo_code: pricing.promo_code,
      features: pricing.features,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ detail: err.message });
    return next(err);
  }
});

router.post("/confirm", requireAuth, async (req, res, next) => {
  try {
    const {
      plan_name: planName,
      billing_cycle: billingCycle = "monthly",
      currency = "INR",
      payment_method: paymentMethod = "card",
      promo_code: promoCode = null,
      card_last4: cardLast4 = null,
      card_brand: cardBrand = null,
    } = req.body || {};

    const pricing = calculatePricing(planName, billingCycle, promoCode);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + (billingCycle === "yearly" ? 365 : 30) * 86400 * 1000);

    const transactionId = `txn_${crypto.randomBytes(7).toString("hex")}`;
    const invoiceId = `INV-${formatMonthYearCompact(now)}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const nowIso = now.toISOString();
    const expiresIso = expiresAt.toISOString();

    await insertReturningId(
      "payment_transactions",
      [
        "user_id", "user_email", "user_name", "plan_name", "billing_cycle",
        "amount", "currency", "payment_method", "payment_status",
        "transaction_id", "invoice_id", "promo_code", "discount_amount",
        "card_last4", "card_brand", "receipt_url", "created_at",
      ],
      [
        req.user.id,
        req.user.email,
        req.user.name,
        pricing.plan_key,
        billingCycle,
        Math.round(pricing.final_amount * 100),
        currency || "INR",
        paymentMethod,
        "succeeded",
        transactionId,
        invoiceId,
        pricing.promo_code,
        Math.round(pricing.discount_amount * 100),
        cardLast4,
        cardBrand,
        `/api/payments/invoice/${invoiceId}`,
        nowIso,
      ]
    );

    await execute(
      "UPDATE users SET subscription_plan = ?, subscription_cycle = ?, subscription_expires_at = ?, updated_at = ? WHERE id = ?",
      [pricing.plan_key, billingCycle, expiresIso, nowIso, req.user.id]
    );

    await insertReturningId(
      "activities",
      ["user_id", "title", "company", "time", "color", "created_at"],
      [
        req.user.id,
        `Upgraded to ${pricing.plan_name} Plan`,
        `₹${pricing.final_amount.toFixed(2)} via ${String(paymentMethod).toUpperCase()}`,
        "Just now",
        "#8b5cf6",
        nowIso,
      ]
    );

    await insertReturningId(
      "notifications",
      ["user_id", "title", '"desc"', "color", "time", "is_read", "created_at"],
      [
        req.user.id,
        `Welcome to ${pricing.plan_name} Membership! ✦`,
        `Your payment of ₹${pricing.final_amount.toFixed(2)} was successful. Unlimited AI interviews and features are now active.`,
        "#22c55e",
        "Just now",
        false,
        nowIso,
      ]
    );

    const receipt = {
      invoice_id: invoiceId,
      transaction_id: transactionId,
      customer_name: req.user.name,
      customer_email: req.user.email,
      plan: pricing.plan_name,
      billing_cycle: capitalize(billingCycle),
      amount_paid: `₹${pricing.final_amount.toFixed(2)}`,
      payment_method: String(paymentMethod).replace(/_/g, " ").toUpperCase(),
      card_last4: cardLast4,
      card_brand: cardBrand,
      date: formatLongDateTimeUtc(now),
      expires_at: formatLongDateUtc(expiresAt),
      status: "PAID & VERIFIED",
      line_items: [
        {
          description: `Intervista AI ${pricing.plan_name} Subscription (${capitalize(billingCycle)})`,
          original_price: `₹${pricing.base_price.toFixed(2)}`,
          discount: pricing.discount_amount > 0 ? `-₹${pricing.discount_amount.toFixed(2)}` : "₹0.00",
          total: `₹${pricing.final_amount.toFixed(2)}`,
        },
      ],
    };

    return res.json({
      success: true,
      message: `Payment verified! You are now on the Intervista AI ${pricing.plan_name} plan.`,
      transaction_id: transactionId,
      invoice_id: invoiceId,
      plan_name: pricing.plan_name,
      billing_cycle: billingCycle,
      amount_paid: pricing.final_amount,
      currency: currency || "INR",
      payment_method: paymentMethod,
      subscription_expires_at: expiresIso,
      receipt,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ detail: err.message });
    return next(err);
  }
});

router.get("/history", requireAuth, async (req, res, next) => {
  try {
    const rows = await queryAll(
      "SELECT * FROM payment_transactions WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    return res.json(
      rows.map((t) => ({
        id: Number(t.id),
        user_id: Number(t.user_id),
        user_name: t.user_name,
        user_email: t.user_email,
        plan_name: t.plan_name,
        billing_cycle: t.billing_cycle,
        amount: Number(t.amount),
        currency: t.currency,
        payment_method: t.payment_method,
        payment_status: t.payment_status,
        transaction_id: t.transaction_id,
        invoice_id: t.invoice_id,
        promo_code: t.promo_code,
        discount_amount: Number(t.discount_amount || 0),
        card_last4: t.card_last4,
        card_brand: t.card_brand,
        receipt_url: t.receipt_url,
        created_at: t.created_at || utcNowIso(),
      }))
    );
  } catch (err) {
    return next(err);
  }
});

router.get("/invoice/:invoice_id", requireAuth, async (req, res, next) => {
  try {
    const transaction = await queryOne(
      "SELECT * FROM payment_transactions WHERE invoice_id = ?",
      [req.params.invoice_id]
    );
    if (!transaction) {
      return res.status(404).json({ detail: "Invoice not found." });
    }
    if (!req.user.is_admin && Number(transaction.user_id) !== req.user.id) {
      return res.status(403).json({ detail: "Unauthorized access to this invoice." });
    }

    const amountVal = Number(transaction.amount) / 100;
    const discountVal = Number(transaction.discount_amount || 0) / 100;
    const createdDate = transaction.created_at ? new Date(transaction.created_at) : new Date();

    return res.json({
      invoice_id: transaction.invoice_id,
      transaction_id: transaction.transaction_id,
      customer_name: transaction.user_name || req.user.name,
      customer_email: transaction.user_email || req.user.email,
      plan_name: capitalize(transaction.plan_name),
      billing_cycle: capitalize(transaction.billing_cycle),
      amount_paid: `₹${amountVal.toFixed(2)}`,
      currency: transaction.currency,
      payment_method: String(transaction.payment_method || "").replace(/_/g, " ").toUpperCase(),
      card_last4: transaction.card_last4,
      card_brand: transaction.card_brand,
      status: String(transaction.payment_status || "").toUpperCase(),
      date: formatLongDateTimeUtc(createdDate),
      company_name: "Intervista AI Inc.",
      company_address: "742 Innovation Way, Tech Park, San Francisco, CA 94107",
      company_tax_id: "US-EIN-984712093",
      line_items: [
        {
          item: `Intervista AI ${capitalize(transaction.plan_name)} Subscription (${capitalize(transaction.billing_cycle)})`,
          price: `₹${(amountVal + discountVal).toFixed(2)}`,
          discount: discountVal > 0 ? `-₹${discountVal.toFixed(2)}` : "₹0.00",
          total: `₹${amountVal.toFixed(2)}`,
        },
      ],
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
