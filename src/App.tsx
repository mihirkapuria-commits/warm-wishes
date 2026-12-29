/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { KonvaGreetingDesigner } from './components/KonvaGreetingDesigner';
import { AdminPortal } from './components/AdminPortal';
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
  VolumeX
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
  const [videoMuted, setVideoMuted] = useState(false); // Default sound on
  const videoRef = useRef<HTMLVideoElement>(null);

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
            setCustomer(data.customer);
            setLedger(data.ledger || []);
            setPurchases(data.purchases || []);
            setWishes(data.wishes || []);
          } else {
            localStorage.removeItem('mww_token');
            setAuthToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('mww_token');
          setAuthToken(null);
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
      if (data.success) {
        localStorage.setItem('mww_token', data.token);
        setAuthToken(data.token);
        setCustomer(data.customer);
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
    <div className="min-h-screen bg-gradient-to-br from-rose-50/70 via-amber-50/40 to-sky-50/50 text-slate-800 flex flex-col font-sans">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-rose-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-rose-500/20">
              <Heart className="w-6 h-6 fill-white/20" />
            </div>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">
                MyWarmWishes.com
              </span>
              <p className="text-xs text-slate-500 font-medium">Personalized Warm Wishes & Image Studio</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-6 text-sm font-medium">
            <button
              onClick={() => setActiveTab('home')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${activeTab === 'home' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Home
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === 'create' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              Create Greeting
            </button>
            <button
              onClick={() => setActiveTab('occasions')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${activeTab === 'occasions' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Occasions
            </button>
            <button
              onClick={() => setActiveTab('wallet')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === 'wallet' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              <CreditCard className="w-4 h-4 text-emerald-600" />
              Wallet & Account
            </button>
            <button
              onClick={() => setActiveTab('blog')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${activeTab === 'blog' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Blog
            </button>
            <button
              onClick={() => setActiveTab('utilities')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${activeTab === 'utilities' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Utilities
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${activeTab === 'about' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              About
            </button>
            <button
              onClick={() => setActiveTab('contact')}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${activeTab === 'contact' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Contact Us
            </button>
          </nav>

          {/* Customer Auth / Wallet Balance */}
          <div className="hidden md:flex items-center space-x-3">
            {authToken && customer ? (
              <div className="flex items-center space-x-3 bg-rose-50/80 border border-rose-200/60 px-3.5 py-1.5 rounded-full">
                <div
                  className="flex items-center space-x-2 cursor-pointer"
                  onClick={() => setActiveTab('wallet')}
                >
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs">
                    {customer.email[0].toUpperCase()}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-700 truncate max-w-[120px]">{customer.name || customer.email}</p>
                    <p className="text-[11px] font-semibold text-emerald-600">Wallet: ₹{customer.balance.toFixed(2)}</p>
                  </div>
                </div>
                <button
                  onClick={() => setTopUpModalOpen(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-xs transition-transform active:scale-95"
                >
                  + Recharge
                </button>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="text-slate-400 hover:text-rose-600 p-1"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="bg-gradient-to-r from-rose-600 to-amber-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-rose-500/20 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Login / Register
              </button>
            )}

            {!adminToken ? (
              <button
                onClick={() => setAdminModalOpen(true)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-lg text-xs font-medium flex items-center gap-1 border border-slate-200 cursor-pointer"
                title="Admin Login"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('admin')}
                className="bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                Admin Panel
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-rose-600"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <span className="font-bold text-sm">Menu</span>}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-rose-100 px-4 pt-2 pb-6 space-y-3 shadow-lg">
            <button onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">Home</button>
            <button onClick={() => { setActiveTab('create'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-rose-600 bg-rose-50 rounded-lg">Create Greeting</button>
            <button onClick={() => { setActiveTab('occasions'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">Occasions</button>
            <button onClick={() => { setActiveTab('wallet'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">Wallet & Account</button>
            <button onClick={() => { setActiveTab('blog'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">Blog</button>
            <button onClick={() => { setActiveTab('utilities'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">Utilities</button>
            <button onClick={() => { setActiveTab('about'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">About</button>
            <button onClick={() => { setActiveTab('contact'); setMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 font-medium text-slate-700">Contact Us</button>
            <div className="pt-2 border-t border-slate-100">
              {authToken && customer ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-2 bg-rose-50 rounded-lg">
                    <span className="text-xs font-bold text-slate-700">{customer.email}</span>
                    <span className="text-xs font-bold text-emerald-600">₹{customer.balance.toFixed(2)}</span>
                  </div>
                  <button onClick={() => { setTopUpModalOpen(true); setMobileMenuOpen(false); }} className="w-full bg-amber-500 text-white py-2 rounded-lg text-xs font-bold">Top Up Wallet</button>
                  <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="w-full text-center py-2 text-xs font-semibold text-rose-600">Logout</button>
                </div>
              ) : (
                <button onClick={() => { setAuthMode('login'); setAuthModalOpen(true); setMobileMenuOpen(false); }} className="w-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-center py-2.5 rounded-xl text-sm font-bold">Login / Register</button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        {activeTab !== 'admin' && <div className="mx-auto w-full max-w-7xl px-4"><AdSenseSlot publisher={publicContent.ads?.adsense_publisher_id || ''} slot={publicContent.ads?.adsense_header_slot || ''} enabled={publicContent.ads?.adsense_enabled === '1' && (window.innerWidth >= 768 ? publicContent.ads?.adsense_desktop_enabled === '1' : publicContent.ads?.adsense_mobile_enabled === '1')} /><AdSenseSlot publisher={publicContent.ads?.adsense_publisher_id || ''} slot={publicContent.ads?.adsense_content_slot || ''} enabled={publicContent.ads?.adsense_enabled === '1' && (window.innerWidth >= 768 ? publicContent.ads?.adsense_desktop_enabled === '1' : publicContent.ads?.adsense_mobile_enabled === '1')} /></div>}
        {activeTab === 'home' && (
          <div className="space-y-20 pb-28 bg-[#FAF7F2] text-[#333039] font-inter">
            {/* Hero Section */}
            <section className="relative overflow-hidden pt-16 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 bg-[#F3E7E5] text-[#452B3F] px-4 py-2 rounded-full text-xs font-semibold tracking-wide uppercase border border-[#C98791]/30">
                    <Sparkles className="w-4 h-4 text-[#C6A56B]" />
                    A little warmth. A lasting wish.
                  </div>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-playfair font-bold text-[#452B3F] tracking-tight leading-tight">
                    Turn Your Celebration Moments Into <span className="text-[#C98791] italic">Unforgettable Warm Wishes</span>
                  </h1>
                  <p className="text-base sm:text-lg text-[#333039]/80 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-inter">
                    Express your love in your language. Upload photograph, preserve personal identity, select from 4 professional designs, and download stunning high-resolution greetings for your loved ones.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                    <button
                      onClick={() => setActiveTab('create')}
                      className="w-full sm:w-auto bg-[#452B3F] hover:bg-[#333039] text-[#FAF7F2] text-sm font-semibold px-8 py-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#C6A56B]" />
                      Create Your Greeting
                    </button>
                    <button
                      onClick={() => setActiveTab('occasions')}
                      className="w-full sm:w-auto bg-white hover:bg-[#F3E7E5]/50 border border-[#C6A56B]/40 text-[#452B3F] text-sm font-semibold px-8 py-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      Explore Occasions
                      <ArrowRight className="w-4 h-4 text-[#C6A56B]" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 pt-4 text-xs font-medium text-[#333039]/70">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C6A56B]" />
                      Original Photo Preserved
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C6A56B]" />
                      Multi-Language Support
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C6A56B]" />
                      Instant HD Download
                    </div>
                  </div>
                </div>

                {/* Hero Showcase Cards */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Angel Photo Card */}
                  <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-xl border border-[#C6A56B]/20 relative">
                    <div className="absolute -top-3 -right-3 bg-[#C6A56B] text-white text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1 uppercase tracking-wider">
                      <Sparkles className="w-3 h-3" /> Sample AI Image
                    </div>
                    <div className="relative h-60 rounded-2xl overflow-hidden bg-slate-900 shadow-inner flex flex-col justify-end">
                      <img src="/assets/aistudio/angel_happy_birthda_2y_44fc23c1.png" alt="Sample AI Greeting Card - Happy Birthday Angel" className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"></div>
                      <div className="relative z-10 p-5 space-y-1">
                        <span className="inline-block bg-[#C98791] text-white font-bold text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-widest">
                          Featured Greeting
                        </span>
                        <h3 className="text-lg font-playfair font-bold text-white">Happy Birthday Angel!</h3>
                        <p className="text-xs text-slate-200 italic font-cormorant leading-relaxed">
                          "May all your dreams come true, and may every day bring you happiness."
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Video Showcase Card */}
                  <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-xl border border-[#C6A56B]/20 relative">
                    <div className="absolute -top-3 -right-3 bg-[#452B3F] text-white text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1 uppercase tracking-wider">
                      <Sparkles className="w-3 h-3" /> Showcase Video
                    </div>
                    <div className="relative h-60 rounded-2xl overflow-hidden bg-slate-900 shadow-inner flex flex-col justify-end">
                      <video
                        ref={videoRef}
                        src="/assets/aistudio/final_72d9e8e6.mp4"
                        autoPlay
                        loop
                        muted={videoMuted}
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover z-0"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = !videoMuted;
                          setVideoMuted(next);
                          if (videoRef.current) {
                            videoRef.current.muted = next;
                          }
                        }}
                        className="absolute top-3 right-3 z-20 bg-black/70 hover:bg-black/90 text-white px-3 py-1.5 rounded-full shadow-lg backdrop-blur-xs transition-all flex items-center gap-1.5 text-xs font-medium cursor-pointer border border-white/20"
                        title={videoMuted ? "Click to turn sound on" : "Click to mute"}
                      >
                        {videoMuted ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                            <span>Muted</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                            <span>Sound On</span>
                          </>
                        )}
                      </button>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none"></div>
                      <div className="relative z-10 p-5 space-y-1">
                        <span className="inline-block bg-[#C6A56B] text-white font-bold text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-widest">
                          Platform Video
                        </span>
                        <h3 className="text-lg font-playfair font-bold text-white">MyWarmWishes Experience</h3>
                        <p className="text-xs text-slate-200 italic font-cormorant leading-relaxed">
                          "Make Every Wish Personal."
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-[#F3E7E5] space-y-0.5">
                      <div className="flex items-center justify-between text-xs text-[#333039]/70">
                        <span className="font-medium">MyWarmWishes Standard & AI Studio</span>
                        <span className="font-bold text-[#452B3F]">Verified Sample</span>
                      </div>
                      <p className="text-[10px] text-slate-400 italic">AI Generated content and any similarity is pure coincidence</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Benefits Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
                <span className="text-xs font-bold tracking-widest text-[#C6A56B] uppercase">Why Choose Us</span>
                <h2 className="text-3xl sm:text-4xl font-playfair font-bold text-[#452B3F]">Crafted with Warmth and Care</h2>
                <p className="text-sm text-[#333039]/70">Designed for heartfelt personal connections and professional warmth.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-white rounded-3xl border border-[#C6A56B]/20 shadow-warm p-8 space-y-4 transition-transform hover:-translate-y-1">
                  <div className="w-14 h-14 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center shadow-inner">
                    <Sparkles className="w-7 h-7 text-[#C6A56B]" />
                  </div>
                  <h3 className="text-xl font-playfair font-bold text-[#452B3F]">4 Professional Designs</h3>
                  <p className="text-sm text-[#333039]/70 leading-relaxed font-inter">Explore four unique design styles crafted instantly via our browser-based Konva design engine without paid AI image APIs.</p>
                </div>
                <div className="bg-white rounded-3xl border border-[#C6A56B]/20 shadow-warm p-8 space-y-4 transition-transform hover:-translate-y-1">
                  <div className="w-14 h-14 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center shadow-inner">
                    <User className="w-7 h-7 text-[#C6A56B]" />
                  </div>
                  <h3 className="text-xl font-playfair font-bold text-[#452B3F]">Facial Identity Preserved</h3>
                  <p className="text-sm text-[#333039]/70 leading-relaxed font-inter">Your original photographs and family facial identity are preserved with care and authenticity in standard mode.</p>
                </div>
                <div className="bg-white rounded-3xl border border-[#C6A56B]/20 shadow-warm p-8 space-y-4 transition-transform hover:-translate-y-1">
                  <div className="w-14 h-14 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center shadow-inner">
                    <CreditCard className="w-7 h-7 text-[#C6A56B]" />
                  </div>
                  <h3 className="text-xl font-playfair font-bold text-[#452B3F]">Free Re-downloads</h3>
                  <p className="text-sm text-[#333039]/70 leading-relaxed font-inter">Pay once via your secure wallet and enjoy unlimited free re-downloads for all your purchased greeting designs.</p>
                </div>
              </div>
            </section>

            {/* Standard Greeting vs Advanced AI Greeting Comparison Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="bg-white rounded-3xl border border-[#C6A56B]/20 shadow-warm p-8 sm:p-12 space-y-8">
                <div className="text-center max-w-2xl mx-auto space-y-3">
                  <span className="text-xs font-bold tracking-widest text-[#C6A56B] uppercase">Mode Comparison</span>
                  <h2 className="text-3xl font-playfair font-bold text-[#452B3F]">Standard Greeting vs Advanced AI Greeting</h2>
                  <p className="text-sm text-[#333039]/70">Choose the perfect greeting experience to match your creative needs.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Standard Greeting Box */}
                  <div className="bg-[#FAF7F2] p-8 rounded-2xl border border-[#C98791]/30 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-playfair font-bold text-[#452B3F]">1. Standard Greeting</h3>
                      <span className="bg-[#C6A56B] text-white text-xs font-bold px-3 py-1 rounded-full">Most Popular</span>
                    </div>
                    <ul className="space-y-2.5 text-xs text-[#333039]/80">
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Uses our browser-based Konva design engine.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Does not use paid AI image-generation APIs.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Preserves the customer's original photograph.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Offers four different greeting designs.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Charges only the applicable purchase/download price.</li>
                    </ul>
                  </div>

                  {/* Advanced AI Greeting Box */}
                  <div className="bg-[#FAF7F2] p-8 rounded-2xl border border-[#C98791]/30 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-playfair font-bold text-[#452B3F]">2. Advanced AI Greeting</h3>
                      <span className="bg-[#452B3F] text-[#FAF7F2] text-xs font-bold px-3 py-1 rounded-full">Creative AI</span>
                    </div>
                    <ul className="space-y-2.5 text-xs text-[#333039]/80">
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Uses AI image-generation providers.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Has a separate generation package charge.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Clearly displays the generation cost before customer confirmation.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Download charges are separate.</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#C6A56B]" /> Failed generations automatically restore allocated INR wallet amount.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Gifting Occasions Catalog */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="flex flex-col sm:flex-row items-center justify-between mb-10">
                <div>
                  <span className="text-xs font-bold tracking-widest text-[#C6A56B] uppercase">Occasions & Celebrations</span>
                  <h2 className="text-3xl font-playfair font-bold text-[#452B3F] mt-1">Explore Gifting Occasions</h2>
                </div>
                <button
                  onClick={() => setActiveTab('occasions')}
                  className="mt-4 sm:mt-0 text-[#452B3F] font-bold text-sm hover:text-[#C6A56B] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  View All Occasions <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { name: 'Birthday', desc: 'Heartfelt birthday wishes & photo greetings', bg: 'from-[#C98791] to-[#C6A56B]' },
                  { name: 'Anniversary', desc: 'Celebrate years of love & togetherness', bg: 'from-[#452B3F] to-[#C98791]' },
                  { name: 'Wedding', desc: 'Elegant wedding blessings & moments', bg: 'from-[#C6A56B] to-[#452B3F]' },
                  { name: 'Diwali / Festivals', desc: 'Joyful festive celebrations & greetings', bg: 'from-[#452B3F] to-[#C6A56B]' }
                ].map((occ, idx) => (
                  <div
                    key={idx}
                    onClick={() => { setOccasion(occ.name); setActiveTab('create'); }}
                    className="group bg-white rounded-3xl border border-[#C6A56B]/20 shadow-warm p-6 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between space-y-4"
                  >
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${occ.bg} text-white flex items-center justify-center font-bold text-lg shadow-md group-hover:scale-105 transition-transform`}>
                      {occ.name[0]}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-playfair font-bold text-[#452B3F] group-hover:text-[#C6A56B] transition-colors">{occ.name}</h3>
                      <p className="text-xs text-[#333039]/70 leading-relaxed">{occ.desc}</p>
                    </div>
                    <div className="pt-2 text-xs font-bold text-[#452B3F] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Create Now <ArrowRight className="w-3.5 h-3.5 text-[#C6A56B]" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Proof / How It Works Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 bg-white rounded-3xl border border-[#C6A56B]/20 shadow-warm">
              <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
                <span className="text-xs font-bold tracking-widest text-[#C6A56B] uppercase">Simple Process</span>
                <h2 className="text-3xl font-playfair font-bold text-[#452B3F]">How It Works in 3 Simple Steps</h2>
                <p className="text-sm text-[#333039]/70">Create and download your personalized warm wish in under a minute.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="p-8 text-center space-y-4 bg-[#FAF7F2] rounded-2xl border border-[#F3E7E5]">
                  <div className="w-12 h-12 rounded-2xl bg-[#452B3F] text-white font-playfair font-bold flex items-center justify-center mx-auto text-base shadow-md">1</div>
                  <h4 className="font-playfair font-bold text-[#452B3F] text-lg">Upload & Select Occasion</h4>
                  <p className="text-xs text-[#333039]/70 leading-relaxed font-inter">Choose your occasion (Birthday, Anniversary, etc.), language (English, Hindi, Gujarati), and upload your photo.</p>
                </div>
                <div className="p-8 text-center space-y-4 bg-[#FAF7F2] rounded-2xl border border-[#F3E7E5]">
                  <div className="w-12 h-12 rounded-2xl bg-[#452B3F] text-white font-playfair font-bold flex items-center justify-center mx-auto text-base shadow-md">2</div>
                  <h4 className="font-playfair font-bold text-[#452B3F] text-lg">Preview 4 Design Styles</h4>
                  <p className="text-xs text-[#333039]/70 leading-relaxed font-inter">Review four distinct professional greeting designs crafted specially for your recipient via our browser-based Konva engine.</p>
                </div>
                <div className="p-8 text-center space-y-4 bg-[#FAF7F2] rounded-2xl border border-[#F3E7E5]">
                  <div className="w-12 h-12 rounded-2xl bg-[#452B3F] text-white font-playfair font-bold flex items-center justify-center mx-auto text-base shadow-md">3</div>
                  <h4 className="font-playfair font-bold text-[#452B3F] text-lg">Buy & Instant HD Download</h4>
                  <p className="text-xs text-[#333039]/70 leading-relaxed font-inter">Securely purchase with wallet balance (₹5) and download your clean, high-resolution image instantly.</p>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'create' && (
          <div className="py-12 bg-[#FAF7F2] min-h-screen">
            <KonvaGreetingDesigner
              initialOccasion={occasion}
              initialRecipient={recipientName}
              initialLanguage={language}
              supportedLanguages={publicContent.languages || ['English','Hindi','Gujarati']}
              initialMessage={customGreetingMessage}
              initialRelationship={relationship}
              editingWishId={editingWishId}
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
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              <h1 className="text-3xl font-bold text-slate-900">Occasions Library</h1>
              <p className="text-slate-600 text-sm mt-1">Explore supported occasions for English, Hindi, and Gujarati greetings.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {['Birthday', 'Anniversary', 'Wedding', 'Diwali / Festivals', 'Christmas & New Year', 'Congratulations', 'Get Well Soon', 'Business Greeting'].map((occ, i) => (
                <div key={i} className="bg-white p-6 rounded-3xl border border-rose-100 shadow-sm space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                    {occ[0]}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{occ}</h3>
                  <button onClick={() => { setOccasion(occ); setActiveTab('create'); }} className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1">
                    Create Greeting <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'wallet' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 font-inter bg-[#FAF7F2] text-[#333039]">
            {authToken && customer ? (
              <div className="space-y-8">
                {/* Prominent Wallet & Profile Hero Card */}
                <div className="bg-[#452B3F] rounded-3xl p-8 sm:p-10 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-8 border border-[#C6A56B]/30">
                  <div className="space-y-2 text-center md:text-left">
                    <div className="inline-flex items-center gap-1.5 bg-[#C6A56B]/20 text-[#C6A56B] px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
                      <Shield className="w-3.5 h-3.5" /> Verified Customer Dashboard
                    </div>
                    <h1 className="text-3xl font-playfair font-bold text-white">{customer.name || customer.email}</h1>
                    <p className="text-[#FAF7F2]/70 text-xs">{customer.email}</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl text-center space-y-3 min-w-[240px] border border-white/10">
                    <p className="text-xs uppercase tracking-wider text-[#FAF7F2]/80 font-bold">Current Wallet Balance</p>
                    <p className="text-4xl font-extrabold text-[#C6A56B] tabular-nums">₹{customer.balance.toFixed(2)}</p>
                    <button onClick={() => setTopUpModalOpen(true)} className="w-full bg-[#C6A56B] hover:bg-[#b59359] text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer">
                      + Recharge Wallet (INR)
                    </button>
                  </div>
                </div>

                {/* Segmented Sub-Navigation Tabs */}
                <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl border border-[#C6A56B]/20 shadow-xs">
                  <button
                    onClick={() => setDashboardSubTab('wallet')}
                    className={`flex-1 min-w-[140px] py-3 px-4 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${dashboardSubTab === 'wallet' ? 'bg-[#452B3F] text-white shadow-md' : 'text-[#333039]/70 hover:text-[#452B3F]'}`}
                  >
                    <CreditCard className="w-4 h-4 text-[#C6A56B]" />
                    Wallet & Transactions ({ledger.length})
                  </button>
                  <button
                    onClick={() => setDashboardSubTab('creations')}
                    className={`flex-1 min-w-[140px] py-3 px-4 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${dashboardSubTab === 'creations' ? 'bg-[#452B3F] text-white shadow-md' : 'text-[#333039]/70 hover:text-[#452B3F]'}`}
                  >
                    <Sparkles className="w-4 h-4 text-[#C6A56B]" />
                    My Creations ({wishes.length})
                  </button>
                  <button
                    onClick={() => setDashboardSubTab('purchases')}
                    className={`flex-1 min-w-[140px] py-3 px-4 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${dashboardSubTab === 'purchases' ? 'bg-[#452B3F] text-white shadow-md' : 'text-[#333039]/70 hover:text-[#452B3F]'}`}
                  >
                    <Gift className="w-4 h-4 text-[#C6A56B]" />
                    My Purchases & Downloads ({purchases.length})
                  </button>
                </div>

                {/* Section 1: Wallet & Transactions */}
                {dashboardSubTab === 'wallet' && (
                  <div className="bg-white border border-[#C6A56B]/20 rounded-3xl shadow-warm p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-[#F3E7E5] pb-4">
                      <div>
                        <h3 className="text-xl font-playfair font-bold text-[#452B3F]">Wallet Transaction Ledger</h3>
                        <p className="text-xs text-[#333039]/70 mt-0.5">Real INR wallet credits and debits history.</p>
                      </div>
                      <span className="text-xs font-bold text-[#C6A56B] bg-[#F3E7E5] px-3 py-1 rounded-full">
                        Balance: ₹{customer.balance.toFixed(2)}
                      </span>
                    </div>

                    {ledger.length === 0 ? (
                      <div className="text-center py-12 space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center mx-auto">
                          <CreditCard className="w-6 h-6 text-[#C6A56B]" />
                        </div>
                        <p className="text-sm font-bold text-[#452B3F]">No wallet transactions yet</p>
                        <p className="text-xs text-[#333039]/70">Top up your wallet to start creating and downloading greetings.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-[#333039]">
                          <thead className="bg-[#FAF7F2] text-[#452B3F] font-bold uppercase tracking-wider">
                            <tr>
                              <th className="p-3.5 rounded-l-xl">Type</th>
                              <th className="p-3.5">Amount (INR)</th>
                              <th className="p-3.5">Description / Reason</th>
                              <th className="p-3.5 rounded-r-xl">Date & Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F3E7E5]">
                            {ledger.map((item, idx) => {
                              const isCredit = item.type === 'recharge_webhook' || item.type === 'credit';
                              return (
                                <tr key={item.id || idx} className="hover:bg-[#FAF7F2]/50 transition-colors">
                                  <td className="p-3.5 font-bold">
                                    <span className={`px-2.5 py-1 rounded-full text-[11px] ${isCredit ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                      {isCredit ? 'Credited (+)' : 'Debited (-)'}
                                    </span>
                                  </td>
                                  <td className={`p-3.5 font-extrabold tabular-nums ${isCredit ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    {isCredit ? `+₹${Number(item.amount_inr).toFixed(2)}` : `-₹${Number(item.amount_inr).toFixed(2)}`}
                                  </td>
                                  <td className="p-3.5 font-medium text-[#333039]">{item.notes || item.type}</td>
                                  <td className="p-3.5 text-[#333039]/70 tabular-nums">{new Date(item.created_at).toLocaleString()}</td>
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
                  <div className="bg-white border border-[#C6A56B]/20 rounded-3xl shadow-warm p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-[#F3E7E5] pb-4">
                      <div>
                        <h3 className="text-xl font-playfair font-bold text-[#452B3F]">My Saved Creations</h3>
                        <p className="text-xs text-[#333039]/70 mt-0.5">Your saved greeting designs. Deleting a saved design will not affect completed purchases.</p>
                      </div>
                      <button onClick={() => setActiveTab('create')} className="bg-[#452B3F] text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs hover:bg-[#333039] transition-colors cursor-pointer">
                        + Create New Greeting
                      </button>
                    </div>

                    {wishes.length === 0 ? (
                      <div className="text-center py-16 space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center mx-auto">
                          <Sparkles className="w-6 h-6 text-[#C6A56B]" />
                        </div>
                        <p className="text-sm font-bold text-[#452B3F]">No saved greeting designs yet</p>
                        <p className="text-xs text-[#333039]/70">Create a personalized greeting card to see it saved here.</p>
                        <button onClick={() => setActiveTab('create')} className="mt-2 bg-[#452B3F] text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer">
                          Start Creating Now
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {wishes.map(wish => {
                          const hasPurchased = purchases.some(p => p.wish_id === wish.id);
                          return (
                            <div key={wish.id} className="bg-[#FAF7F2] border border-[#C6A56B]/20 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-xs">
                              <div className="space-y-3">
                                <WishThumbnail wish={wish} customerId={customer?.id || ''} token={authToken} />
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-[#452B3F] bg-[#F3E7E5] px-2.5 py-1 rounded-full uppercase tracking-wider">
                                      {wish.occasion}
                                    </span>
                                    <span className="text-[#333039]/60 tabular-nums">
                                      {new Date(wish.created_at).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <h4 className="text-base font-playfair font-bold text-[#452B3F]">
                                    For {wish.recipient_name}
                                  </h4>
                                  <div className="text-xs text-[#333039]/70 space-y-1">
                                    <p>Language: <span className="font-semibold">{wish.language}</span></p>
                                    {wish.relationship && <p>Relationship: <span className="font-semibold">{wish.relationship}</span></p>}
                                    {hasPurchased && <p className="text-emerald-700 font-bold">✓ Purchased & Downloadable</p>}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-3 border-t border-[#F3E7E5] gap-2">
                                <button
                                  onClick={() => handleContinueEditing(wish)}
                                  className="flex-1 bg-white border border-[#C6A56B]/40 text-[#452B3F] hover:bg-[#F3E7E5]/50 text-xs font-bold py-2 rounded-xl transition-colors text-center cursor-pointer"
                                >
                                  Continue Editing
                                </button>
                                <button
                                  onClick={() => { setWishToDelete(wish); setDeleteModalOpen(true); }}
                                  className="bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold px-3 py-2 rounded-xl transition-colors cursor-pointer"
                                  title="Delete Saved Design"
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
                  <div className="bg-white border border-[#C6A56B]/20 rounded-3xl shadow-warm p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-[#F3E7E5] pb-4">
                      <div>
                        <h3 className="text-xl font-playfair font-bold text-[#452B3F]">Completed Purchases & Downloads</h3>
                        <p className="text-xs text-[#333039]/70 mt-0.5">Download previously purchased greetings again without paying a second time.</p>
                      </div>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                        {purchases.length} Successful Purchase{purchases.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {purchases.length === 0 ? (
                      <div className="text-center py-16 space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center mx-auto">
                          <Gift className="w-6 h-6 text-[#C6A56B]" />
                        </div>
                        <p className="text-sm font-bold text-[#452B3F]">No completed purchases yet</p>
                        <p className="text-xs text-[#333039]/70">Purchased greetings will appear here with unlimited free re-downloads.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {purchases.map(p => (
                          <div key={p.id} className="bg-[#FAF7F2] border border-[#C6A56B]/20 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                  Purchased
                                </span>
                                <span className="text-xs text-[#333039]/60 tabular-nums">
                                  {new Date(p.created_at).toLocaleString()}
                                </span>
                              </div>
                              <h4 className="font-playfair font-bold text-[#452B3F] text-base">
                                {p.occasion} Greeting for {p.recipient_name}
                              </h4>
                              <p className="text-xs text-[#333039]/70">
                                Amount Paid: <span className="font-extrabold text-[#452B3F] tabular-nums">₹{p.price_inr}</span> • Design ID: {p.design_id}
                              </p>
                            </div>

                            <button
                              onClick={() => handleSecureDownload(p.id)}
                              className="w-full sm:w-auto bg-[#452B3F] hover:bg-[#333039] text-[#FAF7F2] text-xs font-bold px-6 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                            >
                              <Download className="w-4 h-4 text-[#C6A56B]" />
                              Download Again (Free)
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 bg-white rounded-3xl border border-[#C6A56B]/20 p-12 space-y-4 max-w-lg mx-auto shadow-warm">
                <div className="w-12 h-12 rounded-2xl bg-[#F3E7E5] text-[#452B3F] flex items-center justify-center mx-auto">
                  <User className="w-6 h-6 text-[#C6A56B]" />
                </div>
                <h2 className="text-2xl font-playfair font-bold text-[#452B3F]">Customer Login Required</h2>
                <p className="text-xs text-[#333039]/70 leading-relaxed">
                  Please log in or register to access your wallet balance, saved creations, and downloadable purchases.
                </p>
                <button onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }} className="w-full bg-[#452B3F] text-[#FAF7F2] font-bold py-3.5 rounded-xl text-sm shadow-md cursor-pointer">
                  Login Now
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'admin' && (
          adminToken ? (
            <AdminPortal token={adminToken} onLogout={() => { setAdminToken(null); localStorage.removeItem('mww_admin_token'); setActiveTab('home'); }} />
          ) : (
            <div className="max-w-md mx-auto px-4 py-12 text-center">
              <div className="rounded-3xl border border-rose-100 bg-white p-8 shadow-xl space-y-4">
                <Shield className="mx-auto h-10 w-10 text-rose-600" />
                <h2 className="text-2xl font-bold text-slate-900">Admin login required</h2>
                <p className="text-sm text-slate-500">Sign in with your authorised Google administrator account to open the management portal.</p>
                <button onClick={() => setAdminModalOpen(true)} className="rounded-xl bg-rose-600 px-5 py-3 font-bold text-white">Google Admin Login</button>
              </div>
            </div>
          )
        )}

        {activeTab === 'about' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6">
              <h1 className="text-3xl font-extrabold text-slate-900">About MyWarmWishes.com</h1>
              <p className="text-slate-600 leading-relaxed">
                MyWarmWishes.com is a production platform delivering thoughtful, personalized warm wishes and AI image greetings. Standard greetings preserve your original photograph and identity, while advanced AI scene editing is also available.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6 text-slate-700 text-sm leading-relaxed">
              <div className="border-b border-slate-200 pb-6 space-y-2">
                <h1 className="text-3xl font-extrabold text-slate-900">PRIVACY POLICY</h1>
                <p className="text-xs font-semibold text-rose-600">For My Warm Wishes (https://www.mywarmwishes.com)</p>
                <p className="text-xs text-slate-500">Effective Date: December 24, 2026 | Last Updated: December 24, 2026</p>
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
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6">
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-extrabold text-slate-900">Contact Us</h1>
                <p className="text-slate-600 text-sm">We'd love to hear from you. Get in touch with our team in Mumbai, India.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-3">
                  <h3 className="font-bold text-slate-900 text-base">Office Address</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    My Warm Wishes<br />
                    Mumbai, India
                  </p>
                </div>
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-3">
                  <h3 className="font-bold text-slate-900 text-base">Email Support</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    For inquiries, support, or feedback:<br />
                    <a href="mailto:support@mywarmwishes.com" className="text-rose-600 font-bold hover:underline">support@mywarmwishes.com</a>
                  </p>
                </div>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); alert('Thank you for reaching out! Our support team will get back to you at support@mywarmwishes.com within 24 hours.'); }} className="space-y-4 pt-4">
                <h3 className="font-bold text-slate-900 text-base">Send Us a Message</h3>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Name</label>
                  <input type="text" required placeholder="Amit Patel" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
                  <input type="email" required placeholder="amit@example.com" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Message</label>
                  <textarea rows={4} required placeholder="How can we help you today?" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                </div>
                <button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3.5 rounded-xl shadow-sm text-sm transition-all cursor-pointer">
                  Send Message
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'blog' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold bg-rose-50 text-rose-600 px-3 py-1 rounded-full uppercase tracking-wider">MyWarmWishes Journal</span>
              <h1 className="text-3xl font-extrabold text-slate-950">Blog & Celebration Guides</h1>
              <p className="text-slate-600 text-sm">Ideas, cultural insights and inspiration for every celebration.</p>
            </div>

            {selectedBlogPost ? (
              <article className="rounded-3xl border border-rose-100 bg-white p-8 shadow-sm space-y-4">
                <button onClick={() => setSelectedBlogPost(null)} className="text-sm font-bold text-rose-600">← Back to all posts</button>
                {selectedBlogPost.cover_image_url && <img src={selectedBlogPost.cover_image_url} alt="" className="w-full max-h-96 rounded-2xl object-cover"/>}
                <p className="text-xs text-slate-500">{selectedBlogPost.category} · {selectedBlogPost.published_at}</p>
                <h2 className="text-2xl font-extrabold">{selectedBlogPost.title}</h2>
                <p className="whitespace-pre-wrap leading-7 text-slate-700">{selectedBlogPost.content}</p>
              </article>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(publicContent.posts || []).map((post:any) => (
                  <button key={post.id} onClick={() => setSelectedBlogPost(post)} className="text-left bg-white p-6 rounded-2xl border border-slate-200 space-y-3 hover:shadow-md">
                    {post.cover_image_url && <img src={post.cover_image_url} alt="" className="w-full h-44 rounded-xl object-cover"/>}
                    <span className="text-xs font-bold text-rose-600">{post.category || 'Celebration Guide'}</span>
                    <h3 className="text-lg font-bold text-slate-900">{post.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{post.excerpt}</p>
                    <span className="text-sm font-bold text-rose-600">Read article →</span>
                  </button>
                ))}
                {(!publicContent.posts || publicContent.posts.length===0) && <p className="col-span-2 rounded-2xl border bg-white p-8 text-center text-slate-500">New celebration guides will appear here soon.</p>}
              </div>
            )}
          </div>
        )}

        {activeTab === 'utilities' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full uppercase tracking-wider">MyWarmWishes Toolset</span>
              <h1 className="text-3xl font-extrabold text-slate-950">Celebration Utilities & Tools</h1>
              <p className="text-slate-600 text-sm">Useful tools for creating and planning greetings.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-base font-bold text-slate-900">Greeting Studio</h3>
                <p className="text-sm text-slate-600">Create and personalise a greeting design.</p>
                <button onClick={() => setActiveTab('create')} className="bg-rose-600 text-white text-xs font-bold px-4 py-2 rounded-xl">Launch Greeting Studio</button>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-base font-bold text-slate-900">Wallet & Download History</h3>
                <p className="text-sm text-slate-600">Review wallet balance, transactions and purchased greeting downloads.</p>
                <button onClick={() => setActiveTab('wallet')} className="bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl">Open Wallet & History</button>
              </div>
              {(publicContent.utilities || []).map((utility:any) => (
                <div key={utility.id} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
                  <h3 className="text-base font-bold text-slate-900">{utility.title}</h3>
                  <p className="text-sm text-slate-600">{utility.description}</p>
                  {utility.target_url && <a href={utility.target_url} target="_blank" rel="noreferrer" className="inline-block bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl">Open utility</a>}
                </div>
              ))}
            </div>
            <KonvaGreetingDesigner
              customerBalance={customer?.balance}
              onBalanceUpdate={(newBalance) => setCustomer(prev => prev ? { ...prev, balance: newBalance } : null)}
            />
          </div>
        )}
                {activeTab !== 'admin' && <AdSenseSlot publisher={publicContent.ads?.adsense_publisher_id || ''} slot={publicContent.ads?.adsense_footer_slot || ''} enabled={publicContent.ads?.adsense_enabled === '1' && (window.innerWidth >= 768 ? publicContent.ads?.adsense_desktop_enabled === '1' : publicContent.ads?.adsense_mobile_enabled === '1')} />}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-rose-100 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs text-slate-500">
            <div className="space-y-2">
              <span className="font-bold text-slate-900 text-sm cursor-pointer" onClick={() => setActiveTab('home')}>MyWarmWishes.com</span>
              <p>Personalized AI greetings for every celebration.</p>
              <p className="text-slate-600 font-medium">Address: Mumbai, India</p>
              <p className="text-slate-600 font-medium">Support: support@mywarmwishes.com</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-700 uppercase mb-2">Greeting Options</h4>
              <p>Standard & Advanced AI</p>
              <p className="mb-3">Instant Download</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('occasions'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Occasions</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('wallet'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Wallet & Account</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}>Login / Register</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-700 uppercase mb-2">this website</h4>
              <p className="cursor-pointer hover:text-rose-600 transition-colors" onClick={() => { setActiveTab('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Home</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('create'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Create Greeting</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('blog'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Blog</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('utilities'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Utilities</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('about'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>About Us</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-700 uppercase mb-2">Contact & Wallet</h4>
              <p>Mumbai, India</p>
              <p className="mb-2">support@mywarmwishes.com</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('contact'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Contact Us</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('privacy'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Privacy Policy</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('wallet'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Wallet & Account</p>
              <p className="cursor-pointer hover:text-rose-600 transition-colors mt-1" onClick={() => { setActiveTab('admin'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Admin</p>
            </div>
          </div>
          
          <div className="pt-6 border-t border-slate-100 text-[11px] leading-relaxed text-slate-500 space-y-3">
            <p>
              You are bounded by our Terms of Service and Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 (as updated from time to time), issued by Ministry of Information and Technology, Government of India.
            </p>
            <p>
              By using our website and any of its resources you agree that we may terminate your access without any notice or reason if found violating our terms of service or any laws including non-refundable payments if it is non-acceptable behavior on our website and/or its service or found violating any laws. We may respond to any misuse or harmful conduct. By following these guidelines, you contribute to a safe, respectful and positive community where everyone can enjoy their experience on our website.
            </p>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-6">
            <button onClick={() => setAuthModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center space-y-1">
              <h3 className="text-2xl font-bold text-slate-900">{authMode === 'login' ? 'Customer Login' : 'Register Account'}</h3>
              <p className="text-xs text-slate-500">Access your wallet, purchase history, and downloads.</p>
            </div>
            {authError && <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl font-medium">{authError}</div>}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name *</label>
                    <input type="text" required placeholder="Amit Patel" value={nameInput} onChange={(e) => setNameInput(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number *</label>
                    <div className="flex gap-2">
                      <select value={countryCodeInput} onChange={(e) => setCountryCodeInput(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-sm font-medium cursor-pointer">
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
                      <input type="tel" required placeholder="9876543210" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                    </div>
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address *</label>
                <input type="email" required placeholder="amit@example.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password * {authMode === 'signup' && <span className="text-[10px] text-rose-600 font-normal lowercase">(min. 8 characters)</span>}</label>
                <input type="password" required minLength={8} placeholder="••••••••" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                {authMode === 'signup' && passwordInput.length > 0 && (
                  <p className={`text-[11px] mt-1.5 font-medium flex items-center gap-1 ${passwordInput.length >= 8 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {passwordInput.length >= 8 ? '✓ Valid password length (8+ characters)' : `⚠️ ${passwordInput.length}/8 characters minimum`}
                  </p>
                )}
              </div>
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Confirm Password *</label>
                  <input type="password" required minLength={8} placeholder="••••••••" value={confirmPasswordInput} onChange={(e) => setConfirmPasswordInput(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" />
                  {confirmPasswordInput.length > 0 && (
                    <p className={`text-[11px] mt-1.5 font-medium flex items-center gap-1 ${passwordInput === confirmPasswordInput ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {passwordInput === confirmPasswordInput ? '✓ Passwords match' : '⚠️ Passwords do not match'}
                    </p>
                  )}
                </div>
              )}
              <button type="submit" className="w-full bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold py-3.5 rounded-xl shadow-lg text-sm cursor-pointer">
                {authMode === 'login' ? 'Login' : 'Register'}
              </button>
            </form>
            <div className="text-center">
              <button onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')} className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer">
                {authMode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Login'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Up Modal */}
      {topUpModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-6">
            <button onClick={() => setTopUpModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center space-y-1">
              <h3 className="text-2xl font-bold text-slate-900">Recharge Wallet</h3>
              <p className="text-xs text-slate-500">Minimum recharge is ₹50. Funds never expire.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Select Amount (₹)</label>
                <div className="grid grid-cols-3 gap-3">
                  {['50', '100', '500'].map(amt => (
                    <button key={amt} onClick={() => setTopUpAmount(amt)} className={`py-3 rounded-xl font-bold text-sm border ${topUpAmount === amt ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleTopUp} className="w-full bg-gradient-to-r from-amber-500 to-rose-600 text-white font-bold py-3.5 rounded-xl shadow-lg text-sm">
                Proceed to Pay ₹{topUpAmount}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Warning Modal */}
      {advancedWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold text-slate-900">Advanced AI Editing Disclosure</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Advanced editing may alter facial appearance, background, or pose. Do you wish to confirm?
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setIsAdvanced(true); setAdvancedWarningModal(false); }} className="flex-1 bg-rose-600 text-white font-bold py-3 rounded-xl text-xs">
                Confirm & Continue
              </button>
              <button onClick={() => setAdvancedWarningModal(false)} className="bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-xl text-xs">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Wish Confirmation Modal */}
      {deleteModalOpen && wishToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 border border-[#C6A56B]/30 font-inter">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-playfair font-bold text-[#452B3F]">Delete Saved Design?</h3>
              <p className="text-xs text-[#333039]/70 leading-relaxed">
                Are you sure you want to delete the saved design for <span className="font-bold text-[#452B3F]">{wishToDelete.recipient_name}</span> ({wishToDelete.occasion})?
              </p>
              <p className="text-[11px] text-emerald-700 font-medium">
                Note: Completed purchases and their download history are securely preserved and will never be deleted.
              </p>
            </div>
            {deleteError && <div className="bg-rose-50 text-rose-800 text-xs p-3 rounded-xl font-medium">{deleteError}</div>}
            <div className="flex gap-3">
              <button onClick={handleDeleteWish} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl text-xs cursor-pointer transition-colors">
                Yes, Delete Design
              </button>
              <button onClick={() => { setDeleteModalOpen(false); setWishToDelete(null); setDeleteError(''); }} className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-3 px-6 rounded-xl text-xs cursor-pointer transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Login Modal with Google Authentication */}
      {adminModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-6">
            <button onClick={() => setAdminModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center space-y-2">
              <Shield className="w-10 h-10 text-rose-600 mx-auto" />
              <h3 className="text-2xl font-bold text-slate-900">Admin Authentication</h3>
              <p className="text-xs text-slate-500">Sign in with your authorized Google account to access the admin dashboard and management tools.</p>
            </div>
            
            <button
              onClick={handleGoogleAdminLogin}
              className="w-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold py-3.5 px-4 rounded-xl shadow-xs transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Continue with Google Account
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-xs uppercase font-medium">Or admin password</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  placeholder="admin@mywarmwishes.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Admin Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
              <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl shadow-md transition-colors cursor-pointer">
                Login with Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success Download Modal */}
      {successModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-slate-900">Greeting Purchased Successfully!</h3>
              <p className="text-xs text-slate-600">Your clean, watermark-free high-resolution greeting image is ready for download.</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-1">
              <p className="text-xs font-bold text-slate-800">{selectedDesign?.styleName}</p>
              <p className="text-xs text-slate-600 italic">"{selectedDesign?.message}"</p>
            </div>
            <div className="flex gap-3">
              <button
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
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Download High-Res Image
              </button>
              <button onClick={() => setSuccessModal(false)} className="bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-xl text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
