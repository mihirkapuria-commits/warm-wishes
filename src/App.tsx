/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { KonvaGreetingDesigner } from './components/KonvaGreetingDesigner';
import { AdminPortal } from './components/AdminPortal';
import { HomePage } from './components/HomePage';
import {
  Heart,
  Sparkles,
  Gift,
  Cake,
  Shield,
  CreditCard,
  User,
  LogIn,
  LogOut,
  Camera,
  Download,
  Copy,
  Check,
  Globe,
  Settings,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  History,
  Lock,
  Layers,
  HelpCircle,
  FileText,
  X,
  Volume2,
  VolumeX,
  Menu,
  Eye,
  EyeOff,
  Wallet
} from 'lucide-react';

interface DesignOption {
  id: string;
  styleName: string;
  tagline: string;
  message: string;
  previewUrl: string;
}

interface CustomerProfile {
  id: string;
  email: string;
  name: string;
  balance: number;
}

function normalizeCustomer(raw: any): CustomerProfile | null {
  if (!raw || (!raw.email && !raw.name)) return null;
  const parsedBalance = Number(raw.balance ?? raw.wallet_balance ?? 0);
  return {
    id: String(raw.id || raw.email || 'customer'),
    email: String(raw.email || ''),
    name: raw.name ? String(raw.name) : String(raw.email || 'Account').split('@')[0],
    balance: Number.isFinite(parsedBalance) ? parsedBalance : 0,
  };
}

function PreviewImage({ previewUrl, token }: { previewUrl: string; token: string | null }) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  useEffect(() => {
    if (previewUrl && token) {
      fetch(previewUrl, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.blob())
        .then(blob => setImgSrc(URL.createObjectURL(blob)))
        .catch(() => {});
    }
  }, [previewUrl, token]);

  if (!imgSrc) {
    return <div className="w-full h-48 bg-slate-800 rounded-xl flex items-center justify-center text-xs text-slate-400">Loading AI Generated Preview...</div>;
  }
  return <img src={imgSrc} alt="AI Generated Preview" className="w-full h-48 object-cover rounded-xl shadow-md border border-slate-700" />;
}

function WishThumbnail({ wish, customerId, token }: { wish: any; customerId: string; token: string | null }) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (wish && customerId && token) {
      const previewUrl = `/api/wishes/preview?customer=${customerId}&wish=${wish.id}&design=des_1&type=${wish.is_advanced ? 'adv' : 'std'}`;
      fetch(previewUrl, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (res.ok) return res.blob();
          throw new Error('Preview failed');
        })
        .then(blob => setImgSrc(URL.createObjectURL(blob)))
        .catch(() => setLoadFailed(true));
    }
  }, [wish, customerId, token]);

  if (loadFailed || !imgSrc) {
    return (
      <div className="w-full h-44 bg-gradient-to-br from-[#FAF7F2] to-[#F3E7E5] rounded-2xl flex flex-col items-center justify-center text-center p-4 border border-[#C6A56B]/20 shadow-inner">
        <Sparkles className="w-8 h-8 text-[#C6A56B] mb-1" />
        <p className="text-sm font-playfair font-bold text-[#452B3F]">{wish.occasion}</p>
        <p className="text-xs text-[#333039]/70">For {wish.recipient_name}</p>
      </div>
    );
  }

  return (
    <div className="w-full h-44 rounded-2xl overflow-hidden bg-[#FAF7F2] border border-[#C6A56B]/20 shadow-xs relative">
      <img src={imgSrc} alt={`${wish.occasion} greeting for ${wish.recipient_name}`} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
      <div className="absolute bottom-2 left-3 right-3 text-white text-xs font-semibold truncate">
        {wish.occasion} • {wish.recipient_name}
      </div>
    </div>
  );
}

function PriceCard({ serviceType, initialPrice, onSave }: { serviceType: string; initialPrice: number; onSave: (type: string, price: number) => void }) {
  const [val, setVal] = useState(initialPrice.toString());
  useEffect(() => { setVal(initialPrice.toString()); }, [initialPrice]);
  return (
    <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3">
      <div>
        <p className="font-bold text-slate-900 text-sm capitalize">{serviceType.replace('_', ' ')}</p>
        <p className="text-xs text-slate-500">Current Saved Price: ₹{initialPrice}</p>
      </div>
      <div className="flex gap-2">
        <input
          type="number"
          min="0"
          max="10000"
          step="0.5"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
        />
        <button
          onClick={() => onSave(serviceType, parseFloat(val))}
          className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
        >
          Save Price
        </button>
      </div>
    </div>
  );
}

