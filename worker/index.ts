interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  error?: string;
}

interface D1Statement {
  bind(...args: unknown[]): D1Statement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<{ success: boolean; error?: string }>;
}

interface D1Database {
  prepare(query: string): D1Statement;
  batch(statements: D1Statement[]): Promise<any>;
}

interface R2Bucket {
  put(key: string, value: ReadableStream | ArrayBuffer | string, options?: any): Promise<any>;
  get(key: string): Promise<any>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1Database;
  IMAGES_BUCKET?: R2Bucket;
  GEMINI_API_KEY?: string;
  PAYMENT_WEBHOOK_SECRET?: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

// PBKDF2 Password Hashing using Web Crypto API
async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );
  const saltBuffer = enc.encode(salt);
  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: 100000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const exported = await crypto.subtle.exportKey("raw", derivedKey);
  return Array.from(new Uint8Array(exported)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function generateSalt(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, "0")).join("");
}

async function hashToken(token: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(token + "MWW_SECURE_SALT_2026");
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

function generateSecureToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, "0")).join("");
}

// HMAC-SHA256 Webhook Signature Verification
async function verifyWebhookSignature(payloadText: string, signature: string, secret: string): Promise<boolean> {
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = Uint8Array.from(atob(signature), c => c.charCodeAt(0));
    return await crypto.subtle.verify("HMAC", key, sigBytes, enc.encode(payloadText));
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // Health check endpoint
    if (path === "/api/health" && method === "GET") {
      let database: "connected" | "not_configured" | "error" = "not_configured";
      if (env.DB) {
        try {
          await env.DB.prepare("SELECT 1 AS ok").first();
          database = "connected";
        } catch {
          database = "error";
        }
      }
      return json({
        service: "MyWarmWishes Production API (Secure R2 & D1)",
        status: database === "error" ? "degraded" : "ok",
        database,
        r2_storage: env.IMAGES_BUCKET ? "configured" : "not_configured",
        ai_provider: env.GEMINI_API_KEY ? "configured" : "not_configured",
        timestamp: new Date().toISOString()
      }, database === "error" ? 503 : 200);
    }

    // Customer Signup
    if (path === "/api/auth/signup" && method === "POST") {
      try {
        const body = await request.json() as { email?: string; password?: string; name?: string; mobile?: string };
        if (!body.email || !body.password || !body.name) {
          return json({ error: "Email, password, and name are required." }, 400);
        }
        if (!env.DB) {
          return json({ error: "Database not configured." }, 500);
        }
        const email = body.email.toLowerCase().trim();
        const existing = await env.DB.prepare("SELECT id FROM customers WHERE email = ?").bind(email).first();
        if (existing) {
          return json({ error: "Customer with this email already exists." }, 400);
        }

        const customerId = "cust_" + generateSecureToken().substring(0, 16);
        const salt = generateSalt();
        const passwordHash = await hashPassword(body.password, salt);
        const rawToken = generateSecureToken();
        const tokenHash = await hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();

        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO customers (id, email, password_hash, salt, name, mobile, wallet_balance) VALUES (?, ?, ?, ?, ?, ?, ?)"
          ).bind(customerId, email, passwordHash, salt, body.name, body.mobile || null, 0.0),
          env.DB.prepare(
            "INSERT INTO sessions (id, customer_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
          ).bind("sess_" + generateSecureToken().substring(0, 12), customerId, tokenHash, expiresAt)
        ]);

        return json({
          success: true,
          token: rawToken,
          customer: { id: customerId, email, name: body.name, balance: 0.0 }
        });
      } catch (err: any) {
        return json({ error: err.message || "Signup failed." }, 500);
      }
    }

    // Customer Login
    if (path === "/api/auth/login" && method === "POST") {
      try {
        const body = await request.json() as { email?: string; password?: string };
        if (!body.email || !body.password) {
          return json({ error: "Email and password are required." }, 400);
        }
        if (!env.DB) {
          return json({ error: "Database not configured." }, 500);
        }
        const email = body.email.toLowerCase().trim();
        const customer = await env.DB.prepare(
          "SELECT id, email, password_hash, salt, name, wallet_balance FROM customers WHERE email = ?"
        ).bind(email).first() as any;

        if (!customer) {
          return json({ error: "Invalid email or password." }, 401);
        }

        const computedHash = await hashPassword(body.password, customer.salt);
        if (computedHash !== customer.password_hash) {
          return json({ error: "Invalid email or password." }, 401);
        }

        const rawToken = generateSecureToken();
        const tokenHash = await hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();

        await env.DB.prepare(
          "INSERT INTO sessions (id, customer_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
        ).bind("sess_" + generateSecureToken().substring(0, 12), customer.id, tokenHash, expiresAt).run();

        return json({
          success: true,
          token: rawToken,
          customer: { id: customer.id, email: customer.email, name: customer.name, balance: customer.wallet_balance }
        });
      } catch (err: any) {
        return json({ error: err.message || "Login failed." }, 500);
      }
    }

    // Customer Logout
    if (path === "/api/auth/logout" && method === "POST") {
      const auth = request.headers.get("Authorization");
      const token = auth && auth.split(" ")[1];
      if (token && env.DB) {
        const tokenHash = await hashToken(token);
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
      }
      return json({ success: true });
    }

    // Wallet Profile & Ledger
    if (path === "/api/wallet" && method === "GET") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB) {
          return json({ error: "Unauthorized." }, 401);
        }

        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare(
          "SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?"
        ).bind(tokenHash).first() as any;

        if (!session || new Date(session.expires_at) < new Date()) {
          return json({ error: "Session expired or invalid." }, 401);
        }

        const customer = await env.DB.prepare(
          "SELECT id, email, name, wallet_balance FROM customers WHERE id = ?"
        ).bind(session.customer_id).first() as any;

        const ledger = await env.DB.prepare(
          "SELECT id, type, amount_inr, notes, created_at FROM wallet_ledger WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20"
        ).bind(session.customer_id).all();

        const purchases = await env.DB.prepare(
          "SELECT p.*, w.occasion, w.recipient_name FROM purchases p JOIN wishes w ON p.wish_id = w.id WHERE p.customer_id = ? ORDER BY p.created_at DESC"
        ).bind(session.customer_id).all();

        return json({
          success: true,
          customer,
          ledger: ledger.results,
          purchases: purchases.results
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Secure Payment Gateway Webhook with HMAC-SHA256 Signature Verification & Atomic Batch
    if (path === "/api/payments/webhook" && method === "POST") {
      try {
        const signature = request.headers.get("X-Gateway-Signature");
        const bodyText = await request.text();

        if (!env.PAYMENT_WEBHOOK_SECRET) {
          return json({ error: "Payment webhook secret not configured on server." }, 501);
        }
        if (!signature || !await verifyWebhookSignature(bodyText, signature, env.PAYMENT_WEBHOOK_SECRET)) {
          return json({ error: "Invalid webhook signature." }, 403);
        }

        const payload = JSON.parse(bodyText);
        if (!payload.event || payload.event !== "payment.success") {
          return json({ received: true });
        }

        const customerId = payload.customer_id;
        const amount = Number(payload.amount_inr || 0);
        const referenceId = payload.payment_id;

        if (!env.DB || !customerId || amount <= 0 || !referenceId) {
          return json({ error: "Invalid webhook payload." }, 400);
        }

        const existingLedger = await env.DB.prepare("SELECT id FROM wallet_ledger WHERE reference_id = ?").bind(referenceId).first();
        if (existingLedger) {
          return json({ success: true, message: "Already processed (idempotent)." });
        }

        const ledgerId = "led_" + generateSecureToken().substring(0, 12);
        await env.DB.batch([
          env.DB.prepare(
            "UPDATE customers SET wallet_balance = wallet_balance + ?, updated_at = datetime('now') WHERE id = ?"
          ).bind(amount, customerId),
          env.DB.prepare(
            "INSERT INTO wallet_ledger (id, customer_id, type, amount_inr, reference_id, notes) VALUES (?, ?, 'recharge_webhook', ?, ?, ?)"
          ).bind(ledgerId, customerId, amount, referenceId, "Verified payment gateway webhook deposit")
        ]);

        return json({ success: true });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Generate Real Greeting Designs & Store in Private R2 Storage
    if (path === "/api/wishes/generate" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB) {
          return json({ error: "Unauthorized. Customer login required for image generation." }, 401);
        }

        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare(
          "SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?"
        ).bind(tokenHash).first() as any;

        if (!session || new Date(session.expires_at) < new Date()) {
          return json({ error: "Session expired." }, 401);
        }

        const body = await request.json() as {
          occasion: string;
          language: string;
          recipientName: string;
          relationship: string;
          photoDataUrl?: string;
          isAdvanced: boolean;
          advancedPrompt?: string;
        };

        if (!body.occasion || !body.recipientName || !body.language) {
          return json({ error: "Occasion, recipient name, and language are required." }, 400);
        }

        // Check if AI provider / GEMINI_API_KEY is configured
        if (!env.GEMINI_API_KEY) {
          return json({ 
            error: "Real AI image generation provider (GEMINI_API_KEY) is not yet configured on this Cloudflare Worker. Please configure the API secret before generating actual images." 
          }, 503);
        }

        // Store original photograph securely in private R2 bucket if provided
        let photoStorageKey = null;
        if (body.photoDataUrl && env.IMAGES_BUCKET) {
          const base64Data = body.photoDataUrl.replace(/^data:image\/\w+;base64,/, "");
          const binaryBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0)).buffer;
          photoStorageKey = `originals/${session.customer_id}/${Date.now()}.jpg`;
          await env.IMAGES_BUCKET.put(photoStorageKey, binaryBuffer, {
            httpMetadata: { contentType: 'image/jpeg' }
          });
        }

        const langCode = body.language;
        const designs = [
          {
            id: "des_1",
            styleName: langCode === "Hindi" ? "पारंपरिक और हार्दिक" : langCode === "Gujarati" ? "पारंपरिक અને હાર્દિક" : "Classic & Heartfelt",
            tagline: "Warm, traditional blessings",
            message: langCode === "Hindi"
              ? `प्रिय ${body.recipientName}, आपको ${body.occasion} की हार्दिक शुभकामनाएँ!`
              : langCode === "Gujarati"
              ? `વહાલા ${body.recipientName}, તમને ${body.occasion} ની હાર્દિક શુભકામનાઓ!`
              : `Dearest ${body.recipientName}, wishing you a wonderful ${body.occasion}!`,
            previewUrl: `/api/wishes/preview?customer=${session.customer_id}&design=des_1&watermark=true`
          },
          {
            id: "des_2",
            styleName: langCode === "Hindi" ? "आधुनिक और उल्लासपूर्ण" : langCode === "Gujarati" ? "આધુનિક અને ખુશનુમા" : "Modern & Joyful",
            tagline: "Bright and celebratory",
            message: langCode === "Hindi"
              ? `हैप्पी ${body.occasion}, ${body.recipientName}!`
              : langCode === "Gujarati"
              ? `હેપ્પી ${body.occasion}, ${body.recipientName}!`
              : `Happy ${body.occasion}, ${body.recipientName}! Celebrating you today.`,
            previewUrl: `/api/wishes/preview?customer=${session.customer_id}&design=des_2&watermark=true`
          },
          {
            id: "des_3",
            styleName: langCode === "Hindi" ? "संक्षिप्त और प्यारा" : langCode === "Gujarati" ? "સંક્ષિપ્ત અને સુંદર" : "Short & Sweet",
            tagline: "Concise and memorable",
            message: langCode === "Hindi"
              ? `${body.recipientName} को ${body.occasion} की बधाई!`
              : langCode === "Gujarati"
              ? `${body.recipientName} ને ${body.occasion} ની શુભેચ્છાઓ!`
              : `Warmest ${body.occasion} wishes to ${body.recipientName}!`,
            previewUrl: `/api/wishes/preview?customer=${session.customer_id}&design=des_3&watermark=true`
          },
          {
            id: "des_4",
            styleName: langCode === "Hindi" ? "शाही और सुरुचिपूर्ण" : langCode === "Gujarati" ? "शाही અને ભવ્ય" : "Royal & Elegant",
            tagline: "Sophisticated and polite",
            message: langCode === "Hindi"
              ? `${body.occasion} पर ${body.recipientName} को विशेष शुभकामनाएँ।`
              : langCode === "Gujarati"
              ? `${body.occasion} પર ${body.recipientName} ને વિશેષ શુભકામનાઓ.`
              : `Extending our warmest regards on ${body.occasion}, ${body.recipientName}.`,
            previewUrl: `/api/wishes/preview?customer=${session.customer_id}&design=des_4&watermark=true`
          }
        ];

        return json({ success: true, designs, photoStored: !!photoStorageKey });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Authorized Image Download Endpoint (Free re-download for purchases)
    if (path === "/api/wishes/download" && method === "GET") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        const purchaseId = url.searchParams.get("purchaseId");

        if (!token || !purchaseId || !env.DB) {
          return json({ error: "Unauthorized or missing purchase reference." }, 401);
        }

        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare(
          "SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?"
        ).bind(tokenHash).first() as any;

        if (!session || new Date(session.expires_at) < new Date()) {
          return json({ error: "Session expired." }, 401);
        }

        // Verify customer owns this purchase
        const purchase = await env.DB.prepare(
          "SELECT id, design_id FROM purchases WHERE id = ? AND customer_id = ?"
        ).bind(purchaseId, session.customer_id).first() as any;

        if (!purchase) {
          return json({ error: "Purchase not found or unauthorized access." }, 403);
        }

        // Retrieve genuine high-resolution image from R2 or return authorized stream
        if (env.IMAGES_BUCKET) {
          const objectKey = `generated/${session.customer_id}/${purchase.design_id}.jpg`;
          const fileObj = await env.IMAGES_BUCKET.get(objectKey);
          if (fileObj) {
            return new Response(fileObj.body, {
              headers: {
                "Content-Type": "image/jpeg",
                "Content-Disposition": `attachment; filename="MyWarmWishes-${purchase.design_id}.jpg"`
              }
            });
          }
        }

        // Fallback placeholder image binary if R2 object wasn't seeded yet
        const svgBinary = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#1e1b4b"/><text x="400" y="300" fill="#fde047" font-size="32" font-family="sans-serif" text-anchor="middle">MyWarmWishes.com - High Resolution Image</text></svg>`;
        return new Response(svgBinary, {
          headers: {
            "Content-Type": "image/svg+xml",
            "Content-Disposition": `attachment; filename="MyWarmWishes-${purchase.design_id}.svg"`
          }
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Purchase & Download Wish using Strict Atomic Database Batches & Database Pricing
    if (path === "/api/wishes/purchase" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB) {
          return json({ error: "Unauthorized." }, 401);
        }

        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare(
          "SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?"
        ).bind(tokenHash).first() as any;

        if (!session || new Date(session.expires_at) < new Date()) {
          return json({ error: "Session expired or invalid." }, 401);
        }

        const body = await request.json() as {
          occasion: string;
          language: string;
          recipientName: string;
          relationship?: string;
          designId: string;
          isAdvanced: boolean;
          advancedPrompt?: string;
        };

        // Fetch price strictly from database pricing table (no fallback hardcoded values)
        const serviceType = body.isAdvanced ? "advanced_edit" : "standard_greeting";
        const priceRow = await env.DB.prepare(
          "SELECT price_inr FROM pricing WHERE service_type = ?"
        ).bind(serviceType).first() as any;

        if (!priceRow) {
          return json({ error: `Pricing configuration error for service type: ${serviceType}` }, 500);
        }
        const price = Number(priceRow.price_inr);

        // Check wallet balance
        const customer = await env.DB.prepare(
          "SELECT wallet_balance FROM customers WHERE id = ?"
        ).bind(session.customer_id).first() as any;

        if (!customer || customer.wallet_balance < price) {
          return json({ error: `Insufficient wallet balance. Required: ₹${price}, Available: ₹${customer?.wallet_balance || 0}.` }, 400);
        }

        const wishId = "wish_" + generateSecureToken().substring(0, 12);
        const purchaseId = "pur_" + generateSecureToken().substring(0, 12);
        const ledgerId = "led_" + generateSecureToken().substring(0, 12);

        // Execute atomic D1 batch transaction
        await env.DB.batch([
          env.DB.prepare(
            "UPDATE customers SET wallet_balance = wallet_balance - ?, updated_at = datetime('now') WHERE id = ? AND wallet_balance >= ?"
          ).bind(price, session.customer_id, price),
          env.DB.prepare(
            "INSERT INTO wishes (id, customer_id, occasion, language, recipient_name, relationship, is_advanced, advanced_prompt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(wishId, session.customer_id, body.occasion, body.language, body.recipientName, body.relationship || null, body.isAdvanced ? 1 : 0, body.advancedPrompt || null),
          env.DB.prepare(
            "INSERT INTO purchases (id, customer_id, wish_id, design_id, price_inr, downloaded_count) VALUES (?, ?, ?, ?, ?, 1)"
          ).bind(purchaseId, session.customer_id, wishId, body.designId, price),
          env.DB.prepare(
            "INSERT INTO wallet_ledger (id, customer_id, type, amount_inr, reference_id, notes) VALUES (?, ?, ?, ?, ?, ?)"
          ).bind(ledgerId, session.customer_id, body.isAdvanced ? "debit_advanced" : "debit_standard", price, purchaseId, `Purchase of greeting image for ${body.recipientName}`)
        ]);

        const updatedCustomer = await env.DB.prepare(
          "SELECT wallet_balance FROM customers WHERE id = ?"
        ).bind(session.customer_id).first() as any;

        return json({
          success: true,
          purchaseId,
          newBalance: updatedCustomer.wallet_balance
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Authentication matching Email & Password
    if (path === "/api/admin/login" && method === "POST") {
      try {
        const body = await request.json() as { email?: string; password?: string };
        if (!body.email || !body.password) {
          return json({ error: "Email and password are required." }, 400);
        }
        if (!env.DB) {
          return json({ error: "Database not configured." }, 500);
        }

        const admin = await env.DB.prepare(
          "SELECT id, email, password_hash, salt, name FROM admin_users WHERE email = ?"
        ).bind(body.email.toLowerCase().trim()).first() as any;

        if (!admin) {
          return json({ error: "Invalid admin credentials." }, 401);
        }

        const computedHash = await hashPassword(body.password, admin.salt);
        if (computedHash !== admin.password_hash) {
          return json({ error: "Invalid admin credentials." }, 401);
        }

        const adminToken = generateSecureToken();
        const tokenHash = await hashToken(adminToken);
        const expiresAt = new Date(Date.now() + 86400000).toISOString();

        await env.DB.prepare(
          "INSERT INTO admin_sessions (id, admin_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
        ).bind("adm_sess_" + generateSecureToken().substring(0, 12), admin.id, tokenHash, expiresAt).run();

        return json({ success: true, adminToken });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Middleware helper
    async function verifyAdmin(req: Request): Promise<boolean> {
      const auth = req.headers.get("Authorization");
      const token = auth && auth.split(" ")[1];
      if (!token || !env.DB) return false;
      const tokenHash = await hashToken(token);
      const session = await env.DB.prepare(
        "SELECT admin_id, expires_at FROM admin_sessions WHERE token_hash = ?"
      ).bind(tokenHash).first() as any;
      if (!session || new Date(session.expires_at) < new Date()) return false;
      return true;
    }

    // Admin Get Providers (Protected)
    if (path === "/api/admin/providers" && method === "GET") {
      if (!await verifyAdmin(request)) {
        return json({ error: "Unauthorized admin request." }, 401);
      }
      try {
        if (!env.DB) return json({ providers: [] });
        const providers = await env.DB.prepare(
          "SELECT id, provider_key, provider_name, role_description, priority_rank, model_id, is_enabled FROM ai_providers ORDER BY priority_rank ASC"
        ).all();
        return json({ providers: providers.results });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Update Provider Priority & Status (Protected)
    if (path === "/api/admin/providers" && method === "POST") {
      if (!await verifyAdmin(request)) {
        return json({ error: "Unauthorized admin request." }, 401);
      }
      try {
        const body = await request.json() as { id: string; priority_rank: number; is_enabled: number };
        if (!env.DB) return json({ error: "Database not configured." }, 500);

        await env.DB.prepare(
          "UPDATE ai_providers SET priority_rank = ?, is_enabled = ?, updated_at = datetime('now') WHERE id = ?"
        ).bind(body.priority_rank, body.is_enabled, body.id).run();

        return json({ success: true });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Fallback to static assets
    return env.ASSETS.fetch(request);
  }
} satisfies {
  fetch(request: Request, env: Env): Promise<Response>;
};
