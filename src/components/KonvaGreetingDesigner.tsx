import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Circle, Group, Line } from 'react-konva';
import { Sparkles, Download, Layers, AlertTriangle, CreditCard, CheckCircle2, X } from 'lucide-react';
import { removeBackground } from '@imgly/background-removal';

interface KonvaGreetingDesignerProps {
  initialPhotoUrl?: string | null;
  initialRecipient?: string;
  initialOccasion?: string;
  initialLanguage?: string;
  initialMessage?: string;
  customerBalance?: number;
  onBalanceUpdate?: (newBalance: number) => void;
}

export function KonvaGreetingDesigner({
  initialPhotoUrl,
  initialRecipient = 'Anuja',
  initialOccasion = 'Birthday',
  initialLanguage = 'English',
  initialMessage = 'May all your dreams come true, good health, happiness and success always.',
  customerBalance,
  onBalanceUpdate
}: KonvaGreetingDesignerProps) {
  const [recipient, setRecipient] = useState(initialRecipient);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [language, setLanguage] = useState(initialLanguage);
  const [photoOption, setPhotoOption] = useState<'full' | 'cutout' | 'destination'>('full');
  const [destinationBg, setDestinationBg] = useState<'london' | 'niagara' | 'statue'>('london');
  const [presentationStyle, setPresentationStyle] = useState<'card' | 'photoOnly'>('card');
  const [customMessage, setCustomMessage] = useState(initialMessage);
  
  const [photoSrc, setPhotoSrc] = useState<string>(
    initialPhotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80'
  );
  const [cutoutSrc, setCutoutSrc] = useState<string>('');
  const [processingCutout, setProcessingCutout] = useState(false);
  const [cutoutError, setCutoutError] = useState<string | null>(null);

  // Pricing & Purchases state
  const [standardPrice, setStandardPrice] = useState<number>(5.0);
  const [purchasedDesigns, setPurchasedDesigns] = useState<Record<string, string>>({}); // designId -> purchaseId
  const [savingWish, setSavingWish] = useState(false);
  const [savedWishId, setSavedWishId] = useState<string | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  // Confirmation Modal State
  const [confirmingDesign, setConfirmingDesign] = useState<{ id: string; stageRef: any; name: string } | null>(null);

  // Loaded images for Konva
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [cutoutImg, setCutoutImg] = useState<HTMLImageElement | null>(null);
  const [destImg, setDestImg] = useState<HTMLImageElement | null>(null);

  const stageRef1 = useRef<any>(null);
  const stageRef2 = useRef<any>(null);
  const stageRef3 = useRef<any>(null);
  const stageRef4 = useRef<any>(null);

  const lastProcessedPhotoRef = useRef<string>('');

  const destinationUrls = {
    london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1000&auto=format&fit=crop&q=80',
    niagara: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1000&auto=format&fit=crop&q=80',
    statue: 'https://images.unsplash.com/photo-1485738422979-f5c462d49f74?w=1000&auto=format&fit=crop&q=80'
  };

  useEffect(() => {
    fetch('/api/pricing')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.standardPrice !== undefined) {
          setStandardPrice(Number(data.standardPrice));
        }
      })
      .catch(() => {
        setStandardPrice(5.0);
      });
  }, []);

  useEffect(() => {
    if (initialPhotoUrl && initialPhotoUrl !== photoSrc) {
      setPhotoSrc(initialPhotoUrl);
    }
    if (initialRecipient) setRecipient(initialRecipient);
    if (initialOccasion) setOccasion(initialOccasion);
    if (initialLanguage) setLanguage(initialLanguage);
    if (initialMessage) setCustomMessage(initialMessage);
  }, [initialPhotoUrl, initialRecipient, initialOccasion, initialLanguage, initialMessage]);

  const runAIBgRemoval = async (imgSrc: string) => {
    if (lastProcessedPhotoRef.current === imgSrc) return;
    lastProcessedPhotoRef.current = imgSrc;
    setProcessingCutout(true);
    setCutoutError(null);
    setCutoutSrc('');
    try {
      const blob = await removeBackground(imgSrc, {
        publicPath: 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@latest/dist/'
      });
      const url = URL.createObjectURL(blob);
      setCutoutSrc(url);
    } catch (err: any) {
      console.warn('AI background removal error:', err);
      setCutoutError('Background removal extraction failed. Original photograph preserved.');
      setCutoutSrc('');
      if (photoOption === 'destination' || photoOption === 'cutout') {
        setPhotoOption('full');
      }
    } finally {
      setProcessingCutout(false);
    }
  };

  useEffect(() => {
    if (photoSrc && lastProcessedPhotoRef.current !== photoSrc) {
      runAIBgRemoval(photoSrc);
    }
  }, [photoSrc]);

  useEffect(() => {
    if (photoSrc) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = photoSrc;
      img.onload = () => setPhotoImg(img);
    }
  }, [photoSrc]);

  useEffect(() => {
    if (cutoutSrc) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = cutoutSrc;
      img.onload = () => setCutoutImg(img);
    } else {
      setCutoutImg(null);
    }
  }, [cutoutSrc]);

  useEffect(() => {
    const url = destinationUrls[destinationBg];
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    img.onload = () => setDestImg(img);
  }, [destinationBg]);

  const saveDesignsToCloud = async (): Promise<string | null> => {
    if (savedWishId) return savedWishId;
    const token = localStorage.getItem('mww_token');
    if (!token) {
      alert('Please log in or register to purchase greetings.');
      return null;
    }

    setSavingWish(true);
    setPurchaseError(null);
    try {
      const designsPayload = [
        { designId: 'des_1', dataUrl: stageRef1.current?.toDataURL({ pixelRatio: 2, mimeType: 'image/png' }) },
        { designId: 'des_2', dataUrl: stageRef2.current?.toDataURL({ pixelRatio: 2, mimeType: 'image/png' }) },
        { designId: 'des_3', dataUrl: stageRef3.current?.toDataURL({ pixelRatio: 2, mimeType: 'image/png' }) },
        { designId: 'des_4', dataUrl: stageRef4.current?.toDataURL({ pixelRatio: 2, mimeType: 'image/png' }) }
      ];

      const res = await fetch('/api/wishes/save-standard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          occasion,
          language,
          recipientName: recipient,
          message: customMessage,
          designs: designsPayload
        })
      });

      const data = await res.json();
      if (data.success && data.wishId) {
        setSavedWishId(data.wishId);
        return data.wishId;
      } else {
        setPurchaseError(data.error || 'Failed to save greeting designs.');
        return null;
      }
    } catch {
      setPurchaseError('Network error saving greeting designs.');
      return null;
    } finally {
      setSavingWish(false);
    }
  };

  const handlePurchaseClick = (designId: string, stageRef: any, designName: string) => {
    const token = localStorage.getItem('mww_token');
    if (!token) {
      alert('Please log in to purchase greetings.');
      return;
    }
    setConfirmingDesign({ id: designId, stageRef, name: designName });
  };

  const executePurchase = async () => {
    if (!confirmingDesign) return;
    const { id: designId, name: designName } = confirmingDesign;
    setConfirmingDesign(null);

    const token = localStorage.getItem('mww_token');
    if (!token) return;

    const wishId = await saveDesignsToCloud();
    if (!wishId) return;

    setPurchaseError(null);
    try {
      const res = await fetch('/api/wishes/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          wishId,
          designId,
          isAdvanced: false
        })
      });

      const data = await res.json();
      if (data.success && data.purchaseId) {
        setPurchasedDesigns(prev => ({ ...prev, [designId]: data.purchaseId }));
        if (onBalanceUpdate && data.newBalance !== undefined) {
          onBalanceUpdate(data.newBalance);
        }
        handleDownload(data.purchaseId, designName);
      } else {
        setPurchaseError(data.error || 'Purchase failed.');
      }
    } catch {
      setPurchaseError('Purchase network error.');
    }
  };

  const handleDownload = async (purchaseId: string, designName: string) => {
    const token = localStorage.getItem('mww_token');
    if (!token) return;

    try {
      const res = await fetch(`/api/wishes/download?purchaseId=${purchaseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Download denied.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MyWarmWishes-Clean-${recipient}-${designName}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Download network error.');
    }
  };

  const getGreetingText = () => {
    if (language === 'Hindi') {
      if (occasion === 'Birthday') return `शुभ जन्मदिन ${recipient}!`;
      if (occasion === 'Anniversary') return `शुभ विवाह वर्षगांठ ${recipient}!`;
      if (occasion === 'Wedding') return `विवाह की हार्दिक शुभकामनाएं ${recipient}!`;
      return `उत्सव की हार्दिक शुभकामनाएं ${recipient}!`;
    }
    if (language === 'Gujarati') {
      if (occasion === 'Birthday') return `શુભ જન્મદિન ${recipient}!`;
      if (occasion === 'Anniversary') return `લગ્નસરાની શુભકામનાઓ ${recipient}!`;
      if (occasion === 'Wedding') return `લગ્ન મંગલસૂત્ર ${recipient}!`;
      return `શુભેચ્છાઓ ${recipient}!`;
    }
    if (occasion === 'Birthday') return `Happy Birthday ${recipient}!`;
    if (occasion === 'Anniversary') return `Happy Anniversary ${recipient}!`;
    if (occasion === 'Wedding') return `Happy Wedding ${recipient}!`;
    return `Happy ${occasion} ${recipient}!`;
  };

  const renderDesignContent = (designId: number) => {
    const isDestinationValid = photoOption === 'destination' && cutoutImg && !processingCutout && !cutoutError;

    return (
      <Layer>
        {designId === 1 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#311026', 1, '#150810']} />
        )}
        {designId === 2 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#fdfbfb', 1, '#ebedee']} />
        )}
        {designId === 3 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#0f172a', 1, '#1e1b4b']} />
        )}
        {designId === 4 && (
          <Rect width={400} height={480} fill="#000000" />
        )}

        {isDestinationValid && destImg && (
          <KonvaImage image={destImg} width={400} height={480} opacity={0.85} />
        )}

        {photoOption === 'destination' ? (
          isDestinationValid && cutoutImg ? (
            <Group>
              <Circle x={200} y={200} radius={105} fill="#d97706" shadowBlur={15} shadowColor="black" />
              <KonvaImage
                image={cutoutImg}
                x={105}
                y={95}
                width={190}
                height={210}
                cornerRadius={95}
              />
            </Group>
          ) : (
            <Group>
              <Rect width={400} height={480} fill="#111827" />
              <Text
                text={processingCutout ? "Processing AI Cutout..." : "Destination mode requires successful transparent person cutout."}
                x={40}
                y={200}
                width={320}
                align="center"
                fontSize={13}
                fill="#f87171"
                fontStyle="bold"
                wrap="word"
              />
            </Group>
          )
        ) : photoOption === 'cutout' ? (
          cutoutImg ? (
            <Group>
              <Rect x={65} y={60} width={270} height={280} cornerRadius={18} fill="#1e293b" shadowBlur={15} shadowColor="black" />
              <KonvaImage
                image={cutoutImg}
                x={75}
                y={70}
                width={250}
                height={260}
              />
            </Group>
          ) : (
            <Group>
              <Rect x={65} y={60} width={270} height={280} cornerRadius={18} fill="#1e293b" />
              <Text text={processingCutout ? "Processing AI Cutout..." : "Cutout failed. Use Option A."} x={75} y={180} width={250} align="center" fontSize={12} fill="#f87171" wrap="word" />
            </Group>
          )
        ) : (
          <Group>
            <Rect x={55} y={50} width={290} height={300} cornerRadius={16} fill="#ffffff" shadowBlur={12} shadowColor="black" />
            {photoImg && (
              <KonvaImage
                image={photoImg}
                x={65}
                y={60}
                width={270}
                height={280}
              />
            )}
          </Group>
        )}

        {designId === 1 && presentationStyle === 'card' && (
          <Group>
            <Rect x={20} y={20} width={360} height={440} stroke="#f59e0b" strokeWidth={2.5} cornerRadius={12} />
            <Text text={getGreetingText()} x={25} y={380} width={350} align="center" fontSize={22} fill="#fef08a" fontStyle="bold" fontFamily="serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={30} y={420} width={340} align="center" fontSize={11} fill="#fde047" fontStyle="italic" wrap="word" />
          </Group>
        )}

        {designId === 2 && presentationStyle === 'card' && (
          <Group>
            <Rect x={25} y={25} width={350} height={430} stroke="#db2777" strokeWidth={2} cornerRadius={16} />
            <Text text={getGreetingText()} x={30} y={375} width={340} align="center" fontSize={21} fill="#be185d" fontStyle="bold" fontFamily="sans-serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={35} y={415} width={330} align="center" fontSize={11} fill="#831843" wrap="word" />
          </Group>
        )}

        {designId === 3 && presentationStyle === 'card' && (
          <Group>
            <Line points={[30, 30, 370, 30]} stroke="#38bdf8" strokeWidth={3} dash={[8, 8]} />
            <Text text={getGreetingText()} x={30} y={375} width={340} align="center" fontSize={22} fill="#38bdf8" fontStyle="bold" wrap="word" />
            <Text text={`"${customMessage}"`} x={35} y={415} width={330} align="center" fontSize={11} fill="#e2e8f0" wrap="word" />
          </Group>
        )}

        {designId === 4 && presentationStyle === 'card' && (
          <Group>
            <Rect x={30} y={30} width={340} height={420} stroke="#10b981" strokeWidth={2} cornerRadius={20} />
            <Text text={getGreetingText()} x={35} y={375} width={330} align="center" fontSize={21} fill="#34d399" fontStyle="bold" wrap="word" />
            <Text text={`"${customMessage}"`} x={40} y={415} width={320} align="center" fontSize={11} fill="#a7f3d0" wrap="word" />
          </Group>
        )}
      </Layer>
    );
  };

  const isDestinationEnabled = Boolean(cutoutImg && !processingCutout && !cutoutError);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-rose-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-rose-600" /> Konva Greeting Designer & Secure Purchase Engine
          </h3>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setPresentationStyle('card')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                presentationStyle === 'card' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Card Style
            </button>
            <button
              onClick={() => setPresentationStyle('photoOnly')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                presentationStyle === 'photoOnly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Photo Only
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 uppercase">Photograph Composition Mode</label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setPhotoOption('full')}
              className={`py-2 px-2 rounded-xl text-xs font-bold border text-center ${
                photoOption === 'full' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              A. Full Photo
            </button>
            <button
              disabled={!cutoutImg || processingCutout || !!cutoutError}
              onClick={() => setPhotoOption('cutout')}
              className={`py-2 px-2 rounded-xl text-xs font-bold border text-center ${
                !cutoutImg || processingCutout || !!cutoutError
                  ? 'opacity-50 cursor-not-allowed bg-slate-200 text-slate-400 border-slate-200'
                  : photoOption === 'cutout'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              B. AI Person Cutout
            </button>
            <button
              disabled={!isDestinationEnabled}
              onClick={() => {
                if (isDestinationEnabled) setPhotoOption('destination');
              }}
              className={`py-2 px-2 rounded-xl text-xs font-bold border text-center ${
                !isDestinationEnabled
                  ? 'opacity-50 cursor-not-allowed bg-slate-200 text-slate-400 border-slate-200'
                  : photoOption === 'destination'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              C. Destination
            </button>
          </div>

          {photoOption === 'destination' && isDestinationEnabled && (
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Select Landmark Destination</label>
              <select
                value={destinationBg}
                onChange={(e: any) => setDestinationBg(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="london">London Bridge / Big Ben</option>
                <option value="niagara">Niagara Falls</option>
                <option value="statue">Statue of Liberty</option>
              </select>
            </div>
          )}

          {processingCutout && (
            <p className="text-xs text-amber-600 font-semibold animate-pulse pt-1">Running browser-side AI background removal...</p>
          )}
          {cutoutError && (
            <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl border border-rose-200 font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{cutoutError}</span>
            </div>
          )}
          {purchaseError && (
            <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl border border-rose-200 font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{purchaseError}</span>
            </div>
          )}
        </div>
      </div>

      {/* 4 Finished Design Previews Grid */}
      <div className="bg-slate-900 p-6 rounded-3xl shadow-xl space-y-6">
        <div className="flex items-center justify-between text-white text-xs font-medium px-2">
          <span className="flex items-center gap-1.5 text-amber-300 font-bold">
            <Sparkles className="w-4 h-4" /> 4 Finished Design Previews (Preview Free • ₹{standardPrice} per Selected Design)
          </span>
          <span className="text-slate-400">Recipient: {recipient} • {language} • {occasion}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { id: 'des_1', name: 'Design 1: Royal Baroque', ref: stageRef1 },
            { id: 'des_2', name: 'Design 2: Minimalist Floral', ref: stageRef2 },
            { id: 'des_3', name: 'Design 3: Festive Garland', ref: stageRef3 },
            { id: 'des_4', name: 'Design 4: Scenic Vignette', ref: stageRef4 }
          ].map(d => {
            const isPurchased = Boolean(purchasedDesigns[d.id]);
            const purchaseId = purchasedDesigns[d.id];

            return (
              <div key={d.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 flex flex-col items-center">
                <div className="flex justify-between items-center w-full text-xs">
                  <span className="font-bold text-amber-400">{d.name}</span>
                  {isPurchased ? (
                    <span className="bg-emerald-500/20 text-emerald-400 font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Purchased
                    </span>
                  ) : (
                    <span className="text-slate-400 font-medium">Preview Free (₹{standardPrice})</span>
                  )}
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-700 scale-[0.85] origin-top">
                  <Stage width={400} height={480} ref={d.ref}>
                    {renderDesignContent(parseInt(d.id.replace('des_', '')))}
                  </Stage>
                </div>

                <div className="w-full pt-1">
                  {isPurchased ? (
                    <div className="flex gap-2 w-full">
                      <button
                        onClick={() => handleDownload(purchaseId, d.name)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Download Again (Free)
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={savingWish}
                      onClick={() => handlePurchaseClick(d.id, d.ref, d.name)}
                      className="w-full bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md hover:opacity-95 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> {savingWish ? 'Saving...' : `Purchase & Download (₹${standardPrice})`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Purchase Confirmation Modal */}
      {confirmingDesign && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-6">
            <button onClick={() => setConfirmingDesign(null)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Confirm Greeting Purchase</h3>
              <p className="text-xs text-slate-500">Review purchase details before confirming wallet charge.</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Selected Design:</span>
                <span className="font-bold text-slate-900">{confirmingDesign.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Download Price:</span>
                <span className="font-bold text-rose-600">₹{standardPrice}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Current Wallet Balance:</span>
                <span className="font-bold text-slate-900">₹{customerBalance !== undefined ? customerBalance.toFixed(2) : '0.00'}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between">
                <span className="text-slate-700 font-bold">Balance Remaining After:</span>
                <span className="font-extrabold text-emerald-600">
                  ₹{customerBalance !== undefined ? (customerBalance - standardPrice).toFixed(2) : '0.00'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              Only the selected design will be charged. Re-downloading this design later is completely free.
            </p>

            <div className="flex gap-3">
              <button
                onClick={executePurchase}
                className="flex-1 bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold py-3 rounded-xl text-xs shadow-md hover:opacity-95 cursor-pointer"
              >
                Confirm Purchase (₹{standardPrice})
              </button>
              <button
                onClick={() => setConfirmingDesign(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-3 px-5 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
