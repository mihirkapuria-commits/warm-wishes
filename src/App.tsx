/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Heart,
  Sparkles,
  Gift,
  Cake,
  Share2,
  Download,
  Copy,
  Check,
  User,
  LogIn,
  LogOut,
  Shield,
  CreditCard,
  History,
  Globe,
  Smile,
  MessageCircle,
  Mail,
  Send,
  Plus,
  Trash2,
  HelpCircle,
  Menu,
  X,
  FileText,
  Info,
  PhoneCall,
  Lock,
  ArrowRight,
  RefreshCw,
  Camera
} from 'lucide-react';

interface WishOption {
  id: string;
  styleName: string;
  tagline: string;
  message: string;
  cardTitle: string;
  suggestedBgTheme: string;
}

interface UserProfile {
  email: string;
  balance: number;
  createdAt: string;
  history: Array<{
    id: string;
    date: string;
    occasion: string;
    recipientName: string;
    relationship: string;
    language: string;
    tone: string;
    message: string;
    cardTitle: string;
  }>;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'create' | 'occasions' | 'how-it-works' | 'dashboard' | 'admin' | 'about' | 'contact' | 'privacy' | 'terms'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth state
  const [token, setToken] = useState<string | null>(localStorage.getItem('ai_warm_wishes_token'));
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Top up modal
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('20');

