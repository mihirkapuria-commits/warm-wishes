import { GoogleGenAI } from '@google/genai';

interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  error?: string;
}

interface D1Statement {
  bind(...args: unknown[]): D1Statement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<{ success: boolean; error?: string; meta?: { changes: number } }>;
}

interface D1Database {
  prepare(query: string): D1Statement;
  batch(statements: D1Statement[]): Promise<any>;
}

interface R2Bucket {
  put(key: string, value: ReadableStream | ArrayBuffer | string, options?: any): Promise<any>;
  get(key: string): Promise<any>;
  delete(key: string): Promise<any>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1Database;
  IMAGES_BUCKET?: R2Bucket;
  GEMINI_API_KEY?: string;
  AI_HORDE_API_KEY?: string;
  AI?: {
    run(model: string, inputs: {
      multipart: { body: ReadableStream<Uint8Array>; contentType: string };
    }): Promise<{ image?: string }>;
  };
  PAYMENT_WEBHOOK_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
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

async function withTimeout<T>(task: Promise<T>, timeoutMs: number, providerName: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(providerName + " took too long and was stopped for this request.")), timeoutMs);
      })
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}


// Generate images through the Gemini Developer API's supported Interactions API.
// Keep a small model fallback chain so a temporary model outage does not stop the greeting flow.
const GREETING_IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
  "gemini-3-pro-image",
  "gemini-2.5-flash-image"
];

function fallbackModelsForDesign(index: number): string {
  return GREETING_IMAGE_MODELS[index % GREETING_IMAGE_MODELS.length];
}

async function generateGreetingImage(ai: GoogleGenAI, prompt: string, preferredModel?: string): Promise<string> {
  const fallbackModels = [
    "gemini-nano-banana-3",
    "gemini-nano-banana-2.1",
    "gemini-3.1-flash-image",
    "gemini-3.1-flash-lite-image",
    "gemini-3-pro-image",
    "gemini-2.5-flash-image"
  ];
  const models = preferredModel
    ? [preferredModel, ...fallbackModels.filter(model => model !== preferredModel)]
    : fallbackModels;
  const failures: string[] = [];
  for (const model of models) {
    try {
      const response = await ai.interactions.create({
        model,
        input: prompt,
        response_format: { type: "image", mime_type: "image/jpeg", aspect_ratio: "1:1", image_size: "1K" }
      });
      const imageData = response.output_image?.data;
      if (imageData) return imageData;
      failures.push(model + ": no image returned");
    } catch (error: any) {
      failures.push(model + ": " + String(error?.message || error).slice(0, 160));
    }
  }
  console.error("All Gemini image models failed:", failures.join(" | "));
  throw new Error("Gemini could not generate its assigned greeting background.");
}

async function fetchGeneratedImage(imageUrl: string): Promise<{ data: ArrayBuffer; contentType: string }> {
  const parsed = new URL(imageUrl);
  if (parsed.protocol !== "https:") throw new Error("The image provider returned an insecure image URL.");
  let response: Response | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(parsed.toString(), { headers: { Accept: "image/jpeg,image/png,image/webp" } });
    if (response.ok || ![429, 502, 503, 504].includes(response.status) || attempt === 2) break;
    await new Promise(resolve => setTimeout(resolve, 900 * (attempt + 1)));
  }
  if (!response?.ok) throw new Error("The image provider's image download failed (" + (response?.status || "no response") + ") after retries.");
  const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) throw new Error("The image provider did not return a supported image file.");
  const data = await response.arrayBuffer();
  if (data.byteLength < 1000 || data.byteLength > 12 * 1024 * 1024) throw new Error("The image provider returned an invalid image size.");
  return { data, contentType };
}

async function generateProviderImage(
  provider: { provider_key: string; provider_name: string; model_id: string },
  prompt: string,
  env: Env
): Promise<{ data: ArrayBuffer; contentType: string }> {
  if (provider.provider_key === "gemini") {
    if (!env.GEMINI_API_KEY) throw new Error("Gemini API key is not configured.");
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const base64 = await generateGreetingImage(ai, prompt, provider.model_id);
    const data = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer;
    return { data, contentType: "image/jpeg" };
  }

  if (provider.provider_key === "pollinations") {
    // Classic Pollinations endpoint: no API key, one free image per 45 seconds per source IP.
    const imageUrl = "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt) +
      "?width=768&height=768&nologo=true";
    return await fetchGeneratedImage(imageUrl);
  }

  if (provider.provider_key === "aihorde") {
    const apiKey = env.AI_HORDE_API_KEY?.trim();
    if (!apiKey) throw new Error("AI Horde is not configured. Add a valid AI_HORDE_API_KEY in Cloudflare Worker secrets before enabling this provider.");
    const baseUrl = "https://aihorde.net/api/v2";
    const submit = await fetch(baseUrl + "/generate/async", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": apiKey,
        "Client-Agent": "MyWarmWishes:1.0:hello@mywarmwishes.com"
      },
      body: JSON.stringify({
        prompt,
        params: { width: 768, height: 768, steps: 25, cfg_scale: 7, n: 1 },
        models: provider.model_id ? [provider.model_id] : ["stable_diffusion"]
      })
    });
    if (!submit.ok) throw new Error("AI Horde did not accept the image request (" + submit.status + ").");
    const submitted = await submit.json() as any;
    if (!submitted.id) throw new Error("AI Horde did not return a generation ID.");
    let finished = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const checkResponse = await fetch(baseUrl + "/generate/check/" + encodeURIComponent(String(submitted.id)), {
        headers: { "Client-Agent": "MyWarmWishes:1.0:hello@mywarmwishes.com" }
      });
      if (!checkResponse.ok) throw new Error("AI Horde status check failed (" + checkResponse.status + ").");
      const check = await checkResponse.json() as any;
      if (check.faulted) throw new Error("AI Horde could not complete the image request.");
      if (check.done) { finished = true; break; }
    }
    if (!finished) throw new Error("AI Horde's volunteer GPU queue is taking too long. Please try again.");
    const statusResponse = await fetch(baseUrl + "/generate/status/" + encodeURIComponent(String(submitted.id)), {
      headers: { "Client-Agent": "MyWarmWishes:1.0:hello@mywarmwishes.com" }
    });
    if (!statusResponse.ok) throw new Error("AI Horde could not return the generated image.");
    const status = await statusResponse.json() as any;
    const imageUrl = status.generations?.[0]?.img;
    if (typeof imageUrl !== "string" || !imageUrl) throw new Error("AI Horde completed without returning an image.");
    if (imageUrl.startsWith("data:image/")) {
      const match = imageUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (!match) throw new Error("AI Horde returned an unsupported image format.");
      return { data: Uint8Array.from(atob(match[2]), c => c.charCodeAt(0)).buffer, contentType: match[1] };
    }
    return await fetchGeneratedImage(imageUrl);
  }

  if (provider.provider_key === "cloudflare") {
    if (!env.AI) throw new Error("Cloudflare Workers AI binding is not configured. Add the AI binding to this Worker and deploy it.");
    const form = new FormData();
    form.set("prompt", prompt);
    form.set("width", "1024");
    form.set("height", "1024");

    // FLUX.2 Klein 4B requires multipart input, even for text-only generation.
    // Wrapping FormData in a Response creates the boundary-bearing content type.
    const formRequest = new Response(form);
    const contentType = formRequest.headers.get("content-type");
    if (!formRequest.body || !contentType) throw new Error("Could not prepare Cloudflare's multipart image request.");

    const result = await env.AI.run(provider.model_id || "@cf/black-forest-labs/flux-2-klein-4b", {
      multipart: { body: formRequest.body, contentType }
    });
    if (typeof result?.image !== "string" || !result.image) {
      throw new Error("Cloudflare Workers AI completed without returning an image.");
    }

    const encoded = result.image.startsWith("data:image/") ? result.image.slice(result.image.indexOf(",") + 1) : result.image;
    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    } catch {
      throw new Error("Cloudflare Workers AI returned invalid Base64 image data.");
    }
    if (bytes.byteLength < 1000 || bytes.byteLength > 12 * 1024 * 1024) {
      throw new Error("Cloudflare Workers AI returned an invalid image size.");
    }

    let contentTypeOut = "";
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      contentTypeOut = "image/png";
    } else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      contentTypeOut = "image/jpeg";
    } else if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
               bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
      contentTypeOut = "image/webp";
    } else {
      throw new Error("Cloudflare Workers AI returned an unsupported image format.");
    }
    const imageData = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(imageData).set(bytes);
    return { data: imageData, contentType: contentTypeOut };
  }

  throw new Error("No image-generation integration exists for provider: " + provider.provider_key);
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

