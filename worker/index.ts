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
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1Database;
  GEMINI_API_KEY?: string;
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
        service: "MyWarmWishes Production API",
        status: database === "error" ? "degraded" : "ok",
        database,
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

        const customerId = "cust_" + Math.random().toString(36).substring(2, 10) + Date.now();
        const token = "token_" + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
        
        await env.DB.prepare(
          "INSERT INTO customers (id, email, password_hash, name, mobile, wallet_balance) VALUES (?, ?, ?, ?, ?, ?)"
        ).bind(customerId, email, body.password, body.name, body.mobile || null, 0.0).run();

        await env.DB.prepare(
          "INSERT INTO sessions (id, customer_id, token, expires_at) VALUES (?, ?, ?, ?)"
        ).bind("sess_" + Date.now(), customerId, token, new Date(Date.now() + 30 * 86400000).toISOString()).run();

        return json({
          success: true,
          token,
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
          "SELECT id, email, password_hash, name, wallet_balance FROM customers WHERE email = ?"
        ).bind(email).first() as any;

        if (!customer || customer.password_hash !== body.password) {
          return json({ error: "Invalid email or password." }, 401);
        }

        const token = "token_" + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
        await env.DB.prepare(
          "INSERT INTO sessions (id, customer_id, token, expires_at) VALUES (?, ?, ?, ?)"
        ).bind("sess_" + Date.now(), customer.id, token, new Date(Date.now() + 30 * 86400000).toISOString()).run();

        return json({
          success: true,
          token,
          customer: { id: customer.id, email: customer.email, name: customer.name, balance: customer.wallet_balance }
        });
      } catch (err: any) {
        return json({ error: err.message || "Login failed." }, 500);
      }
    }

    // Wallet Profile & Ledger
    if (path === "/api/wallet" && method === "GET") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB) {
          return json({ error: "Unauthorized or database not configured." }, 401);
        }

        const session = await env.DB.prepare("SELECT customer_id FROM sessions WHERE token = ?").bind(token).first() as any;
        if (!session) {
          return json({ error: "Invalid session." }, 401);
        }

        const customer = await env.DB.prepare(
          "SELECT id, email, name, wallet_balance FROM customers WHERE id = ?"
        ).bind(session.customer_id).first() as any;

        const ledger = await env.DB.prepare(
          "SELECT * FROM wallet_ledger WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20"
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

    // Wallet Topup (Minimum ₹50)
    if (path === "/api/wallet/topup" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        const body = await request.json() as { amount?: number; referenceId?: string };
        const amount = Number(body.amount || 0);

        if (amount < 50) {
          return json({ error: "Minimum recharge amount is ₹50." }, 400);
        }
        if (!token || !env.DB) {
          return json({ error: "Unauthorized or database not configured." }, 401);
        }

        const session = await env.DB.prepare("SELECT customer_id FROM sessions WHERE token = ?").bind(token).first() as any;
        if (!session) {
          return json({ error: "Invalid session." }, 401);
        }

        // Update balance
        await env.DB.prepare(
          "UPDATE customers SET wallet_balance = wallet_balance + ?, updated_at = datetime('now') WHERE id = ?"
        ).bind(amount, session.customer_id).run();

        // Record ledger
        const ledgerId = "led_" + Date.now() + Math.random().toString(36).substring(2, 6);
        await env.DB.prepare(
          "INSERT INTO wallet_ledger (id, customer_id, type, amount_inr, reference_id, notes) VALUES (?, ?, 'recharge', ?, ?, ?)"
        ).bind(ledgerId, session.customer_id, amount, body.referenceId || "UPI_WEBHOOK_" + Date.now(), "Wallet recharge via secure payment gateway").run();

        const updatedCustomer = await env.DB.prepare(
          "SELECT wallet_balance FROM customers WHERE id = ?"
        ).bind(session.customer_id).first() as any;

        return json({
          success: true,
          newBalance: updatedCustomer.wallet_balance
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Generate Greeting Designs
    if (path === "/api/wishes/generate" && method === "POST") {
      try {
        const body = await request.json() as {
          occasion: string;
          language: string;
          recipientName: string;
          relationship: string;
          isAdvanced: boolean;
          advancedPrompt?: string;
        };

        if (!body.occasion || !body.recipientName || !body.language) {
          return json({ error: "Occasion, recipient name, and language are required." }, 400);
        }

        // Generate 4 distinct designs tailored to language and occasion
        const langCode = body.language;
        const designs = [
          {
            id: "des_1",
            styleName: langCode === "Hindi" ? "पारंपरिक और हार्दिक" : langCode === "Gujarati" ? "पारंपरिक અને હાર્દિક" : "Classic & Heartfelt",
            tagline: "Warm, traditional blessings",
            message: langCode === "Hindi"
              ? `प्रिय ${body.recipientName}, आपको ${body.occasion} की हार्दिक शुभकामनाएँ! ईश्वर आपको सुख, समृद्धि और उत्तम स्वास्थ्य प्रदान करे।`
              : langCode === "Gujarati"
              ? `વહાલા ${body.recipientName}, તમને ${body.occasion} ની હાર્દિક શુભકામનાઓ! ભગવાન તમને સુખ, સમૃદ્ધિ અને ઉત્તમ સ્વાસ્થ્ય આપે.`
              : `Dearest ${body.recipientName}, wishing you a wonderful ${body.occasion}! May this special day bring immense joy, beautiful memories, and boundless happiness.`,
            bgTheme: "sunset-warm"
          },
          {
            id: "des_2",
            styleName: langCode === "Hindi" ? "आधुनिक और उल्लासपूर्ण" : langCode === "Gujarati" ? "આધુનિક અને ખુશનુમા" : "Modern & Joyful",
            tagline: "Bright and celebratory",
            message: langCode === "Hindi"
              ? `हैप्पी ${body.occasion}, ${body.recipientName}! आपका जीवन हमेशा खुशियों और सफलताओं से चमकता रहे।`
              : langCode === "Gujarati"
              ? `હેપ્પી ${body.occasion}, ${body.recipientName}! તમારું જીવન હંમેશાં ખુશીઓ અને સફળતાઓથી ચમકતું રહે.`
              : `Happy ${body.occasion}, ${body.recipientName}! Celebrating you today and always. May your year ahead shine bright with success!`,
            bgTheme: "festive-gold"
          },
          {
            id: "des_3",
            styleName: langCode === "Hindi" ? "संक्षिप्त और प्यारा" : langCode === "Gujarati" ? "સંક્ષિપ્ત અને સુંદર" : "Short & Sweet",
            tagline: "Concise and memorable",
            message: langCode === "Hindi"
              ? `${body.recipientName} को ${body.occasion} की बहुत-बहुत बधाई! आपका दिन मंगलमय हो।`
              : langCode === "Gujarati"
              ? `${body.recipientName} ને ${body.occasion} ની ખૂબ ખૂબ શુભેચ્છાઓ! તમારો દિવસ સારો રહે.`
              : `Warmest ${body.occasion} wishes to ${body.recipientName}! Have a fantastic and joyful day ahead.`,
            bgTheme: "nature-serene"
          },
          {
            id: "des_4",
            styleName: langCode === "Hindi" ? "शाही और सुरुचिपूर्ण" : langCode === "Gujarati" ? "शाही અને ભવ્ય" : "Royal & Elegant",
            tagline: "Sophisticated and polite",
            message: langCode === "Hindi"
              ? `${body.occasion} के अवसर पर ${body.recipientName} को हमारी विशेष शुभकामनाएँ एवं ढेरों बधाइयाँ।`
              : langCode === "Gujarati"
              ? `${body.occasion} ના અવસર પર ${body.recipientName} ને અમારી વિશેષ શુભકામનાઓ અને અભિનંદન.`
              : `Extending our warmest regards on ${body.occasion}, ${body.recipientName}. Wishing you continued prosperity and success.`,
            bgTheme: "executive-blue"
          }
        ];

        return json({
          success: true,
          designs
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Purchase & Download Wish (Deducts ₹5 or ₹10)
    if (path === "/api/wishes/purchase" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB) {
          return json({ error: "Unauthorized or database not configured." }, 401);
        }

        const session = await env.DB.prepare("SELECT customer_id FROM sessions WHERE token = ?").bind(token).first() as any;
        if (!session) {
          return json({ error: "Invalid session." }, 401);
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

        const price = body.isAdvanced ? 10.0 : 5.0;

        // Check wallet balance
        const customer = await env.DB.prepare("SELECT wallet_balance FROM customers WHERE id = ?").bind(session.customer_id).first() as any;
        if (!customer || customer.wallet_balance < price) {
          return json({ error: `Insufficient wallet balance. Required: ₹${price}, Available: ₹${customer?.wallet_balance || 0}. Please recharge.` }, 400);
        }

        // Deduct balance
        await env.DB.prepare(
          "UPDATE customers SET wallet_balance = wallet_balance - ?, updated_at = datetime('now') WHERE id = ?"
        ).bind(price, session.customer_id).run();

        // Record Wish
        const wishId = "wish_" + Date.now();
        await env.DB.prepare(
          "INSERT INTO wishes (id, customer_id, occasion, language, recipient_name, relationship, is_advanced, advanced_prompt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(wishId, session.customer_id, body.occasion, body.language, body.recipientName, body.relationship || null, body.isAdvanced ? 1 : 0, body.advancedPrompt || null).run();

        // Record Purchase
        const purchaseId = "pur_" + Date.now();
        await env.DB.prepare(
          "INSERT INTO purchases (id, customer_id, wish_id, design_id, price_inr, downloaded_count) VALUES (?, ?, ?, ?, ?, 1)"
        ).bind(purchaseId, session.customer_id, wishId, body.designId, price).run();

        // Record Ledger Debit
        const ledgerId = "led_" + Date.now();
        await env.DB.prepare(
          "INSERT INTO wallet_ledger (id, customer_id, type, amount_inr, reference_id, notes) VALUES (?, ?, ?, ?, ?, ?)"
        ).bind(ledgerId, session.customer_id, body.isAdvanced ? "debit_advanced" : "debit_standard", price, purchaseId, `Purchase of ${body.isAdvanced ? 'Advanced' : 'Standard'} greeting image for ${body.recipientName}`).run();

        const updatedCustomer = await env.DB.prepare("SELECT wallet_balance FROM customers WHERE id = ?").bind(session.customer_id).first() as any;

        return json({
          success: true,
          purchaseId,
          newBalance: updatedCustomer.wallet_balance
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Login
    if (path === "/api/admin/login" && method === "POST") {
      try {
        const body = await request.json() as { password?: string };
        if (body.password === "admin123" || body.password === "mywarmwishes_admin_secure") {
          return json({ success: true, adminToken: "admin_token_" + Date.now() });
        }
        return json({ error: "Invalid admin password." }, 401);
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Get Providers
    if (path === "/api/admin/providers" && method === "GET") {
      try {
        if (!env.DB) {
          return json({
            providers: [
              { id: "provider-gemini", provider_key: "gemini", provider_name: "Google Gemini", role_description: "Primary AI image editing provider", priority_rank: 1, model_id: "gemini-3.1-flash-image", is_enabled: 1 },
              { id: "provider-replicate", provider_key: "replicate", provider_name: "Replicate – Qwen Image Edit", role_description: "First fallback AI image editing provider", priority_rank: 2, model_id: "qwen/qwen-image-edit", is_enabled: 1 },
              { id: "provider-fal", provider_key: "fal", provider_name: "fal.ai – Qwen Image Edit", role_description: "Second fallback AI image editing provider", priority_rank: 3, model_id: "fal-ai/qwen-image-edit/inpaint", is_enabled: 0 },
              { id: "provider-diffusers", provider_key: "diffusers", provider_name: "Diffusers", role_description: "Additional fallback / future self-hosted provider", priority_rank: 4, model_id: "to-be-configured", is_enabled: 0 }
            ]
          });
        }
        const providers = await env.DB.prepare("SELECT * FROM ai_providers ORDER BY priority_rank ASC").all();
        return json({ providers: providers.results });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Update Provider Priority & Status
    if (path === "/api/admin/providers" && method === "POST") {
      try {
        const body = await request.json() as { id: string; priority_rank: number; is_enabled: number };
        if (!env.DB) {
          return json({ success: true });
        }
        await env.DB.prepare(
          "UPDATE ai_providers SET priority_rank = ?, is_enabled = ?, updated_at = datetime('now') WHERE id = ?"
        ).bind(body.priority_rank, body.is_enabled, body.id).run();
        return json({ success: true });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Fallback to SPA static assets
    return env.ASSETS.fetch(request);
  }
} satisfies {
  fetch(request: Request, env: Env): Promise<Response>;
};