  // Admin state
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminData, setAdminData] = useState<any>(null);

  // Create Wish Form State
  const [occasion, setOccasion] = useState('Birthday');
  const [recipientName, setRecipientName] = useState('');
  const [relationship, setRelationship] = useState('Friend / Family');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Warm & Heartfelt');
  const [messageLength, setMessageLength] = useState('Medium');
  const [personalNote, setPersonalNote] = useState('');
  const [country, setCountry] = useState('Global / India');
  const [showCake, setShowCake] = useState(true);
  const [cakeCut, setCakeCut] = useState(true);

  // People Images State (up to 15 people)
  const [people, setPeople] = useState<Array<{ id: number; name: string; image: string; isKey: boolean }>>([
    { id: 1, name: 'Key Recipient', image: '', isKey: true }
  ]);

  // Generation state
  const [loading, setLoading] = useState(false);
  const [wishOptions, setWishOptions] = useState<WishOption[]>([]);
  const [selectedWish, setSelectedWish] = useState<WishOption | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadSuccessModal, setDownloadSuccessModal] = useState(false);
  const [downloadedWishItem, setDownloadedWishItem] = useState<any>(null);

  // Fetch user profile on token change
  useEffect(() => {
    if (token) {
      fetch('/api/user/profile', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.email) {
            setUserProfile(data);
          } else {
            localStorage.removeItem('ai_warm_wishes_token');
            setToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('ai_warm_wishes_token');
          setToken(null);
        });
    }
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('ai_warm_wishes_token', data.token);
        setToken(data.token);
        setUserProfile(authMode === 'login' ? { email: loginEmail, balance: data.user.balance, createdAt: new Date().toISOString(), history: data.user.history } : { email: loginEmail, balance: 25.00, createdAt: new Date().toISOString(), history: [] });
        setAuthModalOpen(false);
        setLoginEmail('');
        setLoginPassword('');
      } else {
        setAuthError(data.error || 'Authentication failed.');
      }
    } catch {
      setAuthError('Connection error. Please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ai_warm_wishes_token');
    setToken(null);
    setUserProfile(null);
    setActiveTab('home');
  };

  const handleTopUp = async () => {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch('/api/user/topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: topUpAmount })
      });
      const data = await res.json();
      if (data.success && userProfile) {
        setUserProfile({ ...userProfile, balance: data.balance });
        setTopUpModalOpen(false);
        alert(`Successfully added $${topUpAmount} to your balance! New balance: $${data.balance.toFixed(2)}`);
      }
    } catch {
      alert('Error topping up balance.');
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPasswordInput })
      });
      const data = await res.json();
      if (data.success) {
        setAdminToken(data.token);
        setAdminModalOpen(false);
        setActiveTab('admin');
        fetchAdminData(data.token);
      } else {
        alert('Invalid admin password.');
      }
    } catch {
      alert('Admin login error.');
    }
  };

  const fetchAdminData = async (admTok: string) => {
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${admTok}` }
      });
      const data = await res.json();
      setAdminData(data);
    } catch {
      console.error('Failed to fetch admin data');
    }
  };

  const handleGenerateWishes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim()) {
      alert('Please enter the recipient name.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/generate-wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          recipientName,
          relationship,
          language,
          tone,
          messageLength,
          personalNote,
          showCake,
          cakeCut,
          peopleCount: people.length,
          country
        })
      });
      const data = await res.json();
      if (data.success) {
        setWishOptions(data.options);
        // Scroll down or switch view if needed
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate wishes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadWish = async (wish: WishOption) => {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    if (userProfile && userProfile.balance < 2.00) {
      alert('Insufficient balance ($' + userProfile.balance.toFixed(2) + '). Please top up your account to download ($2.00 per download).');
      setTopUpModalOpen(true);
      return;
    }

    try {
      const res = await fetch('/api/download-wish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          wishItem: {
            occasion,
            recipientName,
            relationship,
            language,
            tone,
            message: wish.message,
            cardTitle: wish.cardTitle
          }
        })
      });
      const data = await res.json();
      if (data.success) {
        setUserProfile(prev => prev ? {
          ...prev,
          balance: data.newBalance,
          history: [data.historyEntry, ...prev.history]
        } : null);
        setDownloadedWishItem(wish);
        setDownloadSuccessModal(true);
      } else {
        alert(data.error || 'Download failed.');
      }
    } catch {
      alert('Download processing error.');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const addPerson = () => {
    if (people.length >= 15) {
      alert('Maximum 15 people allowed (10 primary + 5 additional).');
      return;
    }
    setPeople([...people, { id: people.length + 1, name: `Person ${people.length + 1}`, image: '', isKey: false }]);
  };

  const removePerson = (id: number) => {
    if (people.length <= 1) {
      alert('At least one person is required.');
      return;
    }
    setPeople(people.filter(p => p.id !== id));
  };

  const handleImageUpload = (id: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPeople(people.map(p => p.id === id ? { ...p, image: reader.result as string } : p));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50/60 via-rose-50/40 to-sky-50/50 text-slate-800 flex flex-col font-sans">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-rose-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-rose-500/20">
              <Heart className="w-6 h-6 fill-white/20" />
            </div>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">
                My Warm Wishes
              </span>
              <p className="text-xs text-slate-500 font-medium">Personalized AI Greetings & Image Cards</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-6 text-sm font-medium">
            <button
              onClick={() => setActiveTab('home')}
              className={`px-3 py-2 rounded-lg transition-colors ${activeTab === 'home' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Home
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5 ${activeTab === 'create' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              Create Wish
            </button>
            <button
              onClick={() => setActiveTab('occasions')}
              className={`px-3 py-2 rounded-lg transition-colors ${activeTab === 'occasions' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              Occasions
            </button>
            <button
              onClick={() => setActiveTab('how-it-works')}
              className={`px-3 py-2 rounded-lg transition-colors ${activeTab === 'how-it-works' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              How It Works
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`px-3 py-2 rounded-lg transition-colors ${activeTab === 'about' ? 'text-rose-600 bg-rose-50 font-semibold' : 'text-slate-600 hover:text-rose-600'}`}
            >
              About
            </button>
          </nav>

          {/* User Account / Auth / Balance */}
          <div className="hidden md:flex items-center space-x-3">
            {token && userProfile ? (
              <div className="flex items-center space-x-3 bg-rose-50/80 border border-rose-200/60 px-3.5 py-1.5 rounded-full">
                <div
                  className="flex items-center space-x-2 cursor-pointer"
                  onClick={() => setActiveTab('dashboard')}
                >
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs">
                    {userProfile.email[0].toUpperCase()}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-700 truncate max-w-[120px]">{userProfile.email}</p>
                    <p className="text-[11px] font-semibold text-emerald-600">Balance: ${userProfile.balance.toFixed(2)}</p>
                  </div>
                </div>
                <button
                  onClick={() => setTopUpModalOpen(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-xs transition-transform active:scale-95"
                >
                  + Top Up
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
                className="bg-gradient-to-r from-rose-600 to-amber-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-rose-500/20 hover:opacity-95 transition-all flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                Login / Register
              </button>
            )}

            {!adminToken && (
              <button
                onClick={() => setAdminModalOpen(true)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-lg text-xs font-medium flex items-center gap-1 border border-slate-200"
                title="Admin Login"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </button>
            )}
            {adminToken && (
              <button
                onClick={() => setActiveTab('admin')}
                className="bg-slate-800 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5"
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
              className="p-2 rounded-lg text-slate-600 hover:text-rose-600 focus:outline-hidden"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-rose-100 px-4 pt-2 pb-6 space-y-3 shadow-lg">
            <button
              onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }}
              className="block w-full text-left px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-rose-50"
            >
              Home
            </button>
            <button
              onClick={() => { setActiveTab('create'); setMobileMenuOpen(false); }}
              className="block w-full text-left px-3 py-2 rounded-lg font-medium text-rose-600 bg-rose-50"
            >
              Create Wish
            </button>
            <button
              onClick={() => { setActiveTab('occasions'); setMobileMenuOpen(false); }}
              className="block w-full text-left px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-rose-50"
            >
              Occasions
            </button>
            <button
              onClick={() => { setActiveTab('how-it-works'); setMobileMenuOpen(false); }}
              className="block w-full text-left px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-rose-50"
            >
              How It Works
            </button>
            <button
              onClick={() => { setActiveTab('about'); setMobileMenuOpen(false); }}
              className="block w-full text-left px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-rose-50"
            >
              About
            </button>
            <div className="pt-2 border-t border-slate-100">
              {token && userProfile ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-2 bg-rose-50 rounded-lg">
                    <span className="text-xs font-bold text-slate-700">{userProfile.email}</span>
                    <span className="text-xs font-bold text-emerald-600">${userProfile.balance.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 text-sm font-semibold text-rose-600"
                  >
                    My Dashboard & History
                  </button>
                  <button
                    onClick={() => { setTopUpModalOpen(true); setMobileMenuOpen(false); }}
                    className="w-full bg-amber-500 text-white text-center py-2 rounded-lg text-sm font-bold"
                  >
                    Top Up Balance
                  </button>
                  <button
                    onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                    className="w-full text-center py-2 text-sm font-semibold text-rose-600"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { setAuthMode('login'); setAuthModalOpen(true); setMobileMenuOpen(false); }}
                  className="w-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-center py-2.5 rounded-xl text-sm font-bold shadow-sm"
                >
                  Login / Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-grow">
        {activeTab === 'home' && (
          <div className="space-y-16 pb-20">
            {/* Hero Section */}
            <section className="relative overflow-hidden pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
              <div className="absolute inset-0 bg-gradient-to-r from-rose-100/50 via-amber-100/30 to-sky-100/40 rounded-3xl -z-10 filter blur-2xl"></div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 bg-rose-100 text-rose-700 px-4 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Thoughtful My Warm Wishes & Image Cards
                  </div>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    Create Memorable, <span className="bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">Personalized Wishes</span> & Image Greetings
                  </h1>
                  <p className="text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0">
                    Make family, friends, colleagues, and customers feel truly special. Upload photos, customize occasion details, choose cake celebration options, and let AI generate heartfelt messages and pristine watermark-free greeting cards.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                    <button
                      onClick={() => setActiveTab('create')}
                      className="w-full sm:w-auto bg-gradient-to-r from-rose-600 to-amber-500 text-white text-base font-bold px-8 py-4 rounded-2xl shadow-lg shadow-rose-500/25 hover:opacity-95 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-3"
                    >
                      <Sparkles className="w-5 h-5" />
                      Create a Wish Now
                    </button>
                    <button
                      onClick={() => setActiveTab('occasions')}
                      className="w-full sm:w-auto bg-white border border-slate-200 text-slate-700 text-base font-semibold px-8 py-4 rounded-2xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                    >
                      Explore Occasions
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-center lg:justify-start gap-6 pt-4 text-xs font-medium text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-500" />
                      Watermark-Free Images
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-500" />
                      Multi-Language (English, Hindi, etc.)
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-500" />
                      WhatsApp & Telegram Ready
                    </div>
                  </div>
                </div>

                {/* Hero Card Preview */}
                <div className="lg:col-span-5">
                  <div className="bg-white p-6 rounded-3xl shadow-2xl border border-rose-100 relative group transform transition-transform hover:scale-[1.01]">
                    <div className="absolute -top-3 -right-3 bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Featured Wish
                    </div>
                    <div className="relative h-64 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-900 via-purple-900 to-rose-900 flex flex-col items-center justify-center text-white p-6 text-center">
                      <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
                      <div className="w-20 h-20 rounded-full border-4 border-amber-400 overflow-hidden mb-3 shadow-lg bg-slate-800 flex items-center justify-center">
                        <img
                          src="/public/assets/aistudio/Gemini_Generated_Image_qovxcfqovxcfqovx_db914be2.png"
                          alt="Sample Greeting"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback if image path differs
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>
                      <h3 className="text-xl font-bold text-amber-300">Happy Birthday Ankitbhai!</h3>
                      <p className="text-xs text-rose-100 mt-2 italic max-w-xs">
                        "Wishing you a magnificent birthday filled with joy, breathtaking moments, and sweet celebrations!"
                      </p>
                      <div className="mt-4 inline-flex items-center gap-1 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-medium text-white">
                        <Cake className="w-3.5 h-3.5 text-amber-300" /> Cake Cutting Celebration
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                      <span>Occasion: Birthday</span>
                      <span className="font-semibold text-rose-600">AI Generated Design</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Features Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <h2 className="text-3xl font-bold text-slate-900">Why Choose My Warm Wishes?</h2>
                <p className="text-slate-600 mt-2">Designed for heartfelt personal moments and professional relationship building.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-6">
                    <Camera className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Multi-Person Photo Upload</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Upload photos for up to 10 key people plus 5 additional group members. Highlight key recipients and customize celebrations with cake options.
                  </p>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-6">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">4 Unique Tone Variations</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Instantly receive 4 distinct greeting options (Heartfelt, Joyful, Short & Sweet, Professional) tailored to your exact occasion and language.
                  </p>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-6">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Flexible Balance & Downloads</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Secure user login with email & password, balance tracking, easy top-ups, and watermark-free downloads ready for WhatsApp or Telegram.
                  </p>
                </div>
              </div>
            </section>

            {/* Occasions Showcase Banner */}
            <section className="bg-gradient-to-r from-rose-600 to-amber-500 py-16 text-white text-center px-4">
              <div className="max-w-4xl mx-auto space-y-6">
                <h2 className="text-3xl font-extrabold">Ready to make someone's day special?</h2>
                <p className="text-rose-100 max-w-xl mx-auto text-sm sm:text-base">
                  Choose from Birthdays, Anniversaries, Weddings, Festivals, Get-Well wishes, Professional greetings, and more.
                </p>
                <button
                  onClick={() => setActiveTab('create')}
                  className="bg-white text-rose-600 font-bold px-8 py-3.5 rounded-2xl shadow-lg hover:bg-rose-50 transition-colors"
                >
                  Start Creating Now
                </button>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'create' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="bg-rose-100 text-rose-700 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                Wish Creation Studio
              </span>
              <h1 className="text-3xl font-bold text-slate-900 mt-3">Design Your Personalized Greeting</h1>
              <p className="text-slate-600 text-sm mt-1">Provide recipient details, upload photos, and let AI generate 4 custom options.</p>
            </div>

            <form onSubmit={handleGenerateWishes} className="bg-white border border-rose-100 shadow-xl rounded-3xl p-6 sm:p-10 space-y-8">
              {/* Step 1: Occasion & Recipient */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
                  <Gift className="w-5 h-5 text-rose-600" />
                  1. Occasion & Recipient Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Occasion</label>
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    >
                      <option value="Birthday">Birthday</option>
                      <option value="Anniversary">Anniversary</option>
                      <option value="Wedding">Wedding</option>
                      <option value="Diwali / Festivals">Diwali / Festivals</option>
                      <option value="Christmas & New Year">Christmas & New Year</option>
                      <option value="Congratulations">Congratulations</option>
                      <option value="Appreciation & Thank You">Appreciation & Thank You</option>
                      <option value="Get Well Soon / Recovery">Get Well Soon / Recovery</option>
                      <option value="Condolence / Sympathy">Condolence / Sympathy</option>
                      <option value="Business / Customer Greeting">Business / Customer Greeting</option>
                      <option value="Everyday Encouragement">Everyday Encouragement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Recipient Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ankitbhai"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Relationship</label>
                    <select
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    >
                      <option value="Friend / Family">Friend / Family</option>
                      <option value="Spouse / Partner">Spouse / Partner</option>
                      <option value="Parent / Grandparent">Parent / Grandparent</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Colleague / Coworker">Colleague / Coworker</option>
                      <option value="Boss / Manager">Boss / Manager</option>
                      <option value="Customer / Business Client">Customer / Business Client</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi (हिंदी)</option>
                      <option value="Spanish">Spanish (Español)</option>
                      <option value="French">French (Français)</option>
                      <option value="German">German (Deutsch)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Preferred Tone</label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    >
                      <option value="Warm & Heartfelt">Warm & Heartfelt</option>
                      <option value="Simple & Sweet">Simple & Sweet</option>
                      <option value="Formal & Respectful">Formal & Respectful</option>
                      <option value="Friendly & Casual">Friendly & Casual</option>
                      <option value="Funny & Playful">Funny & Playful</option>
                      <option value="Professional & Polite">Professional & Polite</option>
                      <option value="Romantic">Romantic</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Message Length</label>
                    <select
                      value={messageLength}
                      onChange={(e) => setMessageLength(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    >
                      <option value="Short">Short (1-2 sentences)</option>
                      <option value="Medium">Medium (Paragraph)</option>
                      <option value="Long">Long & Detailed</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Step 2: People Photos & Celebration Options */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Camera className="w-5 h-5 text-amber-500" />
                    2. People Images & Celebration Style (Up to 15 people)
                  </h3>
                  <button
                    type="button"
                    onClick={addPerson}
                    className="bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Person Photo
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {people.map((p, idx) => (
                    <div key={p.id} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl relative space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">
                          {idx === 0 ? 'Key Recipient 1 (Primary)' : `Person ${idx + 1}`}
                        </span>
                        {people.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePerson(p.id)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                          {p.image ? (
                            <img src={p.image} alt="Uploaded" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-6 h-6 text-slate-300" />
                          )}
                        </div>
                        <div className="flex-1">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageUpload(p.id, e)}
                            className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100 w-full"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cake Celebration Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 bg-rose-50/50 p-4 rounded-2xl border border-rose-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-800">Show Birthday/Celebration Cake?</p>
                      <p className="text-xs text-slate-500">Include a cake graphic in the greeting card.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={showCake}
                      onChange={(e) => setShowCake(e.target.checked)}
                      className="w-5 h-5 text-rose-600 rounded-md focus:ring-rose-500"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-800">Is the Key Person cutting the cake?</p>
                      <p className="text-xs text-slate-500">Or just celebrating together?</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={cakeCut}
                      onChange={(e) => setCakeCut(e.target.checked)}
                      className="w-5 h-5 text-rose-600 rounded-md focus:ring-rose-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Personal Memory / Custom Note (Optional)</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Remember our wonderful trip to the mountains last year..."
                    value={personalNote}
                    onChange={(e) => setPersonalNote(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold px-10 py-4 rounded-2xl shadow-lg shadow-rose-500/25 hover:opacity-95 transition-all flex items-center gap-2.5 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Generating 4 AI Options...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate 4 AI Greeting Options
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Results Section */}
            {wishOptions.length > 0 && (
              <div className="space-y-6 pt-6">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-slate-900">Choose Your Favorite AI Greeting</h3>
                  <p className="text-slate-600 text-sm">Select 1 option to copy, share on WhatsApp/Telegram/Email, or download ($2.00 fee from your balance).</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {wishOptions.map((wish, index) => (
                    <div
                      key={wish.id || index}
                      className="bg-white rounded-3xl border border-rose-100 shadow-lg p-6 flex flex-col justify-between hover:shadow-xl transition-shadow relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 bg-gradient-to-l from-rose-600 to-amber-500 text-white text-[11px] font-extrabold px-3 py-1 rounded-bl-2xl">
                        Option {index + 1}: {wish.styleName}
                      </div>

                      <div className="space-y-4 pt-2">
                        <div>
                          <h4 className="text-lg font-bold text-slate-900">{wish.cardTitle}</h4>
                          <p className="text-xs text-rose-600 font-semibold">{wish.tagline}</p>
                        </div>

                        {/* Visual Card Preview Box */}
                        <div className="rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 p-6 text-white relative flex flex-col items-center justify-center text-center shadow-inner min-h-[160px]">
                          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1.5px,transparent_1.5px)] [background-size:12px_12px]"></div>
                          {people[0]?.image && (
                            <div className="w-16 h-16 rounded-full border-2 border-amber-400 overflow-hidden mb-2 shadow-md">
                              <img src={people[0].image} alt="Recipient" className="w-full h-full object-cover" />
                            </div>
                          )}
                          <p className="text-sm font-medium text-amber-200 italic leading-relaxed">
                            "{wish.message}"
                          </p>
                          {showCake && (
                            <div className="mt-2 flex items-center gap-1 text-[10px] text-amber-300 bg-black/30 px-2.5 py-0.5 rounded-full">
                              <Cake className="w-3 h-3" /> {cakeCut ? 'Cake Cutting Celebration' : 'Celebration'}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                        <button
                          onClick={() => copyToClipboard(wish.message, wish.id)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
                        >
                          {copiedId === wish.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          {copiedId === wish.id ? 'Copied!' : 'Copy Text'}
                        </button>

                        <div className="flex items-center gap-2">
                          <a
                            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(wish.message + '\n\n- Created with My Warm Wishes')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp
                          </a>

                          <button
                            onClick={() => handleDownloadWish(wish)}
                            className="bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md hover:opacity-95 flex items-center gap-1.5"
                          >
                            <Download className="w-4 h-4" /> Download ($2.00)
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'occasions' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
            <div className="text-center max-w-2xl mx-auto">
              <span className="bg-rose-100 text-rose-700 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                Occasion Library
              </span>
              <h1 className="text-3xl font-bold text-slate-900 mt-3">Explore Supported Occasions</h1>
              <p className="text-slate-600 text-sm mt-1">Create thoughtful greetings for every milestone, festival, and professional moment.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { title: 'Birthday', desc: 'Heartfelt wishes with photo frames and cake cutting celebrations.', icon: Cake, color: 'bg-rose-100 text-rose-600' },
                { title: 'Anniversary', desc: 'Romantic and warm messages celebrating years of love and companionship.', icon: Heart, color: 'bg-amber-100 text-amber-600' },
                { title: 'Weddings', desc: 'Elegant and joyful wedding greetings for couples and families.', icon: Sparkles, color: 'bg-purple-100 text-purple-600' },
                { title: 'Festivals (Diwali, Xmas, Eid)', desc: 'Festive blessings and vibrant holiday card designs.', icon: Gift, color: 'bg-emerald-100 text-emerald-600' },
                { title: 'Congratulations', desc: 'Celebrate promotions, graduations, and achievements.', icon: Check, color: 'bg-sky-100 text-sky-600' },
                { title: 'Appreciation & Thank You', desc: 'Express sincere gratitude to colleagues, mentors, or friends.', icon: Smile, color: 'bg-indigo-100 text-indigo-600' },
                { title: 'Get Well Soon / Recovery', desc: 'Gentle, comforting words for speedy recovery and health.', icon: Heart, color: 'bg-teal-100 text-teal-600' },
                { title: 'Condolence / Sympathy', desc: 'Respectful, sensitive, and deeply supportive messages.', icon: Shield, color: 'bg-slate-100 text-slate-600' },
                { title: 'Business & Customer Greetings', desc: 'Polite professional messages for clients, partners, and employees.', icon: User, color: 'bg-amber-100 text-amber-700' }
              ].map((occ, idx) => {
                const IconComponent = occ.icon;
                return (
                  <div key={idx} className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm hover:shadow-md transition-shadow space-y-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${occ.color}`}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">{occ.title}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">{occ.desc}</p>
                    <button
                      onClick={() => { setOccasion(occ.title); setActiveTab('create'); }}
                      className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 pt-2"
                    >
                      Create Wish for {occ.title} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'how-it-works' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
            <div className="text-center">
              <span className="bg-rose-100 text-rose-700 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                Guide
              </span>
              <h1 className="text-3xl font-bold text-slate-900 mt-3">How My Warm Wishes Works</h1>
              <p className="text-slate-600 text-sm mt-1">Simple steps to create and share your personalized greeting cards.</p>
            </div>

            <div className="space-y-8">
              {[
                { step: '01', title: 'Select Occasion & Recipient', desc: 'Choose your occasion, language, relationship, and tone. Enter the recipient name.' },
                { step: '02', title: 'Upload Photos & Celebration Details', desc: 'Upload images of the key person and friends/family (up to 15 people). Specify if you want to show a cake or cake cutting.' },
                { step: '03', title: 'Generate 4 AI Options', desc: 'AI generates 4 distinct greeting messages and card themes tailored to your preferences.' },
                { step: '04', title: 'Download, Copy & Share', desc: 'Copy text instantly, share on WhatsApp or Telegram, or download a clean watermark-free image using your account balance.' }
              ].map((s, idx) => (
                <div key={idx} className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm flex items-start space-x-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-md shadow-rose-500/20">
                    {s.step}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-900">{s.title}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            {token && userProfile ? (
              <div className="space-y-8">
                {/* Account Banner */}
                <div className="bg-gradient-to-r from-rose-600 to-amber-500 rounded-3xl p-8 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="space-y-2 text-center sm:text-left">
                    <div className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                      <User className="w-3.5 h-3.5" /> Logged in User
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold">{userProfile.email}</h1>
                    <p className="text-rose-100 text-xs">Member since: {new Date(userProfile.createdAt).toLocaleDateString()}</p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl text-center space-y-3 min-w-[220px]">
                    <p className="text-xs uppercase tracking-wider text-rose-100 font-bold">Available Balance</p>
                    <p className="text-3xl font-extrabold text-amber-300">${userProfile.balance.toFixed(2)}</p>
                    <button
                      onClick={() => setTopUpModalOpen(true)}
                      className="w-full bg-white text-rose-600 font-bold py-2 rounded-xl text-xs shadow-md hover:bg-rose-50 transition-colors"
                    >
                      + Top Up Balance
                    </button>
                  </div>
                </div>

                {/* History Section */}
                <div className="bg-white border border-rose-100 shadow-lg rounded-3xl p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <History className="w-5 h-5 text-rose-600" />
                      Activity & Generation History
                    </h3>
                    <span className="text-xs font-semibold bg-rose-50 text-rose-700 px-3 py-1 rounded-full">
                      {userProfile.history.length} Downloads
                    </span>
                  </div>

                  {userProfile.history.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-40" />
                      <p>No download history yet. Create and download your first greeting card!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {userProfile.history.map((item) => (
                        <div key={item.id} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-md">
                                {item.occasion}
                              </span>
                              <span className="text-xs text-slate-500">
                                {new Date(item.date).toLocaleString()}
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-slate-900">For {item.recipientName} ({item.relationship})</h4>
                            <p className="text-xs text-slate-600 line-clamp-1 italic">"{item.message}"</p>
                          </div>
                          <button
                            onClick={() => copyToClipboard(item.message, item.id)}
                            className="bg-white border border-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-50 shrink-0 flex items-center gap-1.5"
                          >
                            {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                            {copiedId === item.id ? 'Copied' : 'Copy Message'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-20 space-y-4">
                <p className="text-slate-600">Please login to access your dashboard and history.</p>
                <button
                  onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                  className="bg-rose-600 text-white font-bold px-6 py-3 rounded-xl text-sm"
                >
                  Login Now
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            {adminToken ? (
              <div className="space-y-8">
                <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex items-center justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 bg-amber-400/20 text-amber-300 px-3 py-1 rounded-full text-xs font-semibold mb-2">
                      <Shield className="w-3.5 h-3.5" /> Admin Portal
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold">Website Operations & Analytics</h1>
                  </div>
                  <button
                    onClick={() => { setAdminToken(null); setActiveTab('home'); }}
                    className="bg-rose-600 text-white font-bold px-4 py-2 rounded-xl text-xs"
                  >
                    Logout Admin
                  </button>
                </div>

                {adminData && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-3xl border border-rose-100 shadow-sm space-y-2">
                      <p className="text-xs font-bold text-slate-400 uppercase">Total Users Registered</p>
                      <p className="text-3xl font-extrabold text-slate-900">{adminData.totalUsers}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl border border-rose-100 shadow-sm space-y-2">
                      <p className="text-xs font-bold text-slate-400 uppercase">Total Generations & Downloads</p>
                      <p className="text-3xl font-extrabold text-rose-600">{adminData.totalGenerations}</p>
                    </div>
                  </div>
                )}

                <div className="bg-white border border-rose-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-6">
                  <h3 className="text-xl font-bold text-slate-900">Registered Users List</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                      <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-xs">
                        <tr>
                          <th className="p-3.5 rounded-l-xl">Email</th>
                          <th className="p-3.5">Balance</th>
                          <th className="p-3.5">Generations</th>
                          <th className="p-3.5 rounded-r-xl">Joined Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminData?.users?.map((u: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-3.5 font-semibold text-slate-900">{u.email}</td>
                            <td className="p-3.5 text-emerald-600 font-bold">${u.balance.toFixed(2)}</td>
                            <td className="p-3.5">{u.generationsCount}</td>
                            <td className="p-3.5">{new Date(u.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-md mx-auto bg-white p-8 rounded-3xl shadow-xl border border-rose-100 space-y-6">
                <div className="text-center">
                  <Shield className="w-10 h-10 text-rose-600 mx-auto mb-2" />
                  <h2 className="text-2xl font-bold text-slate-900">Admin Login</h2>
                  <p className="text-slate-500 text-xs mt-1">Enter admin password to manage site operations.</p>
                </div>
                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Admin Password</label>
                    <input
                      type="password"
                      required
                      placeholder="Enter admin password (adminpassword123)"
                      value={adminPasswordInput}
                      onChange={(e) => setAdminPasswordInput(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl shadow-md hover:bg-slate-800 transition-colors"
                  >
                    Access Admin Panel
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {activeTab === 'about' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6">
              <h1 className="text-3xl font-extrabold text-slate-900">About My Warm Wishes</h1>
              <p className="text-slate-600 leading-relaxed">
                My Warm Wishes is an independent website designed to help people create thoughtful, personalized warm wishes and AI image greetings for family, friends, colleagues, customers, and important people in their lives.
              </p>
              <p className="text-slate-600 leading-relaxed">
                Our platform combines advanced AI language models with multi-person photo uploads and custom celebration options (such as cakes and cake cutting) to deliver meaningful, watermark-free greetings that feel truly personal rather than generic.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6">
              <h1 className="text-3xl font-extrabold text-slate-900">Contact Us</h1>
              <p className="text-slate-600 leading-relaxed">
                Have questions, feedback, or need assistance? We would love to hear from you.
              </p>
              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-3 text-slate-700">
                  <Mail className="w-5 h-5 text-rose-600" />
                  <span className="font-semibold">support@aiwarmwishes.com</span>
                </div>
                <div className="flex items-center gap-3 text-slate-700">
                  <PhoneCall className="w-5 h-5 text-rose-600" />
                  <span className="font-semibold">+1 (800) 555-WISH</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6">
              <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
              <p className="text-slate-600 leading-relaxed">
                We collect the minimum information required to operate your account (email address and password). Uploaded photos and prompts are processed securely and are not retained longer than necessary or used for external model training without explicit consent.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'terms' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-rose-100 shadow-sm space-y-6">
              <h1 className="text-3xl font-extrabold text-slate-900">Terms of Use</h1>
              <p className="text-slate-600 leading-relaxed">
                By using My Warm Wishes, you agree to generate respectful, polite, and lawful greeting messages. Generated image cards are watermark-free for personal and professional sharing on WhatsApp, Telegram, and email.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-rose-100 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white">
                <Heart className="w-4 h-4 fill-white/20" />
              </div>
              <span className="font-bold text-slate-900">My Warm Wishes</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Thoughtful, personalized warm wishes and AI image greetings for every occasion.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 tracking-wider mb-3">Quick Links</h4>
            <ul className="space-y-2 text-xs text-slate-600 font-medium">
              <li><button onClick={() => setActiveTab('create')} className="hover:text-rose-600">Create Wish</button></li>
              <li><button onClick={() => setActiveTab('occasions')} className="hover:text-rose-600">Occasions Library</button></li>
              <li><button onClick={() => setActiveTab('how-it-works')} className="hover:text-rose-600">How It Works</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 tracking-wider mb-3">Legal & Trust</h4>
            <ul className="space-y-2 text-xs text-slate-600 font-medium">
              <li><button onClick={() => setActiveTab('privacy')} className="hover:text-rose-600">Privacy Policy</button></li>
              <li><button onClick={() => setActiveTab('terms')} className="hover:text-rose-600">Terms of Use</button></li>
              <li><button onClick={() => setActiveTab('contact')} className="hover:text-rose-600">Contact Us</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 tracking-wider mb-3">AI Disclosure</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              All messages and greeting layouts are AI-generated and watermark-free on website downloads.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 mt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
          <p>© {new Date().getFullYear()} My Warm Wishes. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 sm:mt-0">
            <button onClick={() => setActiveTab('privacy')} className="hover:text-slate-600">Privacy</button>
            <button onClick={() => setActiveTab('terms')} className="hover:text-slate-600">Terms</button>
            <button onClick={() => setActiveTab('contact')} className="hover:text-slate-600">Support</button>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-6">
            <button
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2">
                <User className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">
                {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
              </h3>
              <p className="text-xs text-slate-500">
                {authMode === 'login' ? 'Login with your email and password' : 'First-time users create a password with email'}
              </p>
            </div>

            {authError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl font-medium">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="your.email@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold py-3.5 rounded-xl shadow-lg hover:opacity-95 transition-all text-sm"
              >
                {authMode === 'login' ? 'Login to Dashboard' : 'Register & Get $25 Bonus'}
              </button>
            </form>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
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
            <button
              onClick={() => setTopUpModalOpen(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-2">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Top Up Balance</h3>
              <p className="text-xs text-slate-500">Add funds to your account for downloading AI greeting cards.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Select Amount ($)</label>
                <div className="grid grid-cols-3 gap-3">
                  {['10', '20', '50'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTopUpAmount(amt)}
                      className={`py-3 rounded-xl font-bold text-sm border transition-colors ${topUpAmount === amt ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleTopUp}
                className="w-full bg-gradient-to-r from-amber-500 to-rose-600 text-white font-bold py-3.5 rounded-xl shadow-lg hover:opacity-95 transition-all text-sm"
              >
                Confirm Top Up (${topUpAmount}.00)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Download Success Modal */}
      {downloadSuccessModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-slate-900">Download Successful!</h3>
              <p className="text-xs text-slate-600">
                $2.00 has been deducted from your balance. Your watermark-free greeting card is ready!
              </p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2">
              <p className="text-xs font-bold text-slate-700">Card: {downloadedWishItem?.cardTitle}</p>
              <p className="text-xs text-slate-600 italic">"{downloadedWishItem?.message}"</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  const blob = new Blob([`My Warm Wishes Greeting Card\n\nTitle: ${downloadedWishItem?.cardTitle}\nMessage:\n${downloadedWishItem?.message}\n\nGenerated with My Warm Wishes (Watermark-free)`], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `AI-Warm-Wish-${recipientName || 'Greeting'}.txt`;
                  a.click();
                }}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Save Card File
              </button>
              <button
                onClick={() => setDownloadSuccessModal(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-3 px-6 rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