// Validate PNG magic bytes header
function isValidPngDataUrl(dataUrl: string): boolean {
  try {
    if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) return false;
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, "");
    const binaryStr = atob(base64Data);
    if (binaryStr.length < 8) return false;
    const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < 8; i++) {
      if (binaryStr.charCodeAt(i) !== pngHeader[i]) return false;
    }
    return true;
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
        service: "MyWarmWishes Production API (Native D1 CHECK/UNIQUE Rollback)",
        status: database === "error" ? "degraded" : "ok",
        database,
        r2_storage: env.IMAGES_BUCKET ? "configured" : "not_configured",
        ai_provider: env.GEMINI_API_KEY ? "configured" : "not_configured",
        timestamp: new Date().toISOString()
      }, database === "error" ? 503 : 200);
    }

    // AI greeting message suggestions
    if (path === "/api/generate-wishes" && method === "POST") {
      try {
        const body = await request.json() as {
          occasion?: string;
          recipientName?: string;
          relationship?: string;
          language?: string;
          tone?: string;
          messageLength?: string;
        };

        const occasion = String(body.occasion || "").trim().slice(0, 80);
        const recipientName = String(body.recipientName || "Dear").trim().slice(0, 80);
        const relationship = String(body.relationship || "Friend / Family").trim().slice(0, 80);
        const language = String(body.language || "English").trim().slice(0, 40);
        const tone = String(body.tone || "Warm & Heartfelt").trim().slice(0, 60);

        if (!occasion || !language) {
          return json({ success: false, error: "Please select an occasion and language." }, 400);
        }
        if (!env.GEMINI_API_KEY) {
          return json({ success: false, error: "The AI message service is not configured. Please contact support." }, 503);
        }

        const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
        const prompt = [
          "Write exactly 3 distinct, short, personal greeting-card messages.",
          "Occasion: " + occasion,
          "Recipient name: " + recipientName,
          "Relationship: " + relationship,
          "Language: " + language,
          "Tone: " + tone,
          "Each message should sound natural, warm and suitable for a greeting card. Write in the requested language. Do not add explanations, numbering outside the JSON, markdown, or claims about health or guaranteed success.",
          "Return only valid JSON in this exact format:",
          '{"options":[{"id":"1","styleName":"Warm & Heartfelt","message":"..."},{"id":"2","styleName":"Simple & Sincere","message":"..."},{"id":"3","styleName":"Cheerful & Personal","message":"..."}]}'
        ].join("\n");

        // Automatic model redundancy: use a second and third supported model
        // if the primary model is busy, unavailable, rate-limited, or returns bad output.
        const fallbackModels = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash"];
        let options: Array<{ id: string; styleName: string; message: string }> = [];
        const modelFailures: string[] = [];

        for (const model of fallbackModels) {
          try {
            const response = await ai.models.generateContent({
              model,
              contents: prompt,
              config: { temperature: 0.8, responseMimeType: "application/json" }
            });
            const parsed = JSON.parse(response.text || "");
            const parsedOptions = Array.isArray(parsed.options)
              ? parsed.options
                  .filter((item: any) => item && typeof item.message === "string" && item.message.trim())
                  .slice(0, 3)
                  .map((item: any, index: number) => ({
                    id: String(item.id || index + 1),
                    styleName: String(item.styleName || "Personal greeting"),
                    message: item.message.trim().slice(0, 500)
                  }))
              : [];
            if (parsedOptions.length > 0) {
              options = parsedOptions;
              break;
            }
            modelFailures.push(model + ": empty or invalid response");
          } catch (modelError: any) {
            const diagnostic = String(modelError?.message || modelError || "Unknown model error")
              .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]")
              .slice(0, 180);
            modelFailures.push(model + ": " + diagnostic);
            console.warn("Greeting AI model failed; trying fallback:", model, diagnostic);
          }
        }

        if (options.length === 0) {
          console.error("All greeting AI models failed:", modelFailures.join(" | "));
          return json({ success: false, error: "Our greeting assistant is temporarily busy. Please try again in a little while." }, 503);
        }
        return json({ success: true, options });
      } catch (err: any) {
        const diagnostic = String(err?.message || err || "Unknown AI handler error")
          .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]")
          .slice(0, 180);
        console.error("AI greeting message handler failed:", diagnostic);
        return json({
          success: false,
          error: "Our greeting assistant is temporarily busy. Please try again in a little while."
        }, 503);
      }
    }

    // Customer Signup
    if (path === "/api/auth/signup" && method === "POST") {
      try {
        const body = await request.json() as { email?: string; password?: string; name?: string; mobile?: string };
        if (!body.email || !body.password || !body.name) {
          return json({ error: "Email, password, and name are required." }, 400);
        }
        if (body.password.length < 8) {
          return json({ error: "Password must be at least 8 characters long." }, 400);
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
        const numberRow = await env.DB.prepare("UPDATE customer_number_sequence SET next_number = next_number + 1 WHERE id = 1 RETURNING next_number - 1 AS assigned_number").first() as any;
        const nextCustomerNumber = Number(numberRow?.assigned_number || 0);
        if (!nextCustomerNumber) return json({ error: "Customer number sequence is not initialized. Please contact support." }, 503);
        const salt = generateSalt();
        const passwordHash = await hashPassword(body.password, salt);
        const rawToken = generateSecureToken();
        const tokenHash = await hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();

        const signupLocation=[((request as any).cf?.city||null),((request as any).cf?.region||null),((request as any).cf?.country||null)].filter(Boolean).join(", ")||"Location unavailable";
        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO customers (id, customer_number, email, password_hash, salt, name, mobile, wallet_balance) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(customerId, nextCustomerNumber, email, passwordHash, salt, body.name, body.mobile || null, 0.0),
          env.DB.prepare(
            "INSERT INTO sessions (id, customer_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
          ).bind("sess_" + generateSecureToken().substring(0, 12), customerId, tokenHash, expiresAt),
          env.DB.prepare("UPDATE customers SET last_login_at=datetime('now'),last_login_location=? WHERE id=?").bind(signupLocation,customerId),
          env.DB.prepare(
            "INSERT INTO customer_activity (id, customer_id, activity_type, details) VALUES (?, ?, 'registration', ?)"
          ).bind("activity_" + generateSecureToken().substring(0, 16), customerId, "Account registered · " + signupLocation)
        ]);

        return json({
          success: true,
          token: rawToken,
          customer: { id: customerId, customer_number: nextCustomerNumber, email, name: body.name, balance: 0.0 }
        });
      } catch (err: any) {
        const msg = err.message || "";
        if (msg.includes("no such table")) {
          return json({ error: "Database tables not initialized. Please run: npx wrangler d1 migrations apply mywarmwishes-db --remote" }, 500);
        }
        return json({ error: msg || "Signup failed." }, 500);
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

        const loginLocation = [((request as any).cf?.city || null), ((request as any).cf?.region || null), ((request as any).cf?.country || null)].filter(Boolean).join(", ") || "Location unavailable";
        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO sessions (id, customer_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
          ).bind("sess_" + generateSecureToken().substring(0, 12), customer.id, tokenHash, expiresAt),
          env.DB.prepare("UPDATE customers SET last_login_at=datetime('now'), last_login_location=? WHERE id=?").bind(loginLocation, customer.id),
          env.DB.prepare("INSERT INTO customer_activity (id,customer_id,activity_type,details) VALUES (?,?,'login',?)").bind("activity_" + generateSecureToken().substring(0,16), customer.id, loginLocation)
        ]);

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

    // Wallet Profile, Ledger & Purchases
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

        if (!customer) {
          return json({ error: "Customer not found." }, 404);
        }

        const ledger = await env.DB.prepare(
          "SELECT id, type, amount_inr, notes, created_at FROM wallet_ledger WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50"
        ).bind(session.customer_id).all();

        const purchases = await env.DB.prepare(
          "SELECT p.*, w.occasion, w.recipient_name, w.is_advanced FROM purchases p JOIN wishes w ON p.wish_id = w.id WHERE p.customer_id = ? ORDER BY p.created_at DESC"
        ).bind(session.customer_id).all();

        const wishes = await env.DB.prepare(
          "SELECT id, occasion, language, recipient_name, relationship, is_advanced, advanced_prompt, created_at FROM wishes WHERE customer_id = ? ORDER BY created_at DESC"
        ).bind(session.customer_id).all();

        return json({
          success: true,
          customer: {
            id: customer.id,
            email: customer.email,
            name: customer.name,
            balance: Number(customer.wallet_balance ?? 0),
            wallet_balance: Number(customer.wallet_balance ?? 0)
          },
          ledger: ledger.results,
          purchases: purchases.results,
          wishes: wishes.results
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Delete Saved Design (Wish) with Purchase Safeguard
    if (path === "/api/wishes/delete" && method === "POST") {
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
          return json({ error: "Session expired." }, 401);
        }

        const body = await request.json() as { wishId?: string };
        if (!body.wishId) {
          return json({ error: "Wish ID is required." }, 400);
        }

        const wish = await env.DB.prepare(
          "SELECT id FROM wishes WHERE id = ? AND customer_id = ?"
        ).bind(body.wishId, session.customer_id).first();

        if (!wish) {
          return json({ error: "Saved design not found or unauthorized access." }, 403);
        }

        const purchaseCheck = await env.DB.prepare(
          "SELECT id FROM purchases WHERE wish_id = ? AND customer_id = ?"
        ).bind(body.wishId, session.customer_id).first();

        if (purchaseCheck) {
          return json({
            error: "Cannot delete this saved design because it has completed purchases associated with it. Your purchased greetings remain safely accessible in My Purchases."
          }, 400);
        }

        await env.DB.prepare("DELETE FROM wishes WHERE id = ? AND customer_id = ?").bind(body.wishId, session.customer_id).run();

        return json({ success: true, message: "Saved design deleted successfully." });
      } catch (err: any) {
        return json({ error: err.message || "Failed to delete saved design." }, 500);
      }
    }

    // Update Saved Design (Wish) securely without wallet charge
    if (path === "/api/wishes/update" && method === "POST") {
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
          return json({ error: "Session expired." }, 401);
        }

        const body = await request.json() as {
          wishId: string;
          occasion: string;
          language: string;
          recipientName: string;
          relationship: string;
          advancedPrompt?: string;
        };

        if (!body.wishId || !body.occasion || !body.recipientName || !body.language) {
          return json({ error: "Wish ID, occasion, recipient name, and language are required." }, 400);
        }

        const wish = await env.DB.prepare(
          "SELECT id FROM wishes WHERE id = ? AND customer_id = ?"
        ).bind(body.wishId, session.customer_id).first();

        if (!wish) {
          return json({ error: "Saved design not found or unauthorized access." }, 403);
        }

        await env.DB.prepare(
          "UPDATE wishes SET occasion = ?, language = ?, recipient_name = ?, relationship = ?, advanced_prompt = ? WHERE id = ? AND customer_id = ?"
        ).bind(body.occasion, body.language, body.recipientName, body.relationship || null, body.advancedPrompt || null, body.wishId, session.customer_id).run();

        return json({ success: true, message: "Saved design updated successfully." });
      } catch (err: any) {
        return json({ error: err.message || "Failed to update saved design." }, 500);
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
          ).bind(ledgerId, customerId, amount, referenceId, "Verified payment gateway webhook deposit"),
          env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details) VALUES(?,?,'wallet_recharge',?)").bind("activity_"+generateSecureToken().substring(0,16),customerId,"Wallet credited INR "+amount.toFixed(2))
        ]);

        return json({ success: true });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }


    // Generate exactly four background-only concepts: one image from each enabled provider.
    // The customer's uploaded photograph is never sent to any image provider.
    if (path === "/api/wishes/generate-backgrounds" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB || !env.IMAGES_BUCKET) return json({ error: "Login and image storage are required." }, 401);
        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare("SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?").bind(tokenHash).first() as any;
        let ownerId = session && new Date(session.expires_at) >= new Date() ? String(session.customer_id) : "";
        if (!ownerId) {
          const adminSession = await env.DB.prepare("SELECT admin_id, expires_at FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).first() as any;
          if (adminSession && new Date(adminSession.expires_at) >= new Date()) ownerId = "admin_" + String(adminSession.admin_id);
        }
        if (!ownerId) return json({ error: "Session expired." }, 401);

        const body = await request.json() as { occasion?: string; language?: string; backgroundDescription?: string; cakeEnabled?: boolean; cakeAction?: string; retryProviderKeys?: string[]; batchId?: string; listProviders?: boolean };
        if (!body.occasion || !body.language || !body.backgroundDescription?.trim()) return json({ error: "Choose or describe a background." }, 400);

        const providerResult = await env.DB.prepare(
          "SELECT provider_key, provider_name, model_id, is_enabled, priority_rank FROM ai_providers WHERE is_enabled = 1 ORDER BY priority_rank ASC"
        ).all();
        const enabledProviders = providerResult.results as Array<{ provider_key: string; provider_name: string; model_id: string; is_enabled: number; priority_rank: number }>;
        const supportedKeys = ["gemini", "pollinations", "aihorde", "cloudflare"];
        const requestedKeys = Array.isArray(body.retryProviderKeys)
          ? body.retryProviderKeys.map((key: unknown) => String(key)).filter((key: string) => supportedKeys.includes(key))
          : supportedKeys;
        const providers = enabledProviders.filter(provider => requestedKeys.includes(provider.provider_key))
          .sort((a, b) => Number(a.priority_rank) - Number(b.priority_rank));
        if (body.listProviders) {
          return json({ success: true, providers: providers.map(provider => provider.provider_key) });
        }
        if (!providers.length) return json({ error: "No enabled image providers are available. Enable at least one provider in Admin → AI Providers." }, 503);

        const suppliedBatchId = String(body.batchId || "");
        const batchId = suppliedBatchId.startsWith("wish_bg_") && suppliedBatchId.length <= 64
          ? suppliedBatchId : "wish_bg_" + generateSecureToken().substring(0, 12);
        const stylesByProvider: Record<string, { id: string; name: string; style: string }> = {
          gemini: { id: "des_1", name: "Gemini · Warm cinematic", style: "warm cinematic photography, golden-hour light, rich depth and elegant composition" },
          pollinations: { id: "des_2", name: "Pollinations · Bright joyful", style: "bright joyful premium travel photography, fresh colours and natural daylight" },
          aihorde: { id: "des_3", name: "AI Horde · Luxury editorial", style: "luxury editorial photography, refined palette, sophisticated lighting and composition" },
          cloudflare: { id: "des_4", name: "Cloudflare · Dreamlike celebration", style: "magical but photorealistic celebration photography, tasteful bokeh and subtle festive details" }
        };
        const cakeText = body.cakeEnabled
          ? "Include one realistic celebration cake as a separate prop placed beside the future portrait area, with this requested presentation: " + (body.cakeAction || "cake displayed beside the person") + ". Do not depict a person interacting with the cake."
          : "Do not include a cake.";

        const outcomes = await Promise.all(providers.map(async provider => {
          const style = stylesByProvider[provider.provider_key];
          if (!style) return { providerKey: provider.provider_key, providerName: provider.provider_name, ok: false, error: "No image style is configured for this provider." };
          try {
            const prompt = "Create a premium photorealistic BACKGROUND PLATE for a personal greeting photo composition. " +
              "Scene/location: " + body.backgroundDescription!.trim() + ". Occasion: " + body.occasion + ". " +
              "Visual direction: " + style.style + ". " + cakeText + " " +
              "IMPORTANT: background only. Absolutely no people, humans, faces, bodies, silhouettes, portraits, hands, or characters. " +
              "No text, lettering, logos, watermarks, borders, or greeting-card typography. " +
              "Leave a clear uncluttered foreground/central area where a real person's original photo cutout will be composited later. " +
              "Do not invent or imply any person. High-quality realistic image, square format.";
            // Gemini image generation and model fallback can take longer than the free providers.
            // Give Gemini up to 90 seconds; keep other providers on a shorter per-request limit.
            const providerTimeoutMs = provider.provider_key === "gemini" ? 90000 : 25000;
            const generated = await withTimeout(generateProviderImage(provider, prompt, env), providerTimeoutMs, provider.provider_name);
            const objectKey = "generated/" + ownerId + "/" + batchId + "/bg_" + style.id + ".jpg";
            await env.IMAGES_BUCKET!.put(objectKey, generated.data, {
              httpMetadata: { contentType: generated.contentType },
              customMetadata: { batchId, designId: style.id, customerId: ownerId, assetType: "background-only", provider: provider.provider_key }
            });
            return {
              providerKey: provider.provider_key, providerName: provider.provider_name, ok: true,
              design: {
                id: style.id, name: style.name, providerName: provider.provider_name,
                previewUrl: "/api/wishes/preview?customer=" + ownerId + "&wish=" + batchId + "&design=" + style.id + "&type=bg"
              }
            };
          } catch (providerError: any) {
            const message = String(providerError?.message || "Provider image generation failed.")
              .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]").slice(0, 220);
            console.warn("Independent image provider failed:", provider.provider_key, message);
            return { providerKey: provider.provider_key, providerName: provider.provider_name, ok: false, error: message };
          }
        }));
        const designs = outcomes.filter((item: any) => item.ok).map((item: any) => item.design);
        const failedProviders = outcomes.filter((item: any) => !item.ok).map((item: any) => ({
          providerKey: item.providerKey, providerName: item.providerName, error: item.error
        }));
        if (!designs.length) return json({
          success: false, batchId, designs: [], failedProviders,
          error: "All selected image providers failed. You can retry the failed providers."
        }, 502);
        return json({ success: true, batchId, designs, failedProviders });
      } catch (err: any) {
        console.error("Background generation failed:", err);
        return json({ error: err?.message || "Background generation failed." }, 502);
      }
    }

    // Save the four final browser-composited advanced designs as paid advanced greetings.
    if (path === "/api/wishes/save-advanced" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB || !env.IMAGES_BUCKET) return json({ error: "Login and image storage are required." }, 401);
        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare("SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?").bind(tokenHash).first() as any;
        if (!session || new Date(session.expires_at) < new Date()) return json({ error: "Session expired." }, 401);
        const body = await request.json() as { occasion: string; language: string; recipientName: string; relationship?: string; advancedPrompt?: string; designs: Array<{ designId: string; dataUrl: string }> };
        const allowedDesignIds = ["des_1", "des_2", "des_3", "des_4"];
        if (!Array.isArray(body.designs) || body.designs.length < 1 || body.designs.length > 4 ||
            new Set(body.designs.map(d => d.designId)).size !== body.designs.length ||
            !body.designs.every(d => allowedDesignIds.includes(d.designId))) {
          return json({ error: "Provide between one and four unique valid final designs." }, 400);
        }
        let total = 0;
        for (const d of body.designs) {
          if (!d.dataUrl || !/^data:image\/(jpeg|jpg);base64,/.test(d.dataUrl)) return json({ error: "Each final design must be a JPEG image." }, 400);
          total += d.dataUrl.length;
        }
        if (total > 45 * 1024 * 1024) return json({ error: "The four images exceed the upload limit. Please use a smaller photograph." }, 413);
        const wishId = "wish_adv_" + generateSecureToken().substring(0, 12);
        const uploaded: string[] = [];
        try {
          for (const d of body.designs) {
            const b64 = d.dataUrl.replace(/^data:image\/(jpeg|jpg);base64,/, "");
            const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
            const key = "generated/" + session.customer_id + "/" + wishId + "/" + d.designId + ".jpg";
            await env.IMAGES_BUCKET.put(key, bytes, { httpMetadata: { contentType: "image/jpeg" }, customMetadata: { wishId, designId: d.designId, customerId: session.customer_id } });
            uploaded.push(key);
          }
          await env.DB.batch([
            env.DB.prepare("INSERT INTO wishes (id, customer_id, occasion, language, recipient_name, relationship, is_advanced, advanced_prompt) VALUES (?, ?, ?, ?, ?, ?, 1, ?)").bind(wishId, session.customer_id, body.occasion, body.language, body.recipientName, body.relationship || null, body.advancedPrompt || null),
            env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details) VALUES(?,?,'greeting_generated',?)").bind("activity_" + generateSecureToken().substring(0,16), session.customer_id, body.occasion + " advanced greeting generated in " + body.language)
          ]);
          return json({ success: true, wishId });
        } catch (err: any) {
          for (const key of uploaded) { try { await env.IMAGES_BUCKET.delete(key); } catch {} }
          throw err;
        }
      } catch (err: any) {
        return json({ error: err?.message || "Could not save the advanced designs." }, 500);
      }
    }

    // GENUINE GEMINI IMAGEN 3 ADVANCED IMAGE GENERATION ENDPOINT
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

        if (!env.GEMINI_API_KEY) {
          return json({ error: "Gemini API key is not configured." }, 503);
        }

        if (!env.IMAGES_BUCKET) {
          return json({ error: "Cloudflare R2 bucket is not bound." }, 500);
        }

        let photoStorageKey = null;
        if (body.photoDataUrl) {
          const base64Photo = body.photoDataUrl.replace(/^data:image\/\w+;base64,/, "");
          const binaryBuffer = Uint8Array.from(atob(base64Photo), c => c.charCodeAt(0)).buffer;
          photoStorageKey = `originals/${session.customer_id}/${Date.now()}.jpg`;
          await env.IMAGES_BUCKET.put(photoStorageKey, binaryBuffer, {
            httpMetadata: { contentType: 'image/jpeg' }
          });
        }

        const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
        const modelSetting = await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='greeting_image_model'").first() as any;
        const imageModel = String(modelSetting?.setting_value || "gemini-nano-banana-3");
        const wishId = "wish_adv_" + generateSecureToken().substring(0, 12);
        const designs = [];
        const styles = [
          { id: "des_1", name: "Classic & Heartfelt", promptStyle: "traditional warm aesthetic with elegant greeting borders" },
          { id: "des_2", name: "Modern & Joyful", promptStyle: "bright celebratory vibrant modern festive theme" },
          { id: "des_3", name: "Short & Sweet", promptStyle: "minimalist clean elegant greeting card style" },
          { id: "des_4", name: "Royal & Elegant", promptStyle: "sophisticated royal gold and deep rich tones" }
        ];

        for (let styleIndex = 0; styleIndex < styles.length; styleIndex++) {
          const style = styles[styleIndex];
          try {
            const promptText = `Advanced AI greeting card image for ${body.occasion} directed to ${body.recipientName} in ${body.language} language. Style: ${style.name} (${style.promptStyle}). Scene details: ${body.advancedPrompt || 'Celebration scene'}. High resolution, professional composition.`;

            const base64Bytes = await generateGreetingImage(ai, promptText, fallbackModelsForDesign(styleIndex));
            const imageBuffer = Uint8Array.from(atob(base64Bytes), c => c.charCodeAt(0)).buffer;
            const r2ObjectKey = `generated/${session.customer_id}/${wishId}/${style.id}.jpg`;

            await env.IMAGES_BUCKET.put(r2ObjectKey, imageBuffer, {
              httpMetadata: { contentType: 'image/jpeg' },
              customMetadata: { wishId, designId: style.id, customerId: session.customer_id }
            });

            designs.push({
              id: style.id,
              styleName: style.name,
              tagline: `Gemini AI image (${body.language})`,
              message: `Warmest ${body.occasion} wishes to ${body.recipientName}!`,
              previewUrl: `/api/wishes/preview?customer=${session.customer_id}&wish=${wishId}&design=${style.id}&type=adv`
            });
          } catch (genErr: any) {
            console.error(`Imagen generation failed for ${style.name}:`, genErr);
            return json({ error: `Image generation failed for ${style.name}: ${genErr.message || 'AI Provider error'}` }, 502);
          }
        }

        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO wishes (id, customer_id, occasion, language, recipient_name, relationship, photo_url, is_advanced, advanced_prompt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)"
          ).bind(wishId, session.customer_id, body.occasion, body.language, body.recipientName, body.relationship || null, photoStorageKey, body.advancedPrompt || null),
          env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details) VALUES(?,?,'greeting_generated',?)").bind("activity_"+generateSecureToken().substring(0,16),session.customer_id,body.occasion+" greeting generated in "+body.language)
        ]);

        return json({ success: true, wishId, designs });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Authorized Image Preview Endpoint
    if (path === "/api/wishes/preview" && method === "GET") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        const customerIdParam = url.searchParams.get("customer");
        const wishIdParam = url.searchParams.get("wish");
        const designIdParam = url.searchParams.get("design");
        const typeParam = url.searchParams.get("type");

        if (!token || !env.DB || !env.IMAGES_BUCKET) {
          return json({ error: "Unauthorized or storage not configured." }, 401);
        }

        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare(
          "SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?"
        ).bind(tokenHash).first() as any;

        let ownerId = session && new Date(session.expires_at) >= new Date() ? String(session.customer_id) : "";
        if (!ownerId && typeParam === 'bg') {
          const adminSession = await env.DB.prepare(
            "SELECT admin_id, expires_at FROM admin_sessions WHERE token_hash = ?"
          ).bind(tokenHash).first() as any;
          if (adminSession && new Date(adminSession.expires_at) >= new Date()) {
            ownerId = "admin_" + String(adminSession.admin_id);
          }
        }

        if (!ownerId || ownerId !== customerIdParam) {
          return json({ error: "Unauthorized image access." }, 403);
        }

        const isBackground = typeParam === 'bg';
        const ext = isBackground || typeParam === 'adv' || wishIdParam?.includes('adv') ? 'jpg' : 'png';
        const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
        const objectKey = isBackground
          ? `generated/${ownerId}/${wishIdParam}/bg_${designIdParam}.jpg`
          : `generated/${ownerId}/${wishIdParam}/${designIdParam}.${ext}`;
        const fileObj = await env.IMAGES_BUCKET.get(objectKey);

        if (!fileObj) {
          return json({ error: "Preview image not found in storage." }, 404);
        }

        const fileBytes = await fileObj.arrayBuffer();
        return new Response(fileBytes, {
          headers: { "Content-Type": contentType }
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Authorized Clean High-Resolution Image Download
    if (path === "/api/wishes/download" && method === "GET") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        const purchaseId = url.searchParams.get("purchaseId");

        if (!token || !purchaseId || !env.DB || !env.IMAGES_BUCKET) {
          return json({ error: "Unauthorized or storage not configured." }, 401);
        }

        const tokenHash = await hashToken(token);
        const session = await env.DB.prepare(
          "SELECT customer_id, expires_at FROM sessions WHERE token_hash = ?"
        ).bind(tokenHash).first() as any;

        if (!session || new Date(session.expires_at) < new Date()) {
          return json({ error: "Session expired." }, 401);
        }

        const purchase = await env.DB.prepare(
          "SELECT p.*, w.customer_id, w.is_advanced FROM purchases p JOIN wishes w ON p.wish_id = w.id WHERE p.id = ? AND p.customer_id = ?"
        ).bind(purchaseId, session.customer_id).first() as any;

        if (!purchase) {
          return json({ error: "Purchase not found or unauthorized access." }, 403);
        }

        const ext = purchase.is_advanced === 1 ? 'jpg' : 'png';
        const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
        const objectKey = `generated/${session.customer_id}/${purchase.wish_id}/${purchase.design_id}.${ext}`;
        const fileObj = await env.IMAGES_BUCKET.get(objectKey);

        if (!fileObj) {
          return json({ error: "Purchased high-resolution image file not found in storage." }, 404);
        }

        // Count only successful server-side file deliveries; this moves a person into Customers.
        await env.DB.batch([
          env.DB.prepare("UPDATE purchases SET successful_download_count = successful_download_count + 1, last_download_at = datetime('now') WHERE id = ? AND customer_id = ?").bind(purchaseId, session.customer_id),
          env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details) VALUES(?,?,'download',?)").bind("activity_"+generateSecureToken().substring(0,16),session.customer_id,"Downloaded purchased greeting "+purchase.design_id)
        ]);

        return new Response(fileObj.body, {
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="MyWarmWishes-Clean-${purchase.design_id}.${ext}"`
          }
        });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Public read-only delivery for blog images in the private R2 bucket.
    if (path === "/api/public/blog-image" && method === "GET") {
      if (!env.IMAGES_BUCKET) return json({error:"Image storage is not configured."},503);
      const key=url.searchParams.get("key")||"";
      if(!/^blog\/[A-Za-z0-9._-]+\.(?:jpg|png|webp)$/.test(key)) return json({error:"Invalid image key."},400);
      const object=await env.IMAGES_BUCKET.get(key);
      if(!object) return json({error:"Image not found."},404);
      return new Response(object.body,{headers:{"Content-Type":object.httpMetadata?.contentType||"application/octet-stream","Cache-Control":"public, max-age=86400","X-Content-Type-Options":"nosniff"}});
    }

    // Public published content and advertising configuration (no private admin data).
    if (path === "/api/public/content" && method === "GET") {
      try {
        if (!env.DB) return json({ posts: [], utilities: [], ads: {} });
        const posts = await env.DB.prepare("SELECT id,title,slug,excerpt,content,cover_image_url,category,published_at FROM blog_posts WHERE status='published' ORDER BY published_at DESC LIMIT 100").all();
        const utilities = await env.DB.prepare("SELECT id,title,slug,description,utility_type,target_url,config_json,sort_order FROM site_utilities WHERE is_published=1 ORDER BY sort_order ASC LIMIT 100").all();
        const rows = await env.DB.prepare("SELECT setting_key,setting_value FROM site_settings WHERE setting_key LIKE 'adsense_%'").all();
        const ads:Record<string,string> = {};
        for (const row of rows.results as any[]) ads[row.setting_key]=row.setting_value;
        const languageRow=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='greeting_languages'").first() as any;
        const languages=String(languageRow?.setting_value||"English,Hindi,Gujarati").split(",").map(x=>x.trim()).filter(Boolean);
        return json({posts:posts.results,utilities:utilities.results,ads,languages});
      } catch (err:any) { return json({error:err.message||"Unable to load public content."},500); }
    }

    // Public Pricing API endpoint
    if (path === "/api/pricing" && method === "GET") {
      try {
        if (!env.DB) {
          return json({ success: true, standardPrice: 5.0, advancedPrice: 10.0 });
        }
        const rows = await env.DB.prepare("SELECT service_type, price_inr FROM pricing").all();
        const pricingMap: Record<string, number> = {};
        for (const row of rows.results as any[]) {
          pricingMap[row.service_type] = row.price_inr;
        }
        return json({
          success: true,
          standardPrice: pricingMap['standard_greeting'] ?? 5.0,
          advancedPrice: pricingMap['advanced_edit'] ?? 10.0
        });
      } catch {
        return json({ success: true, standardPrice: 5.0, advancedPrice: 10.0 });
      }
    }

    // Save Konva Standard Greeting Exported Designs to R2 & D1 with strict 4-image validation & R2 delete cleanup
    if (path === "/api/wishes/save-standard" && method === "POST") {
      try {
        const auth = request.headers.get("Authorization");
        const token = auth && auth.split(" ")[1];
        if (!token || !env.DB || !env.IMAGES_BUCKET) {
          return json({ error: "Unauthorized or storage not configured." }, 401);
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
          message: string;
          designs: Array<{ designId: string; dataUrl: string }>;
        };

        if (!body.designs || !Array.isArray(body.designs) || body.designs.length !== 4) {
          return json({ error: "Exactly four design outputs are required." }, 400);
        }

        const expectedIds = ['des_1', 'des_2', 'des_3', 'des_4'];
        const receivedIds = body.designs.map(d => d.designId);
        const uniqueReceivedIds = new Set(receivedIds);

        if (uniqueReceivedIds.size !== 4 || !expectedIds.every(id => uniqueReceivedIds.has(id))) {
          return json({ error: "Exactly four unique expected design IDs (des_1, des_2, des_3, des_4) are required with no duplicates." }, 400);
        }

        let totalRequestSize = 0;
        for (const design of body.designs) {
          if (!expectedIds.includes(design.designId) || !design.dataUrl) {
            return json({ error: `Invalid design data or ID: ${design.designId}` }, 400);
          }
          if (!isValidPngDataUrl(design.dataUrl)) {
            return json({ error: `Design ${design.designId} is not a valid PNG image or missing PNG magic bytes header.` }, 400);
          }
          totalRequestSize += design.dataUrl.length;
        }

        if (totalRequestSize > 50 * 1024 * 1024) {
          return json({ error: "Total request payload size exceeds 50MB limit." }, 400);
        }

        const uploadedKeys: string[] = [];
        const wishId = "wish_std_" + generateSecureToken().substring(0, 12);

        try {
          for (const design of body.designs) {
            const base64Data = design.dataUrl.replace(/^data:image\/png;base64,/, "");
            const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0)).buffer;

            const objectKey = `generated/${session.customer_id}/${wishId}/${design.designId}.png`;
            await env.IMAGES_BUCKET.put(objectKey, buffer, {
              httpMetadata: { contentType: 'image/png' },
              customMetadata: { wishId, designId: design.designId, customerId: session.customer_id }
            });
            uploadedKeys.push(objectKey);
          }

          // Create D1 wish record only after all 4 uploads succeed
          await env.DB.batch([
            env.DB.prepare(
              "INSERT INTO wishes (id, customer_id, occasion, language, recipient_name, relationship, is_advanced, advanced_prompt) VALUES (?, ?, ?, ?, ?, ?, 0, ?)"
            ).bind(wishId, session.customer_id, body.occasion, body.language, body.recipientName, 'Standard Konva Greeting', body.message),
            env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details) VALUES(?,?,'greeting_generated',?)").bind("activity_"+generateSecureToken().substring(0,16),session.customer_id,body.occasion+" greeting generated in "+body.language)
          ]);

          return json({ success: true, wishId });
        } catch (uploadErr: any) {
          if (env.IMAGES_BUCKET && uploadedKeys.length > 0) {
            for (const key of uploadedKeys) {
              try {
                await env.IMAGES_BUCKET.delete(key);
              } catch {}
            }
          }
          return json({ error: uploadErr.message || "Failed to save standard greeting designs." }, 400);
        }
      } catch (err: any) {
        return json({ error: err.message || "Failed to save standard greeting." }, 500);
      }
    }

    // Strictly Atomic All-or-Nothing D1 Purchase Transaction via Native SQLite Constraints (`CHECK` and `UNIQUE`)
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
          wishId: string;
          designId: string;
          isAdvanced?: boolean;
        };

        if (!body.wishId || !body.designId) {
          return json({ error: "Wish ID and design ID are required." }, 400);
        }

        // 1. Look up wish in D1 using both wishId and authenticated customer's ID (prevent cross-customer purchase)
        const wish = await env.DB.prepare(
          "SELECT id, customer_id, is_advanced FROM wishes WHERE id = ? AND customer_id = ?"
        ).bind(body.wishId, session.customer_id).first() as any;

        if (!wish) {
          return json({ error: "Wish not found or unauthorized access." }, 403);
        }

        const isAdvancedWish = wish.is_advanced === 1;
        const serviceType = isAdvancedWish ? "advanced_edit" : "standard_greeting";

        // 2. Check if purchase already exists (idempotent re-download)
        const existingPurchase = await env.DB.prepare(
          "SELECT id FROM purchases WHERE customer_id = ? AND wish_id = ? AND design_id = ?"
        ).bind(session.customer_id, body.wishId, body.designId).first() as any;

        if (existingPurchase) {
          const customerBal = await env.DB.prepare("SELECT wallet_balance FROM customers WHERE id = ?").bind(session.customer_id).first() as any;
          return json({
            success: true,
            purchaseId: existingPurchase.id,
            newBalance: customerBal.wallet_balance,
            message: "Already purchased. Re-download is free."
          });
        }

        // 3. Verify private R2 file exists
        if (env.IMAGES_BUCKET) {
          const ext = isAdvancedWish ? 'jpg' : 'png';
          const objectKey = `generated/${session.customer_id}/${body.wishId}/${body.designId}.${ext}`;
          const fileObj = await env.IMAGES_BUCKET.get(objectKey);
          if (!fileObj) {
            return json({ error: "Design image file not found in private storage." }, 404);
          }
        }

        // 4. Obtain price from pricing table
        const priceRow = await env.DB.prepare(
          "SELECT price_inr FROM pricing WHERE service_type = ?"
        ).bind(serviceType).first() as any;

        if (!priceRow) {
          return json({ error: `Pricing configuration error for service type: ${serviceType}` }, 500);
        }
        const price = Number(priceRow.price_inr);

        const purchaseId = "pur_" + generateSecureToken().substring(0, 12);
        const ledgerId = "led_" + generateSecureToken().substring(0, 12);

        // 5. Strictly Atomic All-or-Nothing D1 batch transaction relying on native SQLite constraints:
        // - Statement 1: Insert purchase. If duplicate (customer_id, wish_id, design_id), UNIQUE constraint violation rolls back the batch.
        // - Statement 2: Update customer wallet balance (`wallet_balance = wallet_balance - ?`). If balance drops below 0, the table `CHECK (wallet_balance >= 0.0)` constraint fails with a native constraint exception, guaranteeing D1 rolls back the entire batch transaction automatically.
        // - Statement 3: Insert ledger entry. If any failure occurs, entire batch rolls back.
        try {
          await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO purchases (id, customer_id, wish_id, design_id, price_inr, downloaded_count)
               VALUES (?, ?, ?, ?, ?, 1)`
            ).bind(purchaseId, session.customer_id, body.wishId, body.designId, price),

            env.DB.prepare(
              `UPDATE customers 
               SET wallet_balance = wallet_balance - ?, updated_at = datetime('now') 
               WHERE id = ?`
            ).bind(price, session.customer_id),

            env.DB.prepare(
              `INSERT INTO wallet_ledger (id, customer_id, type, amount_inr, reference_id, notes)
               VALUES (?, ?, ?, ?, ?, ?)`
            ).bind(ledgerId, session.customer_id, isAdvancedWish ? "debit_advanced" : "debit_standard", price, purchaseId, `Purchase of greeting image ${body.designId}`),
            env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details) VALUES(?,?,'purchase',?)").bind("activity_"+generateSecureToken().substring(0,16),session.customer_id,"Purchased "+body.designId+" for INR "+price.toFixed(2))
          ]);
        } catch (txnErr: any) {
          // Check if unique constraint failed (simultaneous duplicate purchase request)
          const existing = await env.DB.prepare(
            "SELECT id FROM purchases WHERE customer_id = ? AND wish_id = ? AND design_id = ?"
          ).bind(session.customer_id, body.wishId, body.designId).first() as any;

          if (existing) {
            const customerBal = await env.DB.prepare("SELECT wallet_balance FROM customers WHERE id = ?").bind(session.customer_id).first() as any;
            return json({
              success: true,
              purchaseId: existing.id,
              newBalance: customerBal.wallet_balance
            });
          }
          return json({ error: txnErr.message || "Purchase transaction failed or rolled back due to insufficient balance / constraint violation." }, 400);
        }

        const updatedCustomer = await env.DB.prepare(
          "SELECT wallet_balance FROM customers WHERE id = ?"
        ).bind(session.customer_id).first() as any;

        return json({
          success: true,
          purchaseId,
          newBalance: updatedCustomer.wallet_balance
        });
      } catch (err: any) {
        return json({ error: err.message || "Purchase failed." }, 500);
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

    // Secure Admin Google Login Verification Endpoint
    if (path === "/api/admin/google-login" && method === "POST") {
      try {
        const body = await request.json() as { credential?: string; clientId?: string };
        if (!body.credential) {
          return json({ error: "Google ID token credential is required." }, 400);
        }
        if (!env.DB) {
          return json({ error: "Database not configured." }, 500);
        }

        // Verify Google ID token server-side via Google tokeninfo endpoint
        const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${body.credential}`);
        if (!googleRes.ok) {
          return json({ error: "Invalid or expired Google ID token." }, 401);
        }

        const tokenInfo = await googleRes.json() as any;
        if (!tokenInfo || !tokenInfo.email || (tokenInfo.email_verified !== true && tokenInfo.email_verified !== 'true')) {
          return json({ error: "Google account email not verified or invalid token info." }, 401);
        }

        // Check Issuer
        const iss = tokenInfo.iss;
        if (!iss || (iss !== 'https://accounts.google.com' && iss !== 'accounts.google.com')) {
          return json({ error: "Invalid Google token issuer." }, 401);
        }

        // Check Expiry
        const exp = Number(tokenInfo.exp);
        if (!exp || Date.now() >= exp * 1000) {
          return json({ error: "Google ID token has expired." }, 401);
        }

        // Check mandatory server-side GOOGLE_CLIENT_ID configuration
        if (!env.GOOGLE_CLIENT_ID || typeof env.GOOGLE_CLIENT_ID !== 'string' || !env.GOOGLE_CLIENT_ID.trim()) {
          return json({ error: "Server Google OAuth Client ID is not configured." }, 500);
        }

        // Strict Audience (aud) validation against server-side env only (never trust body.clientId)
        if (!tokenInfo.aud || tokenInfo.aud !== env.GOOGLE_CLIENT_ID.trim()) {
          return json({ error: "Invalid Google token audience (aud mismatch)." }, 401);
        }

        const email = tokenInfo.email.toLowerCase().trim();

        // Check if email belongs to an authorized admin user in DB
        const admin = await env.DB.prepare(
          "SELECT id, email, name FROM admin_users WHERE email = ?"
        ).bind(email).first() as any;

        if (!admin) {
          return json({ error: "Unauthorized Google account. This email is not registered as an administrator." }, 403);
        }

        const adminToken = generateSecureToken();
        const tokenHash = await hashToken(adminToken);
        const expiresAt = new Date(Date.now() + 86400000).toISOString();

        await env.DB.prepare(
          "INSERT INTO admin_sessions (id, admin_id, token_hash, expires_at) VALUES (?, ?, ?, ?)"
        ).bind("adm_sess_" + generateSecureToken().substring(0, 12), admin.id, tokenHash, expiresAt).run();

        return json({ success: true, adminToken, email: admin.email });
      } catch (err: any) {
        return json({ error: err.message || "Google admin authentication failed." }, 500);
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

    // Admin image upload: files remain private in R2 and are served only through the blog image route.
    if (path === "/api/admin/blog-image" && method === "POST") {
      if (!await verifyAdmin(request)) return json({ error: "Unauthorized admin request." }, 401);
      if (!env.IMAGES_BUCKET) return json({ error: "Image storage is not configured." }, 503);
      try {
        const body = await request.json() as { dataUrl?: string };
        const match = String(body.dataUrl || "").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) return json({ error: "Upload a JPEG, PNG or WebP image." }, 400);
        const mime=match[1], raw=atob(match[2]);
        if(raw.length>5*1024*1024) return json({error:"Image must be 5 MB or smaller."},400);
        const ext=mime==="image/png"?"png":mime==="image/webp"?"webp":"jpg";
        const key="blog/"+Date.now()+"-"+generateSecureToken().substring(0,12)+"."+ext;
        const imageBytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        await env.IMAGES_BUCKET.put(key,imageBytes.buffer as ArrayBuffer,{httpMetadata:{contentType:mime}});
        return json({success:true,imageUrl:"/api/public/blog-image?key="+encodeURIComponent(key)});
      } catch(err:any) { return json({error:err.message||"Image upload failed."},500); }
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
        const body = await request.json() as { action?: string; id?: string; provider_key?: string; provider_name?: string; role_description?: string; priority_rank?: number; is_enabled?: number; model_id?: string; api_base_url?: string };
        if (!env.DB) return json({ error: "Database not configured." }, 500);
        const providerAuth=request.headers.get("Authorization")||"";
        const providerTokenHash=await hashToken(providerAuth.split(" ")[1]||"");
        const adminSession=await env.DB.prepare("SELECT admin_id FROM admin_sessions WHERE token_hash=?").bind(providerTokenHash).first() as any;
        if (body.action === "add") {
          const key=String(body.provider_key||"").trim().toLowerCase().replace(/[^a-z0-9_-]/g,"_");
          const name=String(body.provider_name||"").trim(), role=String(body.role_description||"").trim(), model=String(body.model_id||"").trim(), base=String(body.api_base_url||"").trim();
          if(!/^[a-z0-9][a-z0-9_-]{1,49}$/.test(key)||!name||name.length>100||!role||role.length>300||!model||model.length>160||base.length>500) return json({error:"Enter a valid provider key, name, role and model ID."},400);
          if(await env.DB.prepare("SELECT id FROM ai_providers WHERE provider_key=?").bind(key).first()) return json({error:"That provider key already exists."},409);
          const rank=await env.DB.prepare("SELECT COALESCE(MAX(priority_rank),0)+1 AS n FROM ai_providers").first() as any;
          const id="provider_"+generateSecureToken().substring(0,16);
          await env.DB.prepare("INSERT INTO ai_providers(id,provider_key,provider_name,role_description,priority_rank,model_id,api_base_url,is_enabled) VALUES(?,?,?,?,?,?,?,0)").bind(id,key,name,role,rank?.n||1,model,base||null).run();
          await env.DB.prepare("INSERT INTO admin_audit_log(id,admin_id,action,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)").bind("audit_"+generateSecureToken().substring(0,16),adminSession?.admin_id||"admin","add_ai_provider","ai_provider",id,JSON.stringify({provider_key:key,provider_name:name})).run();
          return json({success:true,message:"Provider added. Server-side credentials and a compatible integration are still required before it can process greetings."});
        }
        if (body.action === "delete") {
          if(!body.id) return json({error:"Provider ID is required."},400);
          const found=await env.DB.prepare("SELECT provider_key,provider_name FROM ai_providers WHERE id=?").bind(body.id).first() as any;
          if(!found) return json({error:"Provider not found."},404);
          await env.DB.prepare("DELETE FROM ai_providers WHERE id=?").bind(body.id).run();
          await env.DB.prepare("INSERT INTO admin_audit_log(id,admin_id,action,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)").bind("audit_"+generateSecureToken().substring(0,16),adminSession?.admin_id||"admin","delete_ai_provider","ai_provider",body.id,JSON.stringify(found)).run();
          return json({success:true,message:"Provider deleted."});
        }
        if (!body.id || !Number.isInteger(Number(body.priority_rank)) || Number(body.priority_rank)<1 || Number(body.priority_rank)>1000) return json({error:"Choose a valid priority rank from 1 to 1000."},400);

        if (body.model_id !== undefined && (!String(body.model_id).trim() || String(body.model_id).length > 160)) return json({ error: "Enter a valid model ID (1–160 characters)." }, 400);
        await env.DB.prepare(
          "UPDATE ai_providers SET priority_rank = ?, is_enabled = ?, model_id = COALESCE(?, model_id), updated_at = datetime('now') WHERE id = ?"
        ).bind(body.priority_rank, body.is_enabled, body.model_id === undefined ? null : String(body.model_id).trim(), body.id).run();
        if (body.model_id !== undefined) {
          const provider = await env.DB.prepare("SELECT provider_key FROM ai_providers WHERE id=?").bind(body.id).first() as any;
          if (provider?.provider_key === "gemini") {
            await env.DB.prepare("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('greeting_image_model',?,datetime('now')) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=datetime('now')").bind(String(body.model_id).trim()).run();
          }
        }
        if (adminSession) await env.DB.prepare("INSERT INTO admin_audit_log(id,admin_id,action,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)").bind("audit_"+generateSecureToken().substring(0,16),adminSession.admin_id,"update_ai_provider","ai_provider",body.id,JSON.stringify({priority_rank:body.priority_rank,is_enabled:body.is_enabled,model_id:body.model_id||null})).run();

        return json({ success: true });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Get Pricing (Protected)
    if (path === "/api/admin/pricing" && method === "GET") {
      if (!await verifyAdmin(request)) {
        return json({ error: "Unauthorized admin request." }, 401);
      }
      try {
        if (!env.DB) return json({ pricing: [] });
        const res = await env.DB.prepare("SELECT service_type, price_inr FROM pricing").all();
        return json({ success: true, pricing: res.results });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    // Admin Update Pricing (Protected with strict validation)
    if (path === "/api/admin/pricing" && method === "POST") {
      if (!await verifyAdmin(request)) {
        return json({ error: "Unauthorized admin request." }, 401);
      }
      try {
        const body = await request.json() as { service_type: string; price_inr: number };
        if (!env.DB || !body.service_type || body.price_inr === undefined) {
          return json({ error: "Invalid parameters." }, 400);
        }

        const validServiceTypes = ['standard_greeting', 'advanced_edit'];
        if (!validServiceTypes.includes(body.service_type)) {
          return json({ error: "Invalid service type." }, 400);
        }

        const price = Number(body.price_inr);
        if (isNaN(price) || !isFinite(price) || price < 0 || price > 10000) {
          return json({ error: "Price must be a valid non-negative amount between ₹0 and ₹10,000." }, 400);
        }

        await env.DB.prepare(
          "UPDATE pricing SET price_inr = ?, updated_at = datetime('now') WHERE service_type = ?"
        ).bind(price, body.service_type).run();
        const auth = request.headers.get("Authorization") || "";
        const tokenHash = await hashToken(auth.split(" ")[1] || "");
        const adminSession = await env.DB.prepare("SELECT admin_id FROM admin_sessions WHERE token_hash=?").bind(tokenHash).first() as any;
        if (adminSession) await env.DB.prepare("INSERT INTO admin_audit_log(id,admin_id,action,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)").bind("audit_"+generateSecureToken().substring(0,16),adminSession.admin_id,"update_pricing","pricing",body.service_type,JSON.stringify({price_inr:price})).run();

        return json({ success: true });
      } catch (err: any) {
        return json({ error: err.message || "Failed to update pricing." }, 500);
      }
    }

    // Admin portal: dashboard, lead/customer segmentation, content, utilities, site settings and audit log.
    if (path === "/api/admin/portal" && (method === "GET" || method === "POST")) {
      if (!await verifyAdmin(request)) return json({ error: "Unauthorized admin request." }, 401);
      if (!env.DB) return json({ error: "Database not configured." }, 500);
      try {
        if (method === "GET") {
          const view = url.searchParams.get("view") || "dashboard";
          if (view === "dashboard") {
            const metrics = await env.DB.prepare(`
              SELECT
                (SELECT COUNT(*) FROM customers) AS registered_users,
                (SELECT COUNT(*) FROM wishes) AS greetings_generated,
                (SELECT COUNT(DISTINCT w.customer_id) FROM wishes w WHERE NOT EXISTS (SELECT 1 FROM purchases p WHERE p.customer_id=w.customer_id AND p.successful_download_count > 0)) AS leads,
                (SELECT COUNT(DISTINCT customer_id) FROM purchases WHERE successful_download_count > 0) AS customers,
                (SELECT COALESCE(SUM(successful_download_count),0) FROM purchases) AS successful_downloads,
                (SELECT COALESCE(SUM(price_inr),0) FROM purchases) AS recorded_revenue,
                (SELECT COUNT(*) FROM blog_posts WHERE status='published') AS published_posts,
                (SELECT COUNT(*) FROM site_utilities WHERE is_published=1) AS published_utilities
            `).first();
            const recent = await env.DB.prepare("SELECT id, action, target_type, target_id, created_at FROM admin_audit_log ORDER BY created_at DESC LIMIT 12").all();
            const targetRow = await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='admin_customer_alert_target'").first() as any;
            return json({ metrics: { ...(metrics as any), customer_milestone_target: Number(targetRow?.setting_value || 100) }, recent: recent.results });
          }
          if (view === "users__leads" || view === "users_leads") {
            const rows = await env.DB.prepare(`
              SELECT c.id,c.customer_number,c.name,c.email,c.mobile,c.wallet_balance,c.created_at,c.last_login_at,c.last_login_location,
                (SELECT COUNT(*) FROM wishes w WHERE w.customer_id=c.id) AS greeting_count,
                (SELECT COALESCE(SUM(p.successful_download_count),0) FROM purchases p WHERE p.customer_id=c.id) AS download_count,
                ROUND(c.wallet_balance - COALESCE((SELECT SUM(CASE WHEN l.type IN ('recharge_webhook','refund','admin_credit') THEN l.amount_inr WHEN l.type IN ('debit_standard','debit_advanced') THEN -l.amount_inr ELSE 0 END) FROM wallet_ledger l WHERE l.customer_id=c.id AND COALESCE(l.effective_at,l.created_at) >= strftime('%Y-01-01',datetime('now','+05:30'))),0),2) AS opening_balance,
                ROUND(COALESCE((SELECT SUM(amount_inr) FROM wallet_ledger l WHERE l.customer_id=c.id AND l.type IN ('debit_standard','debit_advanced') AND COALESCE(l.effective_at,l.created_at) >= strftime('%Y-01-01',datetime('now','+05:30'))),0),2) AS used_balance,
                ROUND(COALESCE((SELECT SUM(amount_inr) FROM wallet_ledger l WHERE l.customer_id=c.id AND l.type='refund' AND COALESCE(l.effective_at,l.created_at) >= strftime('%Y-01-01',datetime('now','+05:30'))),0),2) AS refunded_balance,
                ROUND(c.wallet_balance,2) AS closing_balance
              FROM customers c
              ORDER BY c.created_at DESC LIMIT 1000
            `).all();
            return json({ records: rows.results });
          }
          if (view === "customers") {
            const rows = await env.DB.prepare(`
              SELECT c.id,c.customer_number,c.name,c.email,c.mobile,c.wallet_balance,c.created_at,c.last_login_at,c.last_login_location,
                (SELECT COUNT(*) FROM wishes w WHERE w.customer_id=c.id) AS greeting_count,
                (SELECT COALESCE(SUM(p.successful_download_count),0) FROM purchases p WHERE p.customer_id=c.id) AS download_count,
                ROUND(c.wallet_balance - COALESCE((SELECT SUM(CASE WHEN l.type IN ('recharge_webhook','refund','admin_credit') THEN l.amount_inr WHEN l.type IN ('debit_standard','debit_advanced') THEN -l.amount_inr ELSE 0 END) FROM wallet_ledger l WHERE l.customer_id=c.id AND COALESCE(l.effective_at,l.created_at) >= strftime('%Y-01-01',datetime('now','+05:30'))),0),2) AS opening_balance,
                ROUND(COALESCE((SELECT SUM(amount_inr) FROM wallet_ledger l WHERE l.customer_id=c.id AND l.type IN ('debit_standard','debit_advanced') AND COALESCE(l.effective_at,l.created_at) >= strftime('%Y-01-01',datetime('now','+05:30'))),0),2) AS used_balance,
                ROUND(COALESCE((SELECT SUM(amount_inr) FROM wallet_ledger l WHERE l.customer_id=c.id AND l.type='refund' AND COALESCE(l.effective_at,l.created_at) >= strftime('%Y-01-01',datetime('now','+05:30'))),0),2) AS refunded_balance,
                ROUND(c.wallet_balance,2) AS closing_balance
              FROM customers c
              WHERE EXISTS (SELECT 1 FROM purchases p WHERE p.customer_id=c.id AND p.successful_download_count>0)
              ORDER BY c.created_at DESC LIMIT 500
            `).all();
            return json({ records: rows.results });
          }
          if (view === "customer_activity") {
            const customerId=url.searchParams.get("customer_id")||"";
            if(!customerId) return json({error:"User ID is required."},400);
            const customer=await env.DB.prepare("SELECT id,customer_number,name,email,wallet_balance,created_at,last_login_at,last_login_location FROM customers WHERE id=?").bind(customerId).first();
            if(!customer) return json({error:"User not found."},404);
            const activity=await env.DB.prepare("SELECT id,activity_type,details,occurred_at FROM customer_activity WHERE customer_id=? ORDER BY occurred_at DESC LIMIT 200").bind(customerId).all();
            const ledger=await env.DB.prepare("SELECT id,type,amount_inr,notes,COALESCE(effective_at,created_at) AS effective_at,created_at FROM wallet_ledger WHERE customer_id=? ORDER BY COALESCE(effective_at,created_at) DESC LIMIT 200").bind(customerId).all();
            const wishes=await env.DB.prepare("SELECT id,occasion,language,recipient_name,created_at FROM wishes WHERE customer_id=? ORDER BY created_at DESC LIMIT 100").bind(customerId).all();
            const purchases=await env.DB.prepare("SELECT id,wish_id,design_id,price_inr,successful_download_count,last_download_at,created_at FROM purchases WHERE customer_id=? ORDER BY created_at DESC LIMIT 100").bind(customerId).all();
            return json({customer,activity:activity.results,ledger:ledger.results,wishes:wishes.results,purchases:purchases.results});
          }
          if (view === "blog") {
            const rows = await env.DB.prepare("SELECT * FROM blog_posts ORDER BY updated_at DESC LIMIT 200").all();
            return json({ posts: rows.results });
          }
          if (view === "utilities") {
            const rows = await env.DB.prepare("SELECT * FROM site_utilities ORDER BY sort_order ASC, created_at DESC LIMIT 200").all();
            return json({ utilities: rows.results });
          }
          if (view === "adsense" || view === "settings") {
            const rows = await env.DB.prepare("SELECT setting_key,setting_value FROM site_settings").all();
            const settings: Record<string,string> = {};
            for (const row of rows.results as any[]) settings[row.setting_key]=row.setting_value;
            return json({ settings });
          }
          if (view === "audit_log") {
            const rows = await env.DB.prepare("SELECT id,action,target_type,target_id,details_json,created_at FROM admin_audit_log ORDER BY created_at DESC LIMIT 300").all();
            return json({ logs: rows.results });
          }
          return json({ error: "Unknown admin view." }, 400);
        }

        const body = await request.json() as any;
        const action = String(body.action || "");
        const adminAuth = request.headers.get("Authorization") || "";
        const rawToken = adminAuth.split(" ")[1] || "";
        const tokenHash = await hashToken(rawToken);
        const adminSession = await env.DB.prepare("SELECT admin_id FROM admin_sessions WHERE token_hash=?").bind(tokenHash).first() as any;
        const adminId = adminSession?.admin_id || "admin";
        const audit = async (name:string,type:string|null,id:string|null,details:any={}) => {
          await env.DB!.prepare("INSERT INTO admin_audit_log(id,admin_id,action,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)")
            .bind("audit_"+generateSecureToken().substring(0,16),adminId,name,type,id,JSON.stringify(details)).run();
        };
        if (action === "save_blog_post") {
          const p=body.post || {};
          const title=String(p.title||"").trim(), slug=String(p.slug||"").trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-|-$/g,"");
          if(!title || !slug) return json({error:"Blog title and URL slug are required."},400);
          const id=String(p.id||("post_"+generateSecureToken().substring(0,16)));
          const status=p.status==="published"?"published":"draft";
          await env.DB.prepare(`INSERT INTO blog_posts(id,title,slug,excerpt,content,cover_image_url,category,seo_title,seo_description,status,published_at,updated_at)
            VALUES(?,?,?,?,?,?,?,?,?,?,CASE WHEN ?='published' THEN datetime('now') ELSE NULL END,datetime('now'))
            ON CONFLICT(id) DO UPDATE SET title=excluded.title,slug=excluded.slug,excerpt=excluded.excerpt,content=excluded.content,cover_image_url=excluded.cover_image_url,category=excluded.category,seo_title=excluded.seo_title,seo_description=excluded.seo_description,status=excluded.status,published_at=CASE WHEN excluded.status='published' THEN COALESCE(blog_posts.published_at,datetime('now')) ELSE NULL END,updated_at=datetime('now')`)
            .bind(id,title,slug,p.excerpt||"",p.content||"",p.cover_image_url||"",p.category||"",p.seo_title||"",p.seo_description||"",status,status).run();
          await audit("save_blog_post","blog_post",id,{title,status});
          return json({success:true,message:"Blog post saved."});
        }
        if (action === "toggle_blog_post") {
          await env.DB.prepare("UPDATE blog_posts SET status=?,published_at=CASE WHEN ?='published' THEN COALESCE(published_at,datetime('now')) ELSE NULL END,updated_at=datetime('now') WHERE id=?")
            .bind(body.status==="published"?"published":"draft",body.status==="published"?"published":"draft",body.id).run();
          await audit("toggle_blog_post","blog_post",body.id,{status:body.status});
          return json({success:true,message:"Blog publication status updated."});
        }
        if (action === "delete_blog_post") {
          await env.DB.prepare("DELETE FROM blog_posts WHERE id=?").bind(body.id).run();
          await audit("delete_blog_post","blog_post",body.id);
          return json({success:true,message:"Blog post deleted."});
        }
        if (action === "save_utility") {
          const u=body.utility||{}, title=String(u.title||"").trim(), slug=String(u.slug||"").trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-|-$/g,"");
          if(!title||!slug) return json({error:"Utility title and slug are required."},400);
          const id=String(u.id||("util_"+generateSecureToken().substring(0,16)));
          await env.DB.prepare(`INSERT INTO site_utilities(id,title,slug,description,utility_type,target_url,config_json,sort_order,is_published,updated_at)
            VALUES(?,?,?,?,?,?,?,?,?,datetime('now')) ON CONFLICT(id) DO UPDATE SET title=excluded.title,slug=excluded.slug,description=excluded.description,utility_type=excluded.utility_type,target_url=excluded.target_url,config_json=excluded.config_json,sort_order=excluded.sort_order,is_published=excluded.is_published,updated_at=datetime('now')`)
            .bind(id,title,slug,u.description||"",u.utility_type||"link",u.target_url||"",u.config_json||null,Number(u.sort_order)||0,u.is_published?1:0).run();
          await audit("save_utility","utility",id,{title});
          return json({success:true,message:"Utility saved."});
        }
        if (action === "toggle_utility") {
          await env.DB.prepare("UPDATE site_utilities SET is_published=?,updated_at=datetime('now') WHERE id=?").bind(body.is_published?1:0,body.id).run();
          await audit("toggle_utility","utility",body.id,{is_published:body.is_published});
          return json({success:true,message:"Utility visibility updated."});
        }
        if (action === "delete_utility") {
          await env.DB.prepare("DELETE FROM site_utilities WHERE id=?").bind(body.id).run();
          await audit("delete_utility","utility",body.id);
          return json({success:true,message:"Utility deleted."});
        }
        if (action === "delete_audit_entry") {
          await env.DB.prepare("DELETE FROM admin_audit_log WHERE id=?").bind(body.id).run();
          return json({success:true,message:"Audit entry deleted."});
        }
        if (action === "clear_audit_log") {
          await env.DB.prepare("DELETE FROM admin_audit_log").run();
          await audit("clear_audit_log","audit_log",null,{cleared:true});
          return json({success:true,message:"Audit log cleared."});
        }
        if (action === "refund_wallet") {
          const customerId=String(body.customer_id||"");
          const amount=Number(body.amount_inr);
          const reason=String(body.reason||"").trim();
          const effectiveDate=String(body.effective_date||"");
          const indiaToday=new Date(Date.now()+330*60*1000).toISOString().slice(0,10);
          const parsedDate=new Date(effectiveDate+"T12:00:00+05:30");
          if(!customerId || !Number.isFinite(amount) || amount<=0 || amount>1000000 || !reason || reason.length>500 || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0,10)!==effectiveDate || effectiveDate>indiaToday) return json({error:"Enter a valid refund date no later than today, user, amount and reason."},400);
          const customer=await env.DB.prepare("SELECT id FROM customers WHERE id=?").bind(customerId).first();
          if(!customer) return json({error:"User not found."},404);
          const ledgerId="led_"+generateSecureToken().substring(0,16);
          const activityId="activity_"+generateSecureToken().substring(0,16);
          await env.DB.batch([
            env.DB.prepare("UPDATE customers SET wallet_balance=wallet_balance+?,updated_at=datetime('now') WHERE id=?").bind(amount,customerId),
            env.DB.prepare("INSERT INTO wallet_ledger(id,customer_id,type,amount_inr,reference_id,notes,effective_at) VALUES(?,?, 'refund', ?, ?, ?, ?)").bind(ledgerId,customerId,amount,ledgerId,reason,effectiveDate+" 12:00:00"),
            env.DB.prepare("INSERT INTO customer_activity(id,customer_id,activity_type,details,occurred_at) VALUES(?,?,'wallet_refund',?,?)").bind(activityId,customerId,"INR "+amount.toFixed(2)+" refund: "+reason,effectiveDate+" 12:00:00")
          ]);
          await audit("refund_wallet","customer",customerId,{amount_inr:amount,effective_date:effectiveDate,reason});
          return json({success:true,message:"Wallet refund credited and recorded in the ledger."});
        }
        if (action === "delete_customer") {
          if (!body.id) return json({error:"Customer ID is required."},400);
          const customer = await env.DB.prepare("SELECT id,email,name FROM customers WHERE id=?").bind(body.id).first() as any;
          if (!customer) return json({error:"Customer not found."},404);
          await env.DB.prepare("DELETE FROM customers WHERE id=?").bind(body.id).run();
          await audit("delete_customer","customer",body.id,{email:customer.email,name:customer.name});
          return json({success:true,message:"Customer account and linked data deleted."});
        }
        if (action === "save_settings") {
          const allowed = new Set(["adsense_publisher_id","adsense_enabled","adsense_auto_ads","adsense_desktop_enabled","adsense_mobile_enabled","adsense_header_slot","adsense_content_slot","adsense_footer_slot","admin_customer_alert_target","greeting_languages","greeting_image_model"]);
          const entries = Object.entries((body.settings || {}) as Record<string, any>).filter(([k, v]) => allowed.has(k) && typeof v === "string" && v.length <= 1000) as [string, string][];
          for (const [k,v] of entries) {
            if (k === "admin_customer_alert_target" && (!/^\d+$/.test(v) || Number(v)<1 || Number(v)>10000000)) return json({error:"Customer milestone target must be a whole number between 1 and 10,000,000."},400);
            if (k === "adsense_publisher_id" && v !== "" && !/^ca-pub-[0-9]{10,20}$/.test(v)) return json({error:"Enter a valid AdSense publisher ID beginning with ca-pub-."},400);
            if (k === "greeting_languages") {
              const languages=v.split(",").map(x=>x.trim()).filter(Boolean);
              const supported=new Set(["English","Hindi","Gujarati","Marathi","Bengali","Tamil","Telugu","Kannada","Malayalam","Punjabi","Urdu","Arabic","French","Spanish","German","Italian","Portuguese","Japanese","Chinese","Korean","Nepali","Sanskrit"]);
              if (!languages.length || languages.some(x=>!supported.has(x)) || new Set(languages).size!==languages.length) return json({error:"Choose one or more languages from the available list."},400);
            }
            if (k === "greeting_image_model" && (!v.trim() || v.length>160)) return json({error:"Enter a valid image model ID."},400);
            if (["adsense_enabled","adsense_auto_ads","adsense_desktop_enabled","adsense_mobile_enabled"].includes(k) && !["0","1"].includes(v)) return json({error:"AdSense switches must be 0 or 1."},400);
          }
          for (const [k,v] of entries) {
            await env.DB.prepare("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=datetime('now')").bind(k,v).run();
            if (k === "greeting_image_model") await env.DB.prepare("UPDATE ai_providers SET model_id=?,updated_at=datetime('now') WHERE provider_key='gemini'").bind(v).run();
          }
          await audit("save_settings","site_settings",null,{keys:entries.map(x=>x[0])});
          return json({success:true,message:"Site settings saved."});
        }
        return json({error:"Unknown admin action."},400);
      } catch (err:any) {
        return json({error:err.message||"Admin portal request failed."},500);
      }
    }

    // Read-Only Admin Schema Verification from sqlite_master
    if (path === "/api/admin/schema-check" && method === "GET") {
      if (!await verifyAdmin(request)) {
        return json({ error: "Unauthorized admin request." }, 401);
      }
      try {
        if (!env.DB) return json({ error: "Database not configured." }, 500);

        const customersRow = await env.DB.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='customers'").first() as any;
        const indexesRes = await env.DB.prepare("SELECT name, sql FROM sqlite_master WHERE type='index'").all();
        const tablesRes = await env.DB.prepare("SELECT name, sql FROM sqlite_master WHERE type='table'").all();

        const customersSql = customersRow?.sql || '';
        const hasWalletCheck = customersSql.includes('CHECK (wallet_balance >= 0.0)') || customersSql.includes('CHECK(wallet_balance >= 0.0)') || customersSql.includes('wallet_balance >= 0');

        const indexes = indexesRes.results as any[];
        const uniqueIdx = indexes.find(idx => idx.name === 'idx_purchases_customer_wish_design');
        const hasUniqueIndex = Boolean(uniqueIdx && uniqueIdx.sql && uniqueIdx.sql.toUpperCase().includes('UNIQUE'));

        const tables = tablesRes.results as any[];
        const purchasesTable = tables.find(t => t.name === 'purchases');
        const ledgerTable = tables.find(t => t.name === 'wallet_ledger');

        const hasPurchasesFk = Boolean(purchasesTable?.sql && purchasesTable.sql.includes('FOREIGN KEY'));
        const hasLedgerFk = Boolean(ledgerTable?.sql && ledgerTable.sql.includes('FOREIGN KEY'));

        return json({
          database_name: "mywarmwishes-db",
          database_id: "49e02b32-02e6-454a-a295-a70b692d1b5a",
          customers_create_table_sql: customersSql,
          checks: {
            wallet_balance_check_present: hasWalletCheck,
            idx_purchases_customer_wish_design_is_unique: hasUniqueIndex,
            purchases_foreign_keys_present: hasPurchasesFk,
            wallet_ledger_foreign_keys_present: hasLedgerFk
          },
          all_indexes: indexes,
          all_tables: tables.map(t => ({ name: t.name, sql: t.sql }))
        });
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