function AdSenseSlot({ publisher, slot, enabled=true }: { publisher:string; slot:string; enabled?:boolean }) {
  useEffect(() => {
    if (!enabled || !publisher || !slot) return;
    try {
      const w = window as any;
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {}
  }, [publisher,slot,enabled]);
  if (!enabled || !publisher || !slot) return null;
  return <div className="my-6 min-h-[90px] overflow-hidden text-center"><ins className="adsbygoogle" style={{display:'block'}} data-ad-client={publisher} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" /></div>;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'create' | 'occasions' | 'wallet' | 'admin' | 'about' | 'privacy' | 'contact' | 'blog' | 'utilities'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const navigateTo = (tab: typeof activeTab) => {
    setActiveTab(tab);
    scrollToTop();
  };

  useEffect(() => {
    scrollToTop();
  }, [activeTab]);

  // Customer Auth state
  const [authToken, setAuthToken] = useState<string | null>(localStorage.getItem('mww_token'));
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [countryCodeInput, setCountryCodeInput] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Wallet Topup state
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('100');
  const [ledger, setLedger] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [wishes, setWishes] = useState<any[]>([]);
  const [dashboardSubTab, setDashboardSubTab] = useState<'wallet' | 'creations' | 'purchases'>('wallet');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [wishToDelete, setWishToDelete] = useState<any | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [editingWishId, setEditingWishId] = useState<string | null>(null);

  const handleContinueEditing = (wish: any) => {
    setEditingWishId(wish.id);
    setOccasion(wish.occasion || 'Birthday');
    setLanguage(wish.language || 'English');
    setRecipientName(wish.recipient_name || '');
    setRelationship(wish.relationship || 'Friend / Family');
    setIsAdvanced(wish.is_advanced === 1);
    setAdvancedPrompt(wish.advanced_prompt || '');
    setCustomGreetingMessage(wish.advanced_prompt || 'May all your dreams come true, good health, happiness and success always.');
    setActiveTab('create');
  };

  // Create Greeting state
  const [occasion, setOccasion] = useState('Birthday');
  const [language, setLanguage] = useState('English');
  const [recipientName, setRecipientName] = useState('');
  const [relationship, setRelationship] = useState('Friend / Family');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoQualityWarning, setPhotoQualityWarning] = useState(false);
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [advancedPrompt, setAdvancedPrompt] = useState('');
  const [advancedWarningModal, setAdvancedWarningModal] = useState(false);
  const [customGreetingMessage, setCustomGreetingMessage] = useState('May all your dreams come true, good health, happiness and success always.');

  // Generation & Designs
  const [generating, setGenerating] = useState(false);
  const [designs, setDesigns] = useState<DesignOption[]>([]);
  const [selectedDesign, setSelectedDesign] = useState<DesignOption | null>(null);
  const [regenerateWarningModal, setRegenerateWarningModal] = useState(false);
  const [successModal, setSuccessModal] = useState(false);
  const [latestPurchaseId, setLatestPurchaseId] = useState<string | null>(null);
  const [currentWishId, setCurrentWishId] = useState<string | null>(null);

  // Admin state
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem('mww_admin_token'));
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [aiProviders, setAiProviders] = useState<any[]>([]);
  const [adminPricing, setAdminPricing] = useState<any[]>([]);
  const [publicContent, setPublicContent] = useState<any>({ posts: [], utilities: [], ads: {} });
  const [selectedBlogPost, setSelectedBlogPost] = useState<any>(null);

  useEffect(() => {
    fetch('/api/public/content').then(r => r.json()).then(d => {
      if (d && !d.error) setPublicContent(d);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const ads = publicContent.ads || {};
    const publisher = String(ads.adsense_publisher_id || '');
    const isDesktop = window.matchMedia('(min-width: 768px)').matches;
    const deviceEnabled = isDesktop ? ads.adsense_desktop_enabled === '1' : ads.adsense_mobile_enabled === '1';
    const hasSlots = Boolean(ads.adsense_header_slot || ads.adsense_content_slot || ads.adsense_footer_slot);
    if (ads.adsense_enabled !== '1' || !deviceEnabled || (ads.adsense_auto_ads !== '1' && !hasSlots) || !/^ca-pub-[0-9]{10,20}$/.test(publisher)) return;
    const existing = document.querySelector('script[data-mww-adsense="true"]');
    if (existing) return;
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.mwwAdsense = 'true';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(publisher);
    document.head.appendChild(script);
    return () => { /* Keep the AdSense loader for the current page session. */ };
  }, [publicContent.ads]);

  // Load customer profile and wallet
  useEffect(() => {
    if (authToken) {
      fetch('/api/wallet', {
        headers: { Authorization: `Bearer ${authToken}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            const normalized = normalizeCustomer(data.customer || data.user);
            if (normalized) {
              setCustomer(normalized);
            }
            setLedger(data.ledger || []);
            setPurchases(data.purchases || []);
            setWishes(data.wishes || []);
          } else {
            localStorage.removeItem('mww_token');
            setAuthToken(null);
            setCustomer(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('mww_token');
          setAuthToken(null);
          setCustomer(null);
        });
    }
  }, [authToken]);

  const handleDeleteWish = async () => {
    if (!wishToDelete || !authToken) return;
    setDeleteError('');
    try {
      const res = await fetch('/api/wishes/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ wishId: wishToDelete.id })
      });
      const data = await res.json();
      if (data.success) {
        setWishes(prev => prev.filter(w => w.id !== wishToDelete.id));
        setDeleteModalOpen(false);
        setWishToDelete(null);
      } else {
        setDeleteError(data.error || 'Failed to delete saved design.');
      }
    } catch {
      setDeleteError('Network error while deleting design.');
    }
  };

  const handleSecureDownload = async (purchaseId: string) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`/api/wishes/download?purchaseId=${purchaseId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `MyWarmWishes-Greeting-${purchaseId}.jpg`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      } else {
        const data = await res.json();
        alert(data.error || 'Download verification failed.');
      }
    } catch {
      alert('Network error during download.');
    }
  };

  // Load admin providers and pricing if admin
  useEffect(() => {
    if (adminToken || activeTab === 'admin') {
      fetch('/api/admin/providers', {
        headers: { Authorization: `Bearer ${adminToken || ''}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.providers) {
            setAiProviders(data.providers);
          }
        })
        .catch(() => {});

      fetch('/api/admin/pricing', {
        headers: { Authorization: `Bearer ${adminToken || ''}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.success && data.pricing) {
            setAdminPricing(data.pricing);
          }
        })
        .catch(() => {});
    }
  }, [adminToken, activeTab]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'signup') {
      if (!nameInput.trim()) {
        setAuthError('Full name is required.');
        return;
      }
      if (passwordInput.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
      const cleanPhone = phoneInput.replace(/\D/g, '');
      if (!cleanPhone || cleanPhone.length < 7 || cleanPhone.length > 15) {
        setAuthError('Please enter a valid phone number (7 to 15 digits).');
        return;
      }
    }
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput,
          password: passwordInput,
          name: nameInput,
          mobile: authMode === 'signup' ? `${countryCodeInput} ${phoneInput.trim()}` : undefined
        })
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem('mww_token', data.token);
        const normalized = normalizeCustomer(data.customer || data.user || { email: emailInput, name: nameInput, balance: 0 });
        if (normalized) {
          setCustomer(normalized);
        }
        setAuthToken(data.token);
        setAuthModalOpen(false);
        setEmailInput('');
        setPasswordInput('');
        setConfirmPasswordInput('');
        setNameInput('');
        setPhoneInput('');
        setCountryCodeInput('+91');
      } else {
        setAuthError(data.error || 'Authentication failed.');
      }
    } catch {
      setAuthError('Connection error. Please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('mww_token');
    setAuthToken(null);
    setCustomer(null);
    setActiveTab('home');
  };

  const handleTopUp = () => {
    alert('Wallet recharge via payment gateway is currently under integration. Please check back soon or contact support for test recharges.');
    setTopUpModalOpen(false);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size < 15000) {
        setPhotoQualityWarning(true);
      } else {
        setPhotoQualityWarning(false);
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoDataUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateDesigns = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    if (!recipientName.trim()) {
      alert('Please enter recipient name.');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/wishes/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          occasion,
          language,
          recipientName,
          relationship,
          photoDataUrl,
          isAdvanced,
          advancedPrompt
        })
      });
      const data = await res.json();
      if (data.success) {
        setDesigns(data.designs);
        setCurrentWishId(data.wishId);
      } else {
        alert(data.error || 'Generation failed.');
      }
    } catch {
      alert('Network error during generation.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePurchase = async (design: DesignOption) => {
    if (!authToken) {
      setAuthModalOpen(true);
      return;
    }
    const cost = isAdvanced ? 10.0 : 5.0;
    if (!customer || customer.balance < cost) {
      alert(`Insufficient wallet balance (₹${customer?.balance || 0}). Required: ₹${cost}. Please top up ₹50 or more.`);
      setTopUpModalOpen(true);
      return;
    }

    try {
      const res = await fetch('/api/wishes/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          wishId: currentWishId,
          designId: design.id,
          isAdvanced
        })
      });
      const data = await res.json();
      if (data.success) {
        setCustomer(prev => prev ? { ...prev, balance: data.newBalance } : null);
        setSelectedDesign(design);
        setLatestPurchaseId(data.purchaseId);
        setSuccessModal(true);
      } else {
        alert(data.error || 'Purchase failed.');
      }
    } catch {
      alert('Purchase network error.');
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('mww_admin_token', data.adminToken);
        setAdminToken(data.adminToken);
        setAdminModalOpen(false);
        setActiveTab('admin');
      } else {
        alert(data.error || 'Invalid admin credentials.');
      }
    } catch {
      alert('Admin login error.');
    }
  };

  const handleGoogleAdminLogin = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
    if (!clientId || !clientId.trim()) {
      alert('VITE_GOOGLE_CLIENT_ID configuration is missing. Please configure your Google OAuth Client ID.');
      return;
    }
    if ((window as any).google && (window as any).google.accounts && (window as any).google.accounts.id) {
      (window as any).google.accounts.id.initialize({
        client_id: clientId.trim(),
        callback: async (response: any) => {
          if (response && response.credential) {
            await submitGoogleCredential(response.credential);
          }
        }
      });
      (window as any).google.accounts.id.prompt((notification: any) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          alert('Google Sign-In prompt was not displayed or was dismissed. Please ensure popups are enabled.');
        }
      });
    } else {
      alert('Google Identity Services script is loading or blocked. Please refresh and try again.');
    }
  };

  const submitGoogleCredential = async (credential: string) => {
    try {
      const res = await fetch('/api/admin/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential })
      });
      const data = await res.json();
      if (data.success && data.adminToken) {
        localStorage.setItem('mww_admin_token', data.adminToken);
        setAdminToken(data.adminToken);
        setAdminModalOpen(false);
        setActiveTab('admin');
      } else {
        alert(data.error || 'Google Admin Authentication failed.');
      }
    } catch (err: any) {
      alert(err.message || 'Google admin login network error.');
    }
  };

  const updateProviderPriority = async (id: string, rank: number, enabled: number) => {
    try {
      await fetch('/api/admin/providers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`
        },
        body: JSON.stringify({ id, priority_rank: rank, is_enabled: enabled })
      });
      // Refresh providers
      const res = await fetch('/api/admin/providers', {
        headers: { Authorization: `Bearer ${adminToken || ''}` }
      });
      const data = await res.json();
      if (data.providers) setAiProviders(data.providers);
    } catch {
      alert('Failed to update provider.');
    }
  };

  const handleUpdatePrice = async (serviceType: string, priceInr: number) => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ service_type: serviceType, price_inr: priceInr })
      });
      const data = await res.json();
      if (data.success) {
        alert('Pricing updated successfully!');
        const pricingRes = await fetch('/api/admin/pricing', {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        const pricingData = await pricingRes.json();
        if (pricingData.success && pricingData.pricing) {
          setAdminPricing(pricingData.pricing);
        }
      } else {
        alert(data.error || 'Failed to update pricing.');
      }
    } catch {
      alert('Network error updating pricing.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF9F3] text-[#1C1C18] flex flex-col font-body">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[#FDF9F3]/95 backdrop-blur-md border-b border-[#D6C1C6]/55">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap group focus-visible:outline-2 focus-visible:outline-[#410C25] rounded-lg"
          >
            <span className="w-9 h-9 rounded-full bg-[#410C25] text-white flex items-center justify-center shadow-sm">
              <Heart className="w-4 h-4 fill-white/15" aria-hidden="true" />
            </span>
            <span className="font-headline text-[22px] font-semibold tracking-tight text-[#410C25]">
              MyWarmWishes
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium" aria-label="Main navigation">
            {[
              { id: 'home' as const, label: 'Home' },
              { id: 'occasions' as const, label: 'Occasions' },
              { id: 'create' as const, label: 'Create Greeting' },
              { id: 'blog' as const, label: 'Blog' },
              { id: 'utilities' as const, label: 'Utilities' },
              { id: 'contact' as const, label: 'Contact' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                  activeTab === item.id
                    ? 'text-[#410C25] font-semibold border-b-2 border-[#410C25]'
                    : 'text-[#514347] hover:text-[#410C25]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Action Zone */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {adminToken && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#D6C1C6] bg-[#F7F3ED] px-3.5 py-2 text-xs font-semibold text-[#410C25] hover:bg-[#F3DDE2] transition-colors"
              >
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin Panel</span>
              </button>
            )}

            {authToken && customer ? (
              <div className="flex items-center gap-2 rounded-full border border-[#D6C1C6]/70 bg-[#F7F3ED] pl-2.5 pr-1.5 py-1">
                <button
                  type="button"
                  onClick={() => navigateTo('wallet')}
                  className="flex items-center gap-2 whitespace-nowrap shrink-0 text-left"
                >
                  <span className="w-7 h-7 rounded-full bg-[#410C25] text-white flex items-center justify-center font-semibold text-xs">
                    {((customer.name || customer.email || 'U')[0] || 'U').toUpperCase()}
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#2E6B40]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2E6B40]" aria-hidden="true" />
                      Logged in
                    </span>
                    <span className="text-xs font-semibold text-[#1C1C18] tabular-nums">
                      Wallet ₹{Number(customer.balance ?? 0).toFixed(2)}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTopUpModalOpen(true)}
                  className="whitespace-nowrap shrink-0 rounded-full bg-[#F3DDE2] hover:bg-[#E7C9D0] text-[#410C25] text-xs font-semibold px-3 py-1.5 transition-colors"
                >
                  + Add
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-sm font-medium text-[#410C25] hover:bg-[#F3DDE2]/70 transition-colors"
              >
                My Account
              </button>
            )}

            <button
              type="button"
              onClick={() => navigateTo('create')}
              className="lg:hidden whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white text-sm font-semibold px-5 py-2.5 shadow-sm transition-colors"
            >
              <span>Create Greeting</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F3ED] border border-[#D6C1C6]/60 text-[#410C25]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#F7F3ED] border-t border-[#D6C1C6]/55 px-4 pt-3 pb-6 space-y-1.5 shadow-lg">
            {[
              { id: 'home' as const, label: 'Home' },
              { id: 'occasions' as const, label: 'Occasions' },
              { id: 'create' as const, label: 'Create Greeting' },
              { id: 'blog' as const, label: 'Blog' },
              { id: 'utilities' as const, label: 'Utilities' },
              { id: 'about' as const, label: 'About Us' },
              { id: 'contact' as const, label: 'Contact' },
              { id: 'wallet' as const, label: 'My Account & Wallet' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { navigateTo(item.id); setMobileMenuOpen(false); }}
                className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === item.id ? 'bg-[#F3DDE2] text-[#410C25] font-semibold' : 'text-[#1C1C18] hover:bg-[#F1EDE7]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-[#D6C1C6]/50">
              {authToken && customer ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-2 bg-white rounded-xl border border-[#D6C1C6]/50">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#2E6B40]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2E6B40]" aria-hidden="true" />
                        Logged in
                      </span>
                      <p className="text-xs font-medium text-[#1C1C18] truncate max-w-[180px]">{customer.name || customer.email}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#2E6B40] tabular-nums">₹{Number(customer.balance ?? 0).toFixed(2)}</span>
                  </div>
                  <button type="button" onClick={() => { setTopUpModalOpen(true); setMobileMenuOpen(false); }} className="w-full rounded-full bg-[#F3DDE2] text-[#410C25] py-2 text-xs font-semibold">Recharge Wallet</button>
                  <button type="button" onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="w-full text-center py-2 text-xs font-semibold text-[#8A4C59]">Sign out</button>
                </div>
              ) : (
                <button type="button" onClick={() => { setAuthMode('login'); setAuthModalOpen(true); setMobileMenuOpen(false); }} className="w-full rounded-full border border-[#D6C1C6] bg-white text-[#410C25] text-center py-2.5 text-sm font-semibold">Sign in / Register</button>
              )}
              {adminToken ? (
                <button type="button" onClick={() => { setActiveTab('admin'); setMobileMenuOpen(false); }} className="mt-2 w-full rounded-full bg-[#1C1C18] text-white py-2 text-xs font-semibold">Admin Panel</button>
              ) : (
                <button type="button" onClick={() => { setAdminModalOpen(true); setMobileMenuOpen(false); }} className="mt-2 w-full text-center py-2 text-xs font-medium text-[#514347]">Admin Portal</button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        {activeTab !== 'admin' && <div className="mx-auto w-full max-w-7xl px-4"><AdSenseSlot publisher={publicContent.ads?.adsense_publisher_id || ''} slot={publicContent.ads?.adsense_header_slot || ''} enabled={publicContent.ads?.adsense_enabled === '1' && (window.innerWidth >= 768 ? publicContent.ads?.adsense_desktop_enabled === '1' : publicContent.ads?.adsense_mobile_enabled === '1')} /><AdSenseSlot publisher={publicContent.ads?.adsense_publisher_id || ''} slot={publicContent.ads?.adsense_content_slot || ''} enabled={publicContent.ads?.adsense_enabled === '1' && (window.innerWidth >= 768 ? publicContent.ads?.adsense_desktop_enabled === '1' : publicContent.ads?.adsense_mobile_enabled === '1')} /></div>}
        {activeTab === 'home' && (
          <HomePage
            onCreate={() => navigateTo('create')}
            onOccasions={() => navigateTo('occasions')}
            onSelectOccasion={(nextOccasion) => { setOccasion(nextOccasion); navigateTo('create'); }}
          />
        )}

        {activeTab === 'create' && (
          <div className="py-10 sm:py-12 bg-[#FDF9F3] min-h-screen">
            {authToken && customer && (
              <div className="mx-auto mb-5 max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2E6B40]/25 bg-[#E2F4E7]/65 px-5 py-3 text-sm text-[#184626]">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2E6B40]" aria-hidden="true" />
                    <span className="font-semibold">Logged in</span>
                    <span className="text-[#184626]/80">as {customer.name || customer.email}</span>
                    <span className="hidden sm:inline text-[#184626]/70">· Continue creating your greeting below.</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums">Wallet: ₹{Number(customer.balance ?? 0).toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => setTopUpModalOpen(true)}
                      className="rounded-full bg-[#2E6B40] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#184626]"
                    >
                      + Add money
                    </button>
                  </div>
                </div>
              </div>
            )}
            {!authToken && adminToken && (
              <div className="mx-auto mb-5 max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#410C25]/20 bg-[#F3DDE2]/60 px-5 py-3 text-sm text-[#410C25]">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#410C25]" aria-hidden="true" />
                    <span className="font-semibold">Logged in as Admin</span>
                    <span className="hidden sm:inline text-[#514347]">· You can generate and preview all four options directly.</span>
                  </div>
                </div>
              </div>
            )}
            <KonvaGreetingDesigner
              initialOccasion={occasion}
              initialRecipient={recipientName}
              initialLanguage={language}
              supportedLanguages={publicContent.languages || ['English','Hindi','Gujarati']}
              initialMessage={customGreetingMessage}
              initialRelationship={relationship}
              editingWishId={editingWishId}
              isAuthenticated={Boolean((authToken && customer) || adminToken)}
              onRequireAuth={() => {
                setAuthMode('signup');
                setAuthError('');
                setAuthModalOpen(true);
              }}
              customerBalance={customer?.balance}
              onBalanceUpdate={(newBalance) => setCustomer(prev => prev ? { ...prev, balance: newBalance } : null)}
              onWishSaved={() => {
                setEditingWishId(null);
                setActiveTab('wallet');
                setDashboardSubTab('creations');
              }}
            />
          </div>
        )}

        {activeTab === 'occasions' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10">
            <div className="max-w-2xl">
              <h1 className="font-headline text-4xl font-semibold tracking-[-0.015em] text-[#410C25]">Occasions Library</h1>
              <p className="text-[#514347] text-[16px] mt-2 leading-relaxed">Choose a celebration to begin crafting a personalised greeting in your preferred language.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { name: 'Birthday', note: 'Milestone years and warm family notes' },
                { name: 'Anniversary', note: 'Celebrate shared journeys together' },
                { name: 'Wedding', note: 'Blessings for a joyful beginning' },
                { name: 'Diwali / Festivals', note: 'Glow and warmth for festive seasons' },
                { name: 'Christmas & New Year', note: 'Year-end wishes across the miles' },
                { name: 'Congratulations', note: 'Honour proud milestones and news' },
                { name: 'Get Well Soon', note: 'Gentle comfort and thoughtful care' },
                { name: 'Business Greeting', note: 'Refined notes for clients and teams' },
              ].map((occ) => (
                <button
                  key={occ.name}
                  type="button"
                  onClick={() => { setOccasion(occ.name); setActiveTab('create'); }}
                  className="group bg-white p-6 rounded-2xl border border-[#D6C1C6]/60 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] text-left flex flex-col justify-between gap-5 transition hover:-translate-y-0.5 hover:border-[#8A4C59]/70"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-full bg-[#F3DDE2] text-[#410C25] flex items-center justify-center font-headline text-lg font-semibold">
                      {occ.name[0]}
                    </div>
                    <h3 className="font-headline text-[22px] font-medium text-[#1C1C18] group-hover:text-[#410C25]">{occ.name}</h3>
                    <p className="text-[13px] leading-relaxed text-[#514347]">{occ.note}</p>
                  </div>
                  <span className="text-[13px] font-semibold text-[#410C25] inline-flex items-center gap-1">
                    Personalise <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'wallet' && (
          <div className="min-h-[70vh] bg-[#FDF9F3]">
            {authToken && customer ? (
              <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
                {/* 256px Persistent Desktop Sidebar */}
                <aside className="w-full shrink-0 border-b border-[#D6C1C6]/55 bg-[#F7F3ED] p-5 lg:w-64 lg:border-b-0 lg:border-r lg:min-h-[72vh] flex flex-col justify-between gap-6">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 pb-4 border-b border-[#D6C1C6]/50">
                      <div className="w-10 h-10 rounded-full bg-[#410C25] text-white flex items-center justify-center font-headline text-lg font-semibold shrink-0">
                        {((customer.name || customer.email || 'U')[0] || 'U').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-headline text-[18px] font-semibold text-[#410C25] truncate">{customer.name || 'My Account'}</p>
                        <p className="text-[12px] text-[#514347] truncate">{customer.email}</p>
                      </div>
                    </div>

                    <nav className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto" aria-label="Account navigation">
                      {[
                        { id: 'wallet' as const, label: 'Wallet Ledger', count: ledger.length, icon: Wallet },
                        { id: 'creations' as const, label: 'My Creations', count: wishes.length, icon: Sparkles },
                        { id: 'purchases' as const, label: 'Downloads', count: purchases.length, icon: Download },
                      ].map(({ id, label, count, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setDashboardSubTab(id)}
                          className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                            dashboardSubTab === id
                              ? 'bg-[#F3DDE2] text-[#410C25] font-semibold'
                              : 'text-[#514347] hover:bg-[#EBE8E2] hover:text-[#1C1C18]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{label}</span>
                          </span>
                          <span className="font-mono-code text-[11px] tabular-nums opacity-75">{count}</span>
                        </button>
                      ))}
                    </nav>
                  </div>

                  <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-[#D6C1C6]/50">
                    <button
                      type="button"
                      onClick={() => setActiveTab('create')}
                      className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white text-xs font-semibold py-2.5 transition-colors"
                    >
                      Create Greeting
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium text-[#514347] hover:text-[#410C25] hover:bg-[#EBE8E2] transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </aside>

                {/* Fluid Main Workspace */}
                <div className="flex-1 p-5 sm:p-8 lg:p-10 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-headline text-3xl sm:text-[34px] font-semibold text-[#410C25]">
                        Welcome back, {(customer.name || customer.email.split('@')[0]).split(' ')[0]}
                      </h1>
                      <p className="text-[14px] text-[#514347] mt-1">
                        Manage your stationery wallet, saved drafts, and completed downloads.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTopUpModalOpen(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white text-sm font-semibold px-6 py-2.5 shadow-sm transition-colors self-start sm:self-auto"
                    >
                      <span>Recharge Wallet</span>
                    </button>
                  </div>

                  {/* Crisp KPI Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-[#D6C1C6]/60 bg-white p-5">
                      <p className="text-[12px] font-medium text-[#514347]">Available wallet balance</p>
                      <p className="mt-1.5 font-headline text-3xl font-semibold text-[#410C25] tabular-nums">
                        ₹{Number(customer.balance ?? 0).toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#D6C1C6]/60 bg-white p-5">
                      <p className="text-[12px] font-medium text-[#514347]">Saved creations</p>
                      <p className="mt-1.5 font-headline text-3xl font-semibold text-[#1C1C18] tabular-nums">
                        {wishes.length}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#D6C1C6]/60 bg-white p-5">
                      <p className="text-[12px] font-medium text-[#514347]">Completed purchases</p>
                      <p className="mt-1.5 font-headline text-3xl font-semibold text-[#1C1C18] tabular-nums">
                        {purchases.length}
                      </p>
                    </div>
                  </div>

                  {/* Section 1: Wallet & Transactions */}
                  {dashboardSubTab === 'wallet' && (
                    <div className="rounded-2xl border border-[#D6C1C6]/60 bg-white shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-5 border-b border-[#D6C1C6]/45">
                        <div>
                          <h2 className="font-headline text-[24px] font-semibold text-[#410C25]">Wallet transaction ledger</h2>
                          <p className="text-[13px] text-[#514347]">Every credit and greeting debit in INR.</p>
                        </div>
                      </div>

                      {ledger.length === 0 ? (
                        <div className="text-center py-14 px-6 space-y-2.5">
                          <Wallet className="w-8 h-8 text-[#8A4C59] mx-auto" aria-hidden="true" />
                          <p className="font-headline text-xl font-medium text-[#410C25]">No wallet transactions yet</p>
                          <p className="text-[13px] text-[#514347]">Add funds to your wallet to start purchasing high-resolution greetings.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-[13px] text-[#1C1C18]">
                            <thead className="bg-[#F7F3ED] text-[#514347] text-[12px] font-semibold border-b border-[#D6C1C6]/45">
                              <tr>
                                <th className="px-6 py-3.5">Status</th>
                                <th className="px-6 py-3.5">Amount</th>
                                <th className="px-6 py-3.5">Description</th>
                                <th className="px-6 py-3.5">Date &amp; time</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#D6C1C6]/35">
                              {ledger.map((item, idx) => {
                                const isCredit = item.type === 'recharge_webhook' || item.type === 'credit';
                                return (
                                  <tr key={item.id || idx} className="hover:bg-[#FDF9F3] transition-colors">
                                    <td className={`px-6 py-4 font-semibold ${isCredit ? 'text-[#2E6B40]' : 'text-[#8A4C59]'}`}>
                                      {isCredit ? 'Credited' : 'Debited'}
                                    </td>
                                    <td className={`px-6 py-4 font-mono-code font-medium tabular-nums ${isCredit ? 'text-[#2E6B40]' : 'text-[#1C1C18]'}`}>
                                      {isCredit ? `+₹${Number(item.amount_inr).toFixed(2)}` : `-₹${Number(item.amount_inr).toFixed(2)}`}
                                    </td>
                                    <td className="px-6 py-4 text-[#514347]">{item.notes || item.type}</td>
                                    <td className="px-6 py-4 font-mono-code text-[12px] text-[#847377] tabular-nums whitespace-nowrap">
                                      {new Date(item.created_at).toLocaleString()}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Section 2: My Creations */}
                  {dashboardSubTab === 'creations' && (
                    <div className="space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h2 className="font-headline text-[24px] font-semibold text-[#410C25]">Saved creations</h2>
                          <p className="text-[13px] text-[#514347]">Deleting a draft will never affect completed purchases.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('create')}
                          className="rounded-full border border-[#D6C1C6] bg-white hover:bg-[#F3DDE2]/70 text-[#410C25] text-xs font-semibold px-4 py-2 transition-colors self-start sm:self-auto"
                        >
                          + New Greeting
                        </button>
                      </div>

                      {wishes.length === 0 ? (
                        <div className="rounded-2xl border border-[#D6C1C6]/60 bg-white text-center py-14 px-6 space-y-3">
                          <Sparkles className="w-8 h-8 text-[#8A4C59] mx-auto" aria-hidden="true" />
                          <p className="font-headline text-xl font-medium text-[#410C25]">No saved greeting designs yet</p>
                          <p className="text-[13px] text-[#514347]">Create a personalised greeting card to see it saved here.</p>
                          <button type="button" onClick={() => setActiveTab('create')} className="mt-1 rounded-full bg-[#410C25] text-white text-xs font-semibold px-6 py-2.5">
                            Start creating
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                          {wishes.map((wish) => {
                            const hasPurchased = purchases.some((p) => p.wish_id === wish.id);
                            return (
                              <div key={wish.id} className="bg-white border border-[#D6C1C6]/60 rounded-2xl p-4 space-y-4 flex flex-col justify-between shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)]">
                                <div className="space-y-3">
                                  <WishThumbnail wish={wish} customerId={customer?.id || ''} token={authToken} />
                                  <div className="space-y-1">
                                    <p className="text-[12px] text-[#8A4C59] font-medium tabular-nums">
                                      {wish.occasion} · {new Date(wish.created_at).toLocaleDateString()}
                                    </p>
                                    <h3 className="font-headline text-[21px] font-medium text-[#410C25]">
                                      For {wish.recipient_name}
                                    </h3>
                                    <p className="text-[12px] text-[#514347]">
                                      {wish.language}{wish.relationship ? ` · ${wish.relationship}` : ''}
                                      {hasPurchased ? <span className="text-[#2E6B40] font-semibold"> · Purchased</span> : null}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 pt-3 border-t border-[#D6C1C6]/40">
                                  <button
                                    type="button"
                                    onClick={() => handleContinueEditing(wish)}
                                    className="flex-1 rounded-full border border-[#D6C1C6] bg-[#FDF9F3] text-[#410C25] hover:bg-[#F3DDE2] text-xs font-semibold py-2 transition-colors"
                                  >
                                    Continue Editing
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => { setWishToDelete(wish); setDeleteModalOpen(true); }}
                                    className="rounded-full px-3.5 py-2 text-xs font-semibold text-[#93000A] hover:bg-[#FFDAD6] transition-colors"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Section 3: My Purchases & Downloads */}
                  {dashboardSubTab === 'purchases' && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="font-headline text-[24px] font-semibold text-[#410C25]">Purchases &amp; downloads</h2>
                        <p className="text-[13px] text-[#514347]">Re-download any purchased greeting anytime at no extra cost.</p>
                      </div>

                      {purchases.length === 0 ? (
                        <div className="rounded-2xl border border-[#D6C1C6]/60 bg-white text-center py-14 px-6 space-y-2.5">
                          <Gift className="w-8 h-8 text-[#8A4C59] mx-auto" aria-hidden="true" />
                          <p className="font-headline text-xl font-medium text-[#410C25]">No completed purchases yet</p>
                          <p className="text-[13px] text-[#514347]">Purchased greetings will appear here with unlimited free re-downloads.</p>
                        </div>
                      ) : (
                        <div className="space-y-3.5">
                          {purchases.map((p) => (
                            <div key={p.id} className="bg-white border border-[#D6C1C6]/60 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.05)]">
                              <div className="space-y-1">
                                <p className="text-[12px] font-medium text-[#2E6B40] tabular-nums">
                                  Purchased · <span className="font-mono-code text-[#847377]">{new Date(p.created_at).toLocaleString()}</span>
                                </p>
                                <h3 className="font-headline text-[22px] font-medium text-[#410C25]">
                                  {p.occasion} greeting for {p.recipient_name}
                                </h3>
                                <p className="text-[13px] text-[#514347] tabular-nums">
                                  Paid ₹{p.price_inr} · Design <span className="font-mono-code text-[12px]">{p.design_id}</span>
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleSecureDownload(p.id)}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white text-xs font-semibold px-6 py-3 transition-colors shrink-0"
                              >
                                <Download className="w-4 h-4" aria-hidden="true" />
                                <span>Download Again</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-md px-4 py-20 text-center">
                <div className="rounded-3xl border border-[#D6C1C6]/60 bg-white p-10 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.08)] space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#F3DDE2] text-[#410C25] flex items-center justify-center mx-auto">
                    <User className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-headline text-3xl font-semibold text-[#410C25]">Sign in to your account</h2>
                  <p className="text-[14px] text-[#514347] leading-relaxed">
                    Access your wallet balance, saved greeting drafts, and downloadable purchases.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                    className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3 text-sm transition-colors"
                  >
                    Sign In or Register
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'admin' && (
          adminToken ? (
            <AdminPortal token={adminToken} onLogout={() => { setAdminToken(null); localStorage.removeItem('mww_admin_token'); setActiveTab('home'); }} />
          ) : (
            <div className="max-w-md mx-auto px-4 py-20 text-center">
              <div className="rounded-3xl border border-[#D6C1C6]/60 bg-white p-10 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.08)] space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#F3DDE2] text-[#410C25] flex items-center justify-center mx-auto">
                  <Shield className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-headline text-3xl font-semibold text-[#410C25]">Admin sign in required</h2>
                <p className="text-[14px] text-[#514347]">Sign in with your authorised Google administrator account to open the management console.</p>
                <button type="button" onClick={() => setAdminModalOpen(true)} className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] px-5 py-3 text-sm font-semibold text-white transition-colors">
                  Google Admin Sign In
                </button>
              </div>
            </div>
          )
        )}

        {activeTab === 'about' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-[#D6C1C6]/60 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] space-y-5">
              <h1 className="font-headline text-4xl font-semibold text-[#410C25]">About MyWarmWishes</h1>
              <p className="text-[16px] text-[#514347] leading-relaxed">
                MyWarmWishes is a personalised greeting-card platform crafted for thoughtful family wishes and keepsakes. Standard greetings preserve your original photograph and identity, while advanced scene styling is also available when you choose it.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-[#D6C1C6]/60 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] space-y-6 text-[#514347] text-sm leading-relaxed">
              <div className="border-b border-[#D6C1C6]/50 pb-6 space-y-1.5">
                <h1 className="font-headline text-4xl font-semibold text-[#410C25]">Privacy Policy</h1>
                <p className="text-[13px] font-medium text-[#8A4C59]">My Warm Wishes (https://www.mywarmwishes.com)</p>
                <p className="text-xs text-[#847377]">Effective Date: December 24, 2026 · Last Updated: December 24, 2026</p>
              </div>

              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">1. Introduction and Scope</h2>
                  <p>
                    Welcome to https://www.mywarmwishes.com (the "Service", "Platform", or "Web App"), operated by My Warm Wishes ("we", "us", or "our"). We respect your privacy and are committed to protecting the personal information you share with us when accessing our Mobile App or using our Website at or Web App on https://www.mywarmwishes.com or www.mywarmwishes.com and any related services, APIs, or tools.
                  </p>
                  <p className="mt-2">
                    This Privacy Policy explains what information we collect, how we use and safeguard it, with whom we may share it, and what rights and choices you have regarding your personal data. By creating an account, accessing, or using the Service, you acknowledge that you have read and understood this Privacy Policy.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">2. Information We Collect</h2>
                  <p className="mb-3">Depending on how you interact with our Web App or Website or Mobile App, we may collect the following categories of information:</p>
                  
                  <h3 className="font-bold text-slate-800 mt-3 mb-1">2.1 Information You Provide Directly</h3>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Account & Profile Information:</strong> Name, email address, username, password (stored in hashed/encrypted form), phone number, profile photo or your/your friends/relatives phone photo or reference image or any other image/photo, and organization or company details.</li>
                    <li><strong>Billing & Transaction Data:</strong> Billing address, tax identification numbers (such as GSTIN or VAT ID), subscription plan details, and transaction references. Payment card or bank credentials are processed directly by our PCI-DSS compliant payment processors (e.g., Stripe, Razorpay) and are not stored on our servers.</li>
                    <li><strong>User Content & Inputs:</strong> Files, documents, text, prompts, messages, configurations, or other data including photos/images you upload, generate, or input while using the Web App or Website or Mobile App.</li>
                    <li><strong>Communications & Support:</strong> Records of correspondence when you contact our customer support team/contact us, submit feedback, or participate in surveys.</li>
                  </ul>

                  <h3 className="font-bold text-slate-800 mt-4 mb-1">2.2 Information Collected Automatically</h3>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Device & Connection Data:</strong> IP address, browser type and version, operating system, device identifiers, screen resolution, and language preferences.</li>
                    <li><strong>Usage & Telemetry Logs:</strong> Pages or features accessed, timestamps, session duration, clickstream actions, referring URLs, and error or crash diagnostics.</li>
                    <li><strong>Cookies & Similar Technologies:</strong> Session tokens, authentication cookies, preference storage, and analytics identifiers used to keep you logged in and understand platform performance.</li>
                  </ul>

                  <h3 className="font-bold text-slate-800 mt-4 mb-1">2.3 Information from Third-Party Integrations</h3>
                  <p>
                    If you choose to sign in using a third-party authentication provider (such as Google, GitHub, or Microsoft) or connect third-party tools to your account, we may receive basic profile information (such as your name, email address, and authorized access tokens) in accordance with the permissions you grant on that service.
                  </p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">3. How We Use Your Information</h2>
                  <p className="mb-2">We process the information we collect for the following legitimate business and operational purposes:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Service Delivery & Account Management:</strong> To create and authenticate your account, provide core Web App features, process subscriptions, and maintain service availability.</li>
                    <li><strong>Product Improvement & Analytics:</strong> To monitor usage trends, diagnose technical issues, optimize user experience, and develop new features.</li>
                    <li><strong>Customer Support & Communications:</strong> To respond to inquiries, send transactional notifications (such as invoices, password resets, and security alerts), and inform you of important service updates.</li>
                    <li><strong>Security & Fraud Prevention:</strong> To detect, prevent, and investigate unauthorized access, abuse, spam, security incidents, or violations of our Terms of Service.</li>
                    <li><strong>Legal & Regulatory Compliance:</strong> To comply with applicable laws, tax obligations, lawful government requests, and to enforce our legal agreements.</li>
                    <li><strong>Marketing (With Consent / Opt-Out):</strong> To send product newsletters, feature announcements, or promotional offers, where permitted by law. You may opt out at any time via the unsubscribe link in any marketing email or by sending the email to us.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">4. Legal Bases for Processing (GDPR / International Users)</h2>
                  <p className="mb-2">Where required by applicable data protection laws (such as the EU/UK General Data Protection Regulation or India's Digital Personal Data Protection Act), we rely on the following legal bases to process your personal data:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Performance of a Contract:</strong> Processing necessary to provide the Web App and fulfill our obligations under our Terms of Service.</li>
                    <li><strong>Consent:</strong> Where you have given clear, affirmative consent for specific purposes (e.g., optional marketing emails or non-essential cookies).</li>
                    <li><strong>Legitimate Interests:</strong> Processing necessary for platform security, fraud prevention, internal analytics, and service improvement, provided such interests do not override your fundamental rights.</li>
                    <li><strong>Legal Obligation:</strong> Processing required to comply with statutory, accounting, tax, or regulatory mandates.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">5. How We Share and Disclose Information</h2>
                  <p className="mb-3">We do not sell, rent, or trade your personal information to third parties. We may share your information only in the following limited circumstances:</p>
                  <div className="overflow-x-auto mb-4">
                    <table className="w-full text-left text-xs border border-slate-200">
                      <thead className="bg-slate-100 font-bold text-slate-800">
                        <tr>
                          <th className="p-2.5 border-b border-slate-200">Recipient Category</th>
                          <th className="p-2.5 border-b border-slate-200">Purpose of Disclosure</th>
                          <th className="p-2.5 border-b border-slate-200">Example Providers</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        <tr>
                          <td className="p-2.5 font-semibold">Cloud Hosting & Infrastructure</td>
                          <td className="p-2.5">Hosting application servers, databases, and content delivery.</td>
                          <td className="p-2.5">AWS, Cloudflare, Google Cloud</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Payment Processors</td>
                          <td className="p-2.5">Securely processing subscription payments and invoicing.</td>
                          <td className="p-2.5">Stripe, Razorpay, PayPal</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Analytics & Monitoring</td>
                          <td className="p-2.5">Measuring application performance, uptime, and error tracking.</td>
                          <td className="p-2.5">Google Analytics, Sentry, PostHog</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Communication & Email Tools</td>
                          <td className="p-2.5">Delivering transactional emails, alerts, and support tickets.</td>
                          <td className="p-2.5">Resend, SendGrid, Intercom</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Legal Compliance & Protection:</strong> We may disclose information if required by law, court order, or government regulation, or when necessary to protect the rights, safety, and property of our company, users, or the public.</li>
                    <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, financing, or sale of company assets, user information may be transferred as part of the transaction, subject to standard confidentiality protections.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">6. Cookies and Tracking Technologies</h2>
                  <p className="mb-2">We use cookies, local storage, and similar tracking technologies to operate and improve the Web App:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Strictly Necessary Cookies:</strong> Required for user authentication, session security, and core site functionality. The Web App cannot function properly without these.</li>
                    <li><strong>Preference & Functional Cookies:</strong> Remember your settings, theme, language, and interface preferences.</li>
                    <li><strong>Analytics Cookies:</strong> Help us understand how users interact with features so we can improve reliability and usability.</li>
                  </ul>
                  <p className="mt-2">You can manage or disable cookies through your browser settings or via our cookie consent banner (where applicable). Note that disabling essential cookies may affect your ability to log in or use certain features.</p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">7. Data Retention and Security</h2>
                  <h3 className="font-bold text-slate-800 mt-2 mb-1">7.1 Data Retention</h3>
                  <p>We retain your personal information only for as long as necessary to fulfill the purposes outlined in this Privacy Policy, maintain your active account, or comply with legal, tax, and regulatory obligations. When you delete your account or request erasure, we will delete or anonymize your personal data within 30-60 days, except where retention is legally required.</p>
                  
                  <h3 className="font-bold text-slate-800 mt-3 mb-1">7.2 Security Measures</h3>
                  <p>We implement industry-standard technical and organizational safeguards to protect your data against unauthorized access, alteration, disclosure, or destruction. These measures include encryption in transit (HTTPS/TLS), encryption at rest, role-based access controls, and regular security monitoring. However, no method of electronic transmission or storage is 100% secure, and we cannot guarantee absolute security.</p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">8. International Data Transfers</h2>
                  <p>Your information may be processed and stored on servers located in India, the United States, or the European Union or other jurisdictions where our cloud infrastructure and service providers operate. Where personal data is transferred across borders, we ensure appropriate safeguards are in place (such as Standard Contractual Clauses or equivalent legal mechanisms) to protect your information in accordance with applicable privacy laws.</p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">9. Your Privacy Rights and Choices</h2>
                  <p className="mb-2">Depending on your jurisdiction, you may have the following rights regarding your personal information:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Access & Portability:</strong> Request a copy of the personal data we hold about you in a structured, commonly used format.</li>
                    <li><strong>Correction / Rectification:</strong> Update or correct inaccurate or incomplete account information directly in your account settings or by contacting us.</li>
                    <li><strong>Deletion / Erasure:</strong> Request deletion of your account and personal data, subject to lawful retention exceptions.</li>
                    <li><strong>Withdraw Consent & Opt-Out:</strong> Withdraw consent at any time where processing is based on consent, or opt out of marketing communications.</li>
                    <li><strong>Restriction & Objection:</strong> Object to or request restriction of certain processing activities where permitted under local law.</li>
                  </ul>
                  <p className="mt-2">To exercise any of these rights, please contact us at support@mywarmwishes.com. We may verify your identity before fulfilling your request and will respond within the timeframe required by applicable law (typically within 30 days).</p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">10. Children's Privacy</h2>
                  <p>Our Web App is not intended for individuals under the age of 18 ("Children"). We do not knowingly collect personal information from children without verifiable parental or guardian consent. If you believe a child has provided us with personal information, please contact us immediately at the email address given in contact us section, and we will take steps to delete such information promptly.</p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">11. Changes to This Privacy Policy</h2>
                  <p>We may update this Privacy Policy from time to time to reflect changes in our practices, technologies, or legal requirements. When we make material changes, we will update the "Last Updated" date at the top of this document and notify you via email or an in-app notice prior to the changes taking effect. Your continued use of the Service after the effective date constitutes acceptance of the updated Privacy Policy.</p>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">12. Contact Us & Grievance Officer</h2>
                  <p className="mb-2">If you have any questions, concerns, or requests regarding this Privacy Policy or our data protection practices, please contact us:</p>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1">
                    <p><strong>Company / Entity Name:</strong> My Warm Wishes</p>
                    <p><strong>Attention:</strong> Data Protection Officer / Grievance Officer</p>
                    <p><strong>Email:</strong> support@mywarmwishes.com</p>
                    <p><strong>City:</strong> Mumbai, India</p>
                    <p><strong>Website:</strong> https://www.mywarmwishes.com</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-[#D6C1C6]/60 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] space-y-8">
              <div className="text-center space-y-2">
                <h1 className="font-headline text-4xl font-semibold text-[#410C25]">Contact Us</h1>
                <p className="text-[#514347] text-[15px]">We would love to hear from you. Reach our team in Mumbai, India.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="bg-[#F7F3ED] p-5 rounded-2xl border border-[#D6C1C6]/50 space-y-1.5">
                  <h3 className="font-headline text-[20px] font-medium text-[#410C25]">Office Address</h3>
                  <p className="text-[13px] text-[#514347] leading-relaxed">My Warm Wishes · Mumbai, India</p>
                </div>
                <div className="bg-[#F7F3ED] p-5 rounded-2xl border border-[#D6C1C6]/50 space-y-1.5">
                  <h3 className="font-headline text-[20px] font-medium text-[#410C25]">Email Support</h3>
                  <p className="text-[13px] text-[#514347] leading-relaxed">
                    <a href="mailto:support@mywarmwishes.com" className="text-[#410C25] font-semibold hover:underline">support@mywarmwishes.com</a>
                  </p>
                </div>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); alert('Thank you for reaching out! Our support team will get back to you at support@mywarmwishes.com within 24 hours.'); }} className="space-y-4 pt-2 border-t border-[#D6C1C6]/40">
                <h3 className="font-headline text-[22px] font-medium text-[#410C25] pt-2">Send a note</h3>
                <div>
                  <label className="block text-[12px] font-medium text-[#514347] mb-1.5">Your name</label>
                  <input type="text" required placeholder="Amit Patel" className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-3 text-sm text-[#1C1C18]" />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#514347] mb-1.5">Email address</label>
                  <input type="email" required placeholder="amit@example.com" className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-3 text-sm text-[#1C1C18]" />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#514347] mb-1.5">Message</label>
                  <textarea rows={4} required placeholder="How can we help you today?" className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-3 text-sm text-[#1C1C18]" />
                </div>
                <button type="submit" className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3.5 text-sm transition-colors">
                  Send Message
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'blog' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="max-w-2xl">
              <p className="text-[12px] font-medium text-[#8A4C59] mb-1.5">MyWarmWishes Blog</p>
              <h1 className="font-headline text-4xl font-semibold text-[#410C25]">Celebration Guides &amp; Notes</h1>
              <p className="text-[#514347] text-[15px] mt-2">Ideas, cultural insights, and inspiration for every milestone.</p>
            </div>

            {selectedBlogPost ? (
              <article className="rounded-3xl border border-[#D6C1C6]/60 bg-white p-8 sm:p-10 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] space-y-5">
                <button type="button" onClick={() => setSelectedBlogPost(null)} className="text-sm font-semibold text-[#410C25] hover:text-[#8A4C59]">← Back to all articles</button>
                {selectedBlogPost.cover_image_url && <img src={selectedBlogPost.cover_image_url} alt="" className="w-full max-h-96 rounded-2xl object-cover" />}
                <p className="text-xs text-[#8A4C59] tabular-nums">{selectedBlogPost.category} · {selectedBlogPost.published_at}</p>
                <h2 className="font-headline text-3xl font-semibold text-[#410C25]">{selectedBlogPost.title}</h2>
                <p className="whitespace-pre-wrap leading-7 text-[#514347]">{selectedBlogPost.content}</p>
              </article>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(publicContent.posts || []).map((post: any) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedBlogPost(post)}
                    className="group text-left bg-white p-6 rounded-2xl border border-[#D6C1C6]/60 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.05)] space-y-3 hover:-translate-y-0.5 hover:border-[#8A4C59]/70 transition"
                  >
                    {post.cover_image_url && <img src={post.cover_image_url} alt="" className="w-full h-44 rounded-xl object-cover" />}
                    <p className="text-[12px] font-medium text-[#8A4C59]">{post.category || 'Celebration Guide'}</p>
                    <h3 className="font-headline text-[23px] font-medium text-[#1C1C18] group-hover:text-[#410C25]">{post.title}</h3>
                    <p className="text-[14px] text-[#514347] leading-relaxed">{post.excerpt}</p>
                    <span className="text-[13px] font-semibold text-[#410C25] inline-flex items-center gap-1">Read article →</span>
                  </button>
                ))}
                {(!publicContent.posts || publicContent.posts.length === 0) && (
                  <p className="col-span-2 rounded-2xl border border-[#D6C1C6]/60 bg-white p-10 text-center text-[#514347]">
                    New celebration guides will appear here soon.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'utilities' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="max-w-2xl">
              <p className="text-[12px] font-medium text-[#8A4C59] mb-1.5">MyWarmWishes Toolset</p>
              <h1 className="font-headline text-4xl font-semibold text-[#410C25]">Celebration Utilities &amp; Tools</h1>
              <p className="text-[#514347] text-[15px] mt-2">Helpful tools for creating and planning thoughtful greetings.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-[#D6C1C6]/60 space-y-3 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.05)]">
                <h3 className="font-headline text-[22px] font-medium text-[#410C25]">Wallet &amp; Download History</h3>
                <p className="text-[14px] text-[#514347]">Review wallet balance, ledger transactions, and purchased downloads.</p>
                <button type="button" onClick={() => navigateTo('wallet')} className="rounded-full border border-[#D6C1C6] bg-[#FDF9F3] hover:bg-[#F3DDE2] text-[#410C25] text-xs font-semibold px-5 py-2.5 transition-colors">Open Account &amp; Wallet</button>
              </div>
              {(publicContent.utilities || []).map((utility: any) => (
                <div key={utility.id} className="bg-white p-6 rounded-2xl border border-[#D6C1C6]/60 space-y-3 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.05)]">
                  <h3 className="font-headline text-[22px] font-medium text-[#410C25]">{utility.title}</h3>
                  <p className="text-[14px] text-[#514347]">{utility.description}</p>
                  {utility.target_url && (
                    <a href={utility.target_url} target="_blank" rel="noreferrer" className="inline-block rounded-full border border-[#D6C1C6] bg-[#FDF9F3] hover:bg-[#F3DDE2] text-[#410C25] text-xs font-semibold px-5 py-2.5 transition-colors">
                      Open utility
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {activeTab !== 'admin' && <AdSenseSlot publisher={publicContent.ads?.adsense_publisher_id || ''} slot={publicContent.ads?.adsense_footer_slot || ''} enabled={publicContent.ads?.adsense_enabled === '1' && (window.innerWidth >= 768 ? publicContent.ads?.adsense_desktop_enabled === '1' : publicContent.ads?.adsense_mobile_enabled === '1')} />}
      </main>

      {/* Footer */}
      <footer className="bg-[#F7F3ED] border-t border-[#D6C1C6]/60 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="font-headline text-[22px] font-semibold text-[#410C25]"
              >
                MyWarmWishes
              </button>
              <p className="text-[13px] text-[#514347]">Personalised greeting cards &amp; keepsakes crafted with care. Mumbai, India.</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#514347]">
              <button type="button" onClick={() => navigateTo('home')} className={`hover:text-[#410C25] ${activeTab === 'home' ? 'font-semibold text-[#410C25]' : ''}`}>Home</button>
              <button type="button" onClick={() => navigateTo('occasions')} className={`hover:text-[#410C25] ${activeTab === 'occasions' ? 'font-semibold text-[#410C25]' : ''}`}>Occasions</button>
              <button type="button" onClick={() => navigateTo('create')} className={`hover:text-[#410C25] ${activeTab === 'create' ? 'font-semibold text-[#410C25]' : ''}`}>Create Greeting</button>
              <button type="button" onClick={() => navigateTo('blog')} className={`hover:text-[#410C25] ${activeTab === 'blog' ? 'font-semibold text-[#410C25]' : ''}`}>Blog</button>
              <button type="button" onClick={() => navigateTo('utilities')} className={`hover:text-[#410C25] ${activeTab === 'utilities' ? 'font-semibold text-[#410C25]' : ''}`}>Utilities</button>
              <button type="button" onClick={() => navigateTo('about')} className={`hover:text-[#410C25] ${activeTab === 'about' ? 'font-semibold text-[#410C25]' : ''}`}>About</button>
              <button type="button" onClick={() => navigateTo('contact')} className={`hover:text-[#410C25] ${activeTab === 'contact' ? 'font-semibold text-[#410C25]' : ''}`}>Contact</button>
              <button type="button" onClick={() => navigateTo('privacy')} className={`hover:text-[#410C25] ${activeTab === 'privacy' ? 'font-semibold text-[#410C25]' : ''}`}>Privacy Policy</button>
              <button type="button" onClick={() => navigateTo('wallet')} className={`hover:text-[#410C25] ${activeTab === 'wallet' ? 'font-semibold text-[#410C25]' : ''}`}>Customer Account</button>
              <button type="button" onClick={() => navigateTo('admin')} className={`hover:text-[#410C25] ${activeTab === 'admin' ? 'font-semibold text-[#410C25]' : ''}`}>Admin Portal</button>
            </div>
          </div>

          <div className="pt-6 border-t border-[#D6C1C6]/45 flex flex-col gap-2 text-[11px] leading-relaxed text-[#847377]">
            <p>
              You are bound by our Terms of Service and the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, issued by the Ministry of Electronics and Information Technology, Government of India.
            </p>
            <p className="text-[#514347]">
              Support: <a href="mailto:support@mywarmwishes.com" className="hover:underline">support@mywarmwishes.com</a> · © 2026 MyWarmWishes. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Auth Modal — Split Editorial Stationery Card */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1C1C18]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-[#D6C1C6]/60 relative overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[92vh] overflow-y-auto">
            <div className="hidden md:block md:col-span-5 relative bg-[#F7F3ED]">
              <img
                src="/assets/aistudio/women_2_7109f7e7.jpg"
                alt="Woman reading a personalised greeting card"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#410C25]/85 via-[#410C25]/25 to-transparent p-6 flex flex-col justify-end text-white">
                <p className="font-headline text-2xl font-medium leading-snug">Keep every heartfelt wish in one place.</p>
                <p className="mt-1.5 text-xs text-[#FFD9E4]">Private drafts, INR wallet, and instant downloads.</p>
              </div>
            </div>

            <div className="md:col-span-7 p-7 sm:p-9 space-y-5 relative">
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close"
                className="absolute top-5 right-5 h-8 w-8 rounded-full flex items-center justify-center text-[#514347] hover:bg-[#F3DDE2] hover:text-[#410C25]"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1 pr-6">
                <h3 className="font-headline text-3xl font-semibold text-[#410C25]">
                  {authMode === 'login' ? 'Welcome back' : 'Create your account'}
                </h3>
                <p className="text-[13px] text-[#514347]">Access your wallet, saved drafts, and downloads.</p>
              </div>

              <div className="inline-flex rounded-full bg-[#F7F3ED] p-1 border border-[#D6C1C6]/50">
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(''); }}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${authMode === 'login' ? 'bg-white text-[#410C25] shadow-xs' : 'text-[#514347]'}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('signup'); setAuthError(''); }}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${authMode === 'signup' ? 'bg-white text-[#410C25] shadow-xs' : 'text-[#514347]'}`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="bg-[#FFDAD6] text-[#93000A] text-xs px-4 py-2.5 rounded-xl font-medium">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authMode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-[12px] font-medium text-[#514347] mb-1">Full name *</label>
                      <input type="text" required placeholder="Amit Patel" value={nameInput} onChange={(e) => setNameInput(e.target.value)} className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 text-sm text-[#1C1C18]" />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#514347] mb-1">Phone number *</label>
                      <div className="flex gap-2">
                        <select value={countryCodeInput} onChange={(e) => setCountryCodeInput(e.target.value)} className="bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-3 py-2.5 text-sm text-[#1C1C18]">
                          <option value="+91">+91 (IN)</option>
                          <option value="+1">+1 (US/CA)</option>
                          <option value="+44">+44 (UK)</option>
                          <option value="+61">+61 (AU)</option>
                          <option value="+971">+971 (UAE)</option>
                          <option value="+65">+65 (SG)</option>
                          <option value="+49">+49 (DE)</option>
                          <option value="+33">+33 (FR)</option>
                          <option value="+81">+81 (JP)</option>
                        </select>
                        <input type="tel" required placeholder="9876543210" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} className="flex-1 bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 text-sm text-[#1C1C18]" />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[12px] font-medium text-[#514347] mb-1">Email address *</label>
                  <input type="email" required placeholder="amit@example.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 text-sm text-[#1C1C18]" />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#514347] mb-1">
                    Password * {authMode === 'signup' && <span className="text-[11px] text-[#8A4C59]">(min. 8 characters)</span>}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="••••••••"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 pr-10 text-sm text-[#1C1C18]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#847377] hover:text-[#410C25]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {authMode === 'signup' && passwordInput.length > 0 && (
                    <p className={`text-[11px] mt-1 font-medium ${passwordInput.length >= 8 ? 'text-[#2E6B40]' : 'text-[#93000A]'}`}>
                      {passwordInput.length >= 8 ? '✓ Valid password length (8+ characters)' : `${passwordInput.length}/8 characters minimum`}
                    </p>
                  )}
                </div>

                {authMode === 'signup' && (
                  <div>
                    <label className="block text-[12px] font-medium text-[#514347] mb-1">Confirm password *</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="••••••••"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 text-sm text-[#1C1C18]"
                    />
                    {confirmPasswordInput.length > 0 && (
                      <p className={`text-[11px] mt-1 font-medium ${passwordInput === confirmPasswordInput ? 'text-[#2E6B40]' : 'text-[#93000A]'}`}>
                        {passwordInput === confirmPasswordInput ? '✓ Passwords match' : 'Passwords do not match'}
                      </p>
                    )}
                  </div>
                )}

                <button type="submit" className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3 text-sm transition-colors mt-2">
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Top Up Modal */}
      {topUpModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1C1C18]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-[#D6C1C6]/60 relative space-y-6">
            <button type="button" onClick={() => setTopUpModalOpen(false)} aria-label="Close" className="absolute top-5 right-5 h-8 w-8 rounded-full flex items-center justify-center text-[#514347] hover:bg-[#F3DDE2] hover:text-[#410C25]">
              <X className="w-4 h-4" />
            </button>
            <div className="space-y-1">
              <h3 className="font-headline text-3xl font-semibold text-[#410C25]">Recharge Wallet</h3>
              <p className="text-[13px] text-[#514347]">Minimum recharge is ₹50. Wallet funds never expire.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#514347] mb-2">Select amount (INR)</label>
                <div className="grid grid-cols-3 gap-3">
                  {['50', '100', '500'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTopUpAmount(amt)}
                      className={`py-3 rounded-xl font-semibold text-sm border tabular-nums transition-colors ${
                        topUpAmount === amt
                          ? 'bg-[#410C25] text-white border-[#410C25]'
                          : 'bg-[#FDF9F3] text-[#1C1C18] border-[#D6C1C6] hover:bg-[#F3DDE2]/60'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={handleTopUp} className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3.5 text-sm transition-colors tabular-nums">
                Proceed to Pay ₹{topUpAmount}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Warning Modal */}
      {advancedWarningModal && (
        <div className="fixed inset-0 z-50 bg-[#1C1C18]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-[#D6C1C6]/60 space-y-5">
            <div className="w-12 h-12 rounded-full bg-[#FBF0DC] text-[#5C3A08] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="font-headline text-2xl font-semibold text-[#410C25]">Advanced Editing Disclosure</h3>
              <p className="text-[13px] text-[#514347] leading-relaxed">
                Advanced editing may alter facial appearance, background, or pose. Do you wish to confirm?
              </p>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => { setIsAdvanced(true); setAdvancedWarningModal(false); }} className="flex-1 rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3 text-xs transition-colors">
                Confirm &amp; Continue
              </button>
              <button type="button" onClick={() => setAdvancedWarningModal(false)} className="rounded-full border border-[#D6C1C6] bg-[#F7F3ED] text-[#1C1C18] font-semibold py-3 px-6 text-xs">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Wish Confirmation Modal */}
      {deleteModalOpen && wishToDelete && (
        <div className="fixed inset-0 z-50 bg-[#1C1C18]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-5 border border-[#D6C1C6]/60">
            <div className="w-12 h-12 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="font-headline text-2xl font-semibold text-[#410C25]">Delete saved design?</h3>
              <p className="text-[13px] text-[#514347] leading-relaxed">
                Remove the saved draft for <span className="font-semibold text-[#410C25]">{wishToDelete.recipient_name}</span> ({wishToDelete.occasion})?
              </p>
              <p className="text-[12px] text-[#2E6B40] font-medium">
                Completed purchases and download links are preserved permanently.
              </p>
            </div>
            {deleteError && <div className="bg-[#FFDAD6] text-[#93000A] text-xs p-3 rounded-xl font-medium">{deleteError}</div>}
            <div className="flex gap-3">
              <button type="button" onClick={handleDeleteWish} className="flex-1 rounded-full bg-[#BA1A1A] hover:bg-[#93000A] text-white font-semibold py-3 text-xs transition-colors">
                Yes, Delete Design
              </button>
              <button type="button" onClick={() => { setDeleteModalOpen(false); setWishToDelete(null); setDeleteError(''); }} className="rounded-full border border-[#D6C1C6] bg-[#F7F3ED] text-[#1C1C18] font-semibold py-3 px-6 text-xs">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Login Modal with Google Authentication */}
      {adminModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1C1C18]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-[#D6C1C6]/60 relative space-y-5">
            <button type="button" onClick={() => setAdminModalOpen(false)} aria-label="Close" className="absolute top-5 right-5 h-8 w-8 rounded-full flex items-center justify-center text-[#514347] hover:bg-[#F3DDE2] hover:text-[#410C25]">
              <X className="w-4 h-4" />
            </button>
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-full bg-[#F3DDE2] text-[#410C25] flex items-center justify-center mx-auto">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="font-headline text-3xl font-semibold text-[#410C25]">Admin Authentication</h3>
              <p className="text-[13px] text-[#514347]">Sign in with your authorised Google account to open the management console.</p>
            </div>

            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              className="w-full bg-white hover:bg-[#F7F3ED] border border-[#D6C1C6] text-[#1C1C18] font-semibold py-3 px-4 rounded-full transition-colors flex items-center justify-center gap-3 text-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Continue with Google
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-[#D6C1C6]/60"></div>
              <span className="flex-shrink mx-3 text-[#847377] text-[11px]">or admin password</span>
              <div className="flex-grow border-t border-[#D6C1C6]/60"></div>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#514347] mb-1">Admin email</label>
                <input
                  type="email"
                  required
                  placeholder="admin@mywarmwishes.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 text-sm text-[#1C1C18]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#514347] mb-1">Admin password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full bg-[#FDF9F3] border border-[#D6C1C6] rounded-xl px-4 py-2.5 text-sm text-[#1C1C18]"
                />
              </div>
              <button type="submit" className="w-full rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3 text-sm transition-colors">
                Sign In with Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success Download Modal */}
      {successModal && (
        <div className="fixed inset-0 z-50 bg-[#1C1C18]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-[#D6C1C6]/60 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#E2F4E7] text-[#184626] flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-headline text-3xl font-semibold text-[#410C25]">Greeting purchased</h3>
              <p className="text-[13px] text-[#514347]">Your clean, high-resolution greeting image is ready to download.</p>
            </div>
            <div className="bg-[#F7F3ED] p-4 rounded-2xl border border-[#D6C1C6]/50 text-left space-y-1">
              <p className="text-xs font-semibold text-[#410C25]">{selectedDesign?.styleName}</p>
              <p className="font-headline text-[17px] italic text-[#514347]">“{selectedDesign?.message}”</p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={async () => {
                  if (!latestPurchaseId || !authToken) {
                    alert('Download reference missing.');
                    return;
                  }
                  try {
                    const res = await fetch(`/api/wishes/download?purchaseId=${latestPurchaseId}`, {
                      headers: { Authorization: `Bearer ${authToken}` }
                    });
                    if (!res.ok) {
                      const err = await res.json();
                      alert(err.error || 'Download failed.');
                      return;
                    }
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `MyWarmWishes-${recipientName || 'Greeting'}.jpg`;
                    a.click();
                  } catch {
                    alert('Download network error.');
                  }
                }}
                className="flex-1 rounded-full bg-[#410C25] hover:bg-[#5C223B] text-white font-semibold py-3 text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" /> Download Image
              </button>
              <button type="button" onClick={() => setSuccessModal(false)} className="rounded-full border border-[#D6C1C6] bg-[#F7F3ED] text-[#1C1C18] font-semibold py-3 px-6 text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
