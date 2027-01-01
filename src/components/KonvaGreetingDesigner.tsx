import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Circle, Group, Line } from 'react-konva';
import { Sparkles, Download, AlertTriangle, CreditCard, CheckCircle2, X, User, RefreshCw, Image as ImageIcon, Check } from 'lucide-react';
import { AdvancedAIGreetingCreator } from './AdvancedAIGreetingCreator';

interface KonvaGreetingDesignerProps {
  initialPhotoUrl?: string | null;
  initialRecipient?: string;
  initialOccasion?: string;
  initialLanguage?: string;
  supportedLanguages?: string[];
  initialMessage?: string;
  initialRelationship?: string;
  editingWishId?: string | null;
  customerBalance?: number;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onBalanceUpdate?: (newBalance: number) => void;
  onWishSaved?: () => void;
}

export function KonvaGreetingDesigner({
  initialPhotoUrl,
  initialRecipient = 'Anuja',
  initialOccasion = 'Birthday',
  initialLanguage = 'English',
  supportedLanguages = ['English','Hindi','Gujarati'],
  initialMessage = 'May all your dreams come true, good health, happiness and success always.',
  initialRelationship = 'Friend / Family',
  editingWishId,
  customerBalance,
  isAuthenticated,
  onRequireAuth,
  onBalanceUpdate,
  onWishSaved
}: KonvaGreetingDesignerProps) {
  // Step 1: Occasion & Recipient State
  const [recipient, setRecipient] = useState(initialRecipient);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [relationship, setRelationship] = useState(initialRelationship);
  const [language, setLanguage] = useState(initialLanguage);
  const [customMessage, setCustomMessage] = useState(initialMessage);
  const [aiTone, setAiTone] = useState('Warm & Heartfelt');
  const [aiSuggestions, setAiSuggestions] = useState<Array<{ id: string; styleName: string; tagline?: string; message: string }>>([]);
  const [generatingAiMessage, setGeneratingAiMessage] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedAiId, setSelectedAiId] = useState<string | null>(null);

  useEffect(() => {
    if (supportedLanguages.length && !supportedLanguages.includes(language)) {
      setLanguage(supportedLanguages[0]);
    }
  }, [supportedLanguages, language]);
  const [updatingWish, setUpdatingWish] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  // Step 2: Photograph Upload State
  const [photoSrc, setPhotoSrc] = useState<string | null>(initialPhotoUrl || null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoQualityWarning, setPhotoQualityWarning] = useState(false);

  // Step 3: Photograph Presentation Mode
  const [photoOption, setPhotoOption] = useState<'full' | 'cutout' | 'destination'>('full');
  const [destinationBg, setDestinationBg] = useState<'london' | 'niagara' | 'statue'>('london');
  const [cutoutSrc, setCutoutSrc] = useState<string>('');
  const [processingCutout, setProcessingCutout] = useState(false);
  const [cutoutProgress, setCutoutProgress] = useState<string>('');
  const [cutoutError, setCutoutError] = useState<string | null>(null);

  // Step 4: Greeting Presentation Style
  const [presentationStyle, setPresentationStyle] = useState<'card' | 'photoOnly'>('card');

  // Gate the 4 preview cards until registered and 4 AI options have been generated
  const [hasGeneratedFourOptions, setHasGeneratedFourOptions] = useState(false);
  const isLoggedIn = isAuthenticated ?? Boolean(localStorage.getItem('mww_token') || localStorage.getItem('mww_admin_token'));
  const showFourPreviews = isLoggedIn && hasGeneratedFourOptions;

  // Pricing & Purchases state
  const [standardPrice, setStandardPrice] = useState<number>(5.0);
  const [purchasedDesigns, setPurchasedDesigns] = useState<Record<string, string>>({}); // `${savedWishId}_${designId}` -> purchaseId
  const [savingWish, setSavingWish] = useState(false);
  const [savedWishId, setSavedWishId] = useState<string | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  // Design revision counter to prevent stale save responses and protect pending purchase edits
  const designRevisionRef = useRef(0);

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
  const pendingPhotoOptionRef = useRef<'cutout' | 'destination' | null>(null);

  const destinationUrls = {
    london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1000&auto=format&fit=crop&q=80',
    niagara: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1000&auto=format&fit=crop&q=80',
    statue: 'https://images.unsplash.com/photo-1485738422979-f5c462d49f74?w=1000&auto=format&fit=crop&q=80'
  };

  // Whenever design inputs change, increment revision and invalidate savedWishId
  useEffect(() => {
    designRevisionRef.current += 1;
    setSavedWishId(null);
  }, [recipient, occasion, relationship, language, customMessage, photoSrc, photoOption, destinationBg, presentationStyle]);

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
    if (initialRelationship) setRelationship(initialRelationship);
    if (initialOccasion) setOccasion(initialOccasion);
    if (initialLanguage) setLanguage(initialLanguage);
    if (initialMessage) setCustomMessage(initialMessage);
  }, [initialPhotoUrl, initialRecipient, initialRelationship, initialOccasion, initialLanguage, initialMessage]);

  const handleGenerateAiMessage = async () => {
    setGeneratingAiMessage(true);
    setAiError(null);
    setSelectedAiId(null);
    try {
      const res = await fetch('/api/generate-wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          recipientName: recipient.trim() || 'Dear',
          relationship: relationship.trim() || 'Friend / Family',
          language,
          tone: aiTone,
          messageLength: 'Short',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data.options) || data.options.length === 0) {
        setAiError('Our greeting assistant is temporarily busy. Please try again in a little while.');
        return;
      }
      setAiSuggestions(data.options);
      const first = data.options[0];
      if (first?.message) {
        setCustomMessage(first.message);
        setSelectedAiId(String(first.id));
      }
    } catch {
      setAiError('Unable to reach the AI message service right now. Please try again.');
    } finally {
      setGeneratingAiMessage(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setPhotoError('Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('File size exceeds the 10 MB limit. Please choose a smaller photograph.');
      return;
    }
    if (file.size < 15000) {
      setPhotoQualityWarning(true);
    } else {
      setPhotoQualityWarning(false);
    }

    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (cutoutSrc) {
        URL.revokeObjectURL(cutoutSrc);
        setCutoutSrc('');
      }
      lastProcessedPhotoRef.current = '';
      pendingPhotoOptionRef.current = null;
      setCutoutError(null);
      setCutoutProgress('');
      setPhotoOption('full');
      setPhotoSrc(result);
    };
    reader.onerror = () => {
      setPhotoError('Failed to read image file. The file may be malformed or corrupted.');
    };
    reader.readAsDataURL(file);
  };

  // Downscale a copy of the uploaded photo strictly for faster in-browser cutout inference
  const downscaleForCutout = async (imgSrc: string, maxDim = 768): Promise<Blob | string> => {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image could not be read for cutout.'));
        el.src = imgSrc;
      });
      const longest = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
      if (!longest || longest <= maxDim) return imgSrc;
      const scale = maxDim / longest;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return imgSrc;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      return blob || imgSrc;
    } catch {
      return imgSrc;
    }
  };

  const runAIBgRemoval = async (imgSrc: string, targetMode?: 'cutout' | 'destination') => {
    if (processingCutout) return;
    if (targetMode) {
      pendingPhotoOptionRef.current = targetMode;
    }
    if (lastProcessedPhotoRef.current === imgSrc && cutoutSrc && !cutoutError) {
      if (targetMode) setPhotoOption(targetMode);
      return;
    }
    lastProcessedPhotoRef.current = imgSrc;
    setProcessingCutout(true);
    setCutoutProgress('Preparing cutout engine (this runs only when requested)...');
    setCutoutError(null);
    if (cutoutSrc) {
      URL.revokeObjectURL(cutoutSrc);
    }
    setCutoutSrc('');
    try {
      // Yield to the browser so the loading message paints before loading/running the model
      await new Promise((resolve) => setTimeout(resolve, 60));
      const [{ removeBackground }, resizedInput] = await Promise.all([
        import('@imgly/background-removal'),
        downscaleForCutout(imgSrc, 768),
      ]);
      const blob = await removeBackground(resizedInput, {
        publicPath: 'https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/',
        model: 'isnet_quint8',
        device: 'gpu',
        proxyToWorker: true,
        progress: (key, current, total) => {
          if (total > 0) {
            const pct = Math.min(100, Math.round((current / total) * 100));
            const label = key.startsWith('fetch:')
              ? `Downloading cutout model... ${pct}%`
              : `Removing background... ${pct}%`;
            setCutoutProgress(label);
          }
        },
      });
      const url = URL.createObjectURL(blob);
      setCutoutSrc(url);
      if (pendingPhotoOptionRef.current) {
        setPhotoOption(pendingPhotoOptionRef.current);
        pendingPhotoOptionRef.current = null;
      }
    } catch (err: any) {
      console.warn('Background removal extraction error:', err);
      const detail = err?.message ? ` (${String(err.message).slice(0, 120)})` : '';
      setCutoutError(`Background removal extraction failed. You can retry or use Full Photo mode.${detail}`);
      setCutoutSrc('');
      pendingPhotoOptionRef.current = null;
      if (photoOption === 'destination' || photoOption === 'cutout') {
        setPhotoOption('full');
      }
    } finally {
      setProcessingCutout(false);
      setCutoutProgress('');
    }
  };

  const handleRetryCutout = () => {
    if (!photoSrc) return;
    lastProcessedPhotoRef.current = '';
    runAIBgRemoval(photoSrc, pendingPhotoOptionRef.current || 'cutout');
  };

  useEffect(() => {
    if (photoSrc) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = photoSrc;
      img.onload = () => {
        setPhotoImg(img);
        setPhotoError(null);
      };
      img.onerror = () => {
        setPhotoError('Image decoding failed. The file could not be rendered.');
        setPhotoImg(null);
      };
    } else {
      setPhotoImg(null);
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

  useEffect(() => {
    return () => {
      if (cutoutSrc) {
        URL.revokeObjectURL(cutoutSrc);
      }
    };
  }, [cutoutSrc]);

  // Prevent stale save responses with design revision check
  const saveDesignsToCloud = async (): Promise<string | null> => {
    const requestRevision = designRevisionRef.current;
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
          relationship,
          designs: designsPayload
        })
      });

      if (designRevisionRef.current !== requestRevision) {
        return null;
      }

      const data = await res.json();
      if (designRevisionRef.current !== requestRevision) {
        return null;
      }

      if (data.success && data.wishId) {
        setSavedWishId(data.wishId);
        return data.wishId;
      } else {
        setPurchaseError(data.error || 'Failed to save greeting designs.');
        return null;
      }
    } catch {
      if (designRevisionRef.current !== requestRevision) {
        return null;
      }
      setPurchaseError('Network error saving greeting designs.');
      return null;
    } finally {
      if (designRevisionRef.current === requestRevision) {
        setSavingWish(false);
      }
    }
  };

  const handlePurchaseClick = (designId: string, stageRef: any, designName: string) => {
    if (!photoSrc || !photoImg) {
      alert('A valid photograph is required to purchase a Standard Greeting.');
      setPurchaseError('Valid photograph required before purchase.');
      return;
    }
    const token = localStorage.getItem('mww_token');
    if (!token) {
      alert('Please log in to purchase greetings.');
      return;
    }
    setConfirmingDesign({ id: designId, stageRef, name: designName });
  };

  // Requirement 2: Protect purchase flow against design edits while purchase request is pending
  const executePurchase = async () => {
    if (!confirmingDesign) return;
    const { id: designId, name: designName } = confirmingDesign;
    setConfirmingDesign(null);

    const token = localStorage.getItem('mww_token');
    if (!token) return;

    const purchaseRevision = designRevisionRef.current;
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
        const purchaseKey = `${wishId}_${designId}`;
        setPurchasedDesigns(prev => ({ ...prev, [purchaseKey]: data.purchaseId }));
        if (onBalanceUpdate && data.newBalance !== undefined) {
          onBalanceUpdate(data.newBalance);
        }

        if (designRevisionRef.current !== purchaseRevision) {
          alert('Notice: You edited your design inputs while your purchase was processing. Your payment was successfully completed for your previous design version (Wish ID: ' + wishId + '). You can re-download your purchased design anytime from your Wallet & Account history.');
        } else {
          handleDownload(data.purchaseId, designName);
        }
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
      a.download = `MyWarmWishes-Clean-${recipient || 'Greeting'}-${designName}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Download network error.');
    }
  };

  // Requirement 3: Improved Hindi and Gujarati relationship translation mapping (avoiding raw English insertion)
  const getHindiRelationship = (r: string) => {
    const lower = r.toLowerCase();
    if (lower.includes('friend') || lower.includes('family') || lower.includes('मित्र')) return 'मित्र';
    if (lower.includes('spouse') || lower.includes('partner') || lower.includes('husband') || lower.includes('wife')) return 'जीवनसाथी';
    if (lower.includes('colleague') || lower.includes('professional')) return 'सहकर्मी';
    if (lower.includes('mother') || lower.includes('father') || lower.includes('parent')) return 'आदरणीय';
    if (lower.includes('brother') || lower.includes('sister') || lower.includes('sibling')) return 'प्रिय';
    return '';
  };

  const getGujaratiRelationship = (r: string) => {
    const lower = r.toLowerCase();
    if (lower.includes('friend') || lower.includes('family') || lower.includes('મિત્ર')) return 'મિત્ર';
    if (lower.includes('spouse') || lower.includes('partner') || lower.includes('husband') || lower.includes('wife') || lower.includes('જીવનસાથી')) return 'જીવનસાથી';
    if (lower.includes('colleague') || lower.includes('professional') || lower.includes('सहकर्मी') || lower.includes('સહકર્મી')) return 'સહકર્મી';
    if (lower.includes('mother') || lower.includes('father') || lower.includes('parent') || lower.includes('elder') || lower.includes('આદરણીય')) return 'આદરણીય';
    if (lower.includes('brother') || lower.includes('sister') || lower.includes('sibling') || lower.includes('dear') || lower.includes('પ્રિય')) return 'પ્રિય';
    return '';
  };

  const getGreetingText = () => {
    const rel = relationship ? relationship.trim() : '';
    if (language === 'Hindi') {
      const hindiRel = getHindiRelationship(rel);
      if (occasion === 'Birthday') return hindiRel ? `मेरे प्रिय ${hindiRel} ${recipient || 'प्रिय'} को जन्मदिन की शुभकामनाएँ!` : `शुभ जन्मदिन ${recipient || 'प्रिय'}!`;
      if (occasion === 'Anniversary') return hindiRel ? `मेरे ${hindiRel} ${recipient || 'प्रिय'} को विवाह वर्षगांठ की बधाई!` : `शुभ विवाह वर्षगांठ ${recipient || 'प्रिय'}!`;
      if (occasion === 'Wedding') return hindiRel ? `मेरे ${hindiRel} ${recipient || 'प्रिय'} को विवाह की हार्दिक शुभकामनाएँ!` : `विवाह की हार्दिक शुभकामनाएं ${recipient || 'प्रिय'}!`;
      return hindiRel ? `मेरे ${hindiRel} ${recipient || 'प्रिय'} को हार्दिक शुभकामनाएँ!` : `उत्सव की हार्दिक शुभकामनाएं ${recipient || 'प्रिय'}!`;
    }
    if (language === 'Gujarati') {
      const gujRel = getGujaratiRelationship(rel);
      if (occasion === 'Birthday') return gujRel ? `મારા વ્હાલા ${gujRel} ${recipient || 'પ્રિય'} ને જન્મદિનની હાર્દિક શુભેચ્છાઓ!` : `જન્મદિવસની હાર્દિક શુભેચ્છાઓ, ${recipient || 'પ્રિય'}!`;
      if (occasion === 'Anniversary') return gujRel ? `મારા ${gujRel} ${recipient || 'પ્રિય'} ને લગ્નસરાની હાર્દિક શુભકામનાઓ!` : `લગ્નસરાની હાર્દિક શુભકામનાઓ, ${recipient || 'પ્રિય'}!`;
      if (occasion === 'Wedding') return gujRel ? `મારા ${gujRel} ${recipient || 'પ્રિય'} ને લગ્નજીવનની હાર્દિક શુભકામનાઓ!` : `લગ્નજીવનની હાર્દિક શુભકામનાઓ, ${recipient || 'પ્રિય'}!`;
      return gujRel ? `મારા ${gujRel} ${recipient || 'પ્રિય'} ને ${occasion} ની હાર્દિક શુભેચ્છાઓ!` : `${occasion} ની હાર્દિક શુભેચ્છાઓ, ${recipient || 'પ્રિય'}!`;
    }
    // English — keep recipient name before relationship so cards match the input order clearly
    if (occasion === 'Birthday') return rel ? `Happy Birthday to ${recipient || 'Dear'}, my dearest ${rel}!` : `Happy Birthday ${recipient || 'Dear'}!`;
    if (occasion === 'Anniversary') return rel ? `Happy Anniversary to ${recipient || 'Dear'}, my cherished ${rel}!` : `Happy Anniversary ${recipient || 'Dear'}!`;
    if (occasion === 'Wedding') return rel ? `Heartiest Wedding Blessings to ${recipient || 'Dear'}, my dear ${rel}!` : `Happy Wedding ${recipient || 'Dear'}!`;
    return rel ? `Warmest greetings to ${recipient || 'Dear'}, my ${rel}!` : `Happy ${occasion} ${recipient || 'Dear'}!`;
  };

  const renderDesignContent = (designId: number) => {
    const isDestinationValid = photoOption === 'destination' && cutoutImg && !processingCutout && !cutoutError;

    return (
      <Layer>
        {designId === 1 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#410C25', 1, '#260615']} />
        )}
        {designId === 2 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#FDF9F3', 1, '#F3DDE2']} />
        )}
        {designId === 3 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#2B2A26', 1, '#141310']} />
        )}
        {designId === 4 && (
          <Rect width={400} height={480} fill="#1C1C18" />
        )}

        {isDestinationValid && destImg && (
          <KonvaImage image={destImg} width={400} height={480} opacity={0.85} />
        )}

        {photoOption === 'destination' ? (
          isDestinationValid && cutoutImg ? (
            <Group>
              <Circle x={200} y={200} radius={105} fill="#E2C290" shadowBlur={15} shadowColor="black" />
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
              <Rect width={400} height={480} fill="#260615" />
              <Text
                text={processingCutout ? "Preparing background cutout..." : "Destination mode requires a successful person cutout."}
                x={40}
                y={200}
                width={320}
                align="center"
                fontSize={13}
                fill="#FFD9E4"
                fontStyle="bold"
                wrap="word"
              />
            </Group>
          )
        ) : photoOption === 'cutout' ? (
          cutoutImg ? (
            <Group>
              <Rect x={65} y={60} width={270} height={280} cornerRadius={18} fill="#312028" shadowBlur={15} shadowColor="black" />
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
              <Rect x={65} y={60} width={270} height={280} cornerRadius={18} fill="#312028" />
              <Text text={processingCutout ? "Preparing background cutout..." : "Cutout unavailable. Use Full Photo mode."} x={75} y={180} width={250} align="center" fontSize={12} fill="#FFD9E4" wrap="word" />
            </Group>
          )
        ) : (
          <Group>
            <Rect x={55} y={50} width={290} height={300} cornerRadius={16} fill="#ffffff" shadowBlur={12} shadowColor="black" shadowOpacity={0.18} />
            {photoImg ? (
              <KonvaImage
                image={photoImg}
                x={65}
                y={60}
                width={270}
                height={280}
              />
            ) : (
              <Group>
                <Rect x={65} y={60} width={270} height={280} fill="#F7F3ED" cornerRadius={12} />
                <Text text="Upload a photograph in Step 2" x={75} y={180} width={250} align="center" fontSize={13} fill="#8A4C59" fontStyle="bold" wrap="word" />
              </Group>
            )}
          </Group>
        )}

        {designId === 1 && presentationStyle === 'card' && (
          <Group>
            <Rect x={20} y={20} width={360} height={440} stroke="#E2C290" strokeWidth={2} cornerRadius={12} />
            <Text text={getGreetingText()} x={25} y={376} width={350} align="center" fontSize={21} fill="#FDF9F3" fontStyle="bold" fontFamily="Georgia, serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={32} y={418} width={336} align="center" fontSize={11} fill="#F3DDE2" fontStyle="italic" wrap="word" />
          </Group>
        )}

        {designId === 2 && presentationStyle === 'card' && (
          <Group>
            <Rect x={24} y={24} width={352} height={432} stroke="#8A4C59" strokeWidth={1.5} cornerRadius={14} />
            <Text text={getGreetingText()} x={30} y={374} width={340} align="center" fontSize={21} fill="#410C25" fontStyle="bold" fontFamily="Georgia, serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={36} y={416} width={328} align="center" fontSize={11} fill="#514347" fontStyle="italic" wrap="word" />
          </Group>
        )}

        {designId === 3 && presentationStyle === 'card' && (
          <Group>
            <Line points={[32, 32, 368, 32]} stroke="#E2C290" strokeWidth={2.5} dash={[8, 6]} />
            <Text text={getGreetingText()} x={30} y={374} width={340} align="center" fontSize={21} fill="#E2C290" fontStyle="bold" fontFamily="Georgia, serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={36} y={416} width={328} align="center" fontSize={11} fill="#FDF9F3" fontStyle="italic" wrap="word" />
          </Group>
        )}

        {designId === 4 && presentationStyle === 'card' && (
          <Group>
            <Rect x={28} y={28} width={344} height={424} stroke="#D6C1C6" strokeWidth={1.5} cornerRadius={18} />
            <Text text={getGreetingText()} x={36} y={374} width={328} align="center" fontSize={21} fill="#FDF9F3" fontStyle="bold" fontFamily="Georgia, serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={40} y={416} width={320} align="center" fontSize={11} fill="#F3DDE2" fontStyle="italic" wrap="word" />
          </Group>
        )}
      </Layer>
    );
  };

  const isDestinationEnabled = Boolean(cutoutImg && !processingCutout && !cutoutError);
  const hasValidPhoto = Boolean(photoSrc && photoImg);

  const handleUpdateWish = async () => {
    if (!editingWishId) return;
    const token = localStorage.getItem('mww_token');
    if (!token) {
      alert('Please log in.');
      return;
    }
    setUpdatingWish(true);
    setUpdateSuccess(false);
    try {
      const res = await fetch('/api/wishes/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          wishId: editingWishId,
          occasion,
          language,
          recipientName: recipient,
          relationship,
          advancedPrompt: customMessage
        })
      });
      const data = await res.json();
      if (data.success) {
        setUpdateSuccess(true);
        setTimeout(() => {
          if (onWishSaved) onWishSaved();
        }, 1200);
      } else {
        alert(data.error || 'Failed to update saved design.');
      }
    } catch {
      alert('Network error updating design.');
    } finally {
      setUpdatingWish(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 bg-[#FDF9F3] px-4 py-8 font-body text-[#1C1C18] sm:px-6 lg:px-8 lg:py-12">
      {editingWishId && (
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#410C25] p-5 text-white shadow-stationery sm:flex-row">
          <div className="flex items-center gap-3 text-sm">
            <Sparkles className="h-4 w-4 text-[#FFD9E4]" />
            <span>Editing saved creation</span>
            <span className="font-mono-code text-xs text-[#FFD9E4]/85">{editingWishId}</span>
          </div>
          <div className="flex items-center gap-3">
            {updateSuccess && <span className="text-xs font-medium text-[#E2F4E7]">Saved</span>}
            <button
              disabled={updatingWish}
              onClick={handleUpdateWish}
              className="cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]"
            >
              {updatingWish ? 'Saving changes...' : 'Save changes'}
            </button>
          </div>
        </div>
      )}

      {/* Editorial Studio Header */}
      <header className="rounded-3xl border border-[#D6C1C6]/50 bg-white px-6 py-10 text-center shadow-stationery sm:px-10 sm:py-12">
        <p className="text-xs font-medium uppercase tracking-widest text-[#8A4C59]">Greeting Studio</p>
        <h1 className="mt-2 font-headline text-4xl font-semibold tracking-tight text-[#410C25] sm:text-5xl">
          Create a greeting worth keeping.
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-[#514347]">
          Pair a favourite photograph with a few warm words and preview four curated stationery editions free before you download.
        </p>
      </header>

      {/* Single Consolidated Step Indicator */}
      <nav aria-label="Greeting creation steps" className="rounded-2xl border border-[#D6C1C6]/50 bg-[#F7F3ED] px-4 py-4 sm:px-6">
        <ol className="grid grid-cols-5 gap-2 sm:gap-4">
          {[
            { num: '1', label: 'Details', done: Boolean(recipient.trim() && customMessage.trim()) },
            { num: '2', label: 'Photograph', done: hasValidPhoto },
            { num: '3', label: 'Photo style', done: Boolean(photoOption) },
            { num: '4', label: 'Card style', done: Boolean(presentationStyle) },
            { num: '5', label: 'Preview & pay', done: Object.keys(purchasedDesigns).length > 0 }
          ].map((step) => (
            <li key={step.num} className="flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:justify-center sm:gap-2.5">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors ${
                  step.done
                    ? 'bg-[#410C25] text-white'
                    : 'border border-[#D6C1C6] bg-white text-[#514347]'
                }`}
              >
                {step.done ? <Check className="h-3.5 w-3.5" /> : step.num}
              </span>
              <span className={`text-[11px] font-medium leading-tight sm:text-xs ${step.done ? 'text-[#410C25]' : 'text-[#514347]'}`}>
                {step.label}
              </span>
            </li>
          ))}
        </ol>
      </nav>

      {/* Asymmetric Controls Layout (Steps 1-4) */}
      <div className="space-y-6">
        {/* Step 1: Occasion and Recipient */}
        <section className="space-y-6 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#D6C1C6]/35 pb-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F3DDE2] font-headline text-sm font-semibold text-[#410C25]">1</span>
            <div>
              <h2 className="font-headline text-2xl font-semibold text-[#410C25]">Occasion and recipient</h2>
              <p className="text-xs text-[#514347]">Choose the celebration, language, and personal message for your card.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#514347]">Occasion</label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15"
              >
                <option value="Birthday">Birthday</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Wedding">Wedding</option>
                <option value="Diwali / Festivals">Diwali / Festivals</option>
                <option value="Christmas & New Year">Christmas & New Year</option>
                <option value="Congratulations">Congratulations</option>
                <option value="Get Well Soon">Get Well Soon</option>
                <option value="Business Greeting">Business Greeting</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#514347]">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15"
              >
                {(supportedLanguages.length ? supportedLanguages : ['English', 'Hindi', 'Gujarati']).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#514347]">Recipient name</label>
              <input
                type="text"
                required
                placeholder="e.g. Anuja"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#514347]">Relationship (recipient is your…)</label>
              <input
                type="text"
                placeholder="e.g. Wife, Husband, Sister, Friend"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#514347]">Personal greeting message</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Write a warm note to appear across all four greeting designs"
                  value={customMessage}
                  onChange={(e) => {
                    setCustomMessage(e.target.value);
                    setSelectedAiId(null);
                  }}
                  className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25] focus:ring-2 focus:ring-[#410C25]/15"
                />
              </div>

              <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-[#D6C1C6]/55" />
                <span className="text-[11px] font-semibold tracking-widest text-[#8A4C59]">OR</span>
                <span className="h-px flex-1 bg-[#D6C1C6]/55" />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={generatingAiMessage}
                  onClick={handleGenerateAiMessage}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#8A4C59]/40 bg-[#F3DDE2] px-4 py-2 text-xs font-semibold text-[#410C25] transition hover:bg-[#EBD0D6] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Sparkles className={`h-3.5 w-3.5 ${generatingAiMessage ? 'animate-pulse' : ''}`} aria-hidden="true" />
                  <span>{generatingAiMessage ? 'Writing AI message...' : 'AI message'}</span>
                </button>

                <select
                  aria-label="Tone for AI message"
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value)}
                  className="rounded-full border border-[#D6C1C6] bg-[#FDF9F3] px-3.5 py-1.5 text-xs font-medium text-[#514347] outline-none transition focus:border-[#410C25]"
                >
                  <option value="Warm & Heartfelt">Warm &amp; Heartfelt</option>
                  <option value="Joyful & Festive">Joyful &amp; Festive</option>
                  <option value="Short & Sweet">Short &amp; Sweet</option>
                  <option value="Poetic & Elegant">Poetic &amp; Elegant</option>
                  <option value="Professional & Polite">Professional &amp; Polite</option>
                </select>
              </div>

              {aiError && (
                <div className="flex items-center gap-2 rounded-xl bg-[#FFDAD6] px-3.5 py-2.5 text-xs font-medium text-[#93000A]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiSuggestions.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                  {aiSuggestions.map((opt) => {
                    const isSelected = selectedAiId === String(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setCustomMessage(opt.message);
                          setSelectedAiId(String(opt.id));
                        }}
                        className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                          isSelected
                            ? 'border-[#410C25] bg-[#F9ECEF] shadow-xs'
                            : 'border-[#D6C1C6]/70 bg-[#FDF9F3] hover:border-[#8A4C59]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#410C25]">{opt.styleName}</span>
                          {isSelected && <span className="text-[11px] font-medium text-[#8A4C59]">Selected</span>}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#514347]">{opt.message}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Step 2: Upload Photograph */}
        <section className="space-y-6 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#D6C1C6]/35 pb-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F3DDE2] font-headline text-sm font-semibold text-[#410C25]">2</span>
            <div>
              <h2 className="font-headline text-2xl font-semibold text-[#410C25]">Upload photograph</h2>
              <p className="text-xs text-[#514347]">JPEG, PNG, or WebP up to 10 MB. Required before purchasing a download.</p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-6 rounded-2xl border border-dashed border-[#D6C1C6] bg-[#FDF9F3] p-5 sm:flex-row">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#D6C1C6]/60 bg-white">
              {photoSrc ? (
                <img src={photoSrc} alt="Customer Upload" className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-[#8A4C59]/70" />
              )}
            </div>

            <div className="w-full flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#410C25] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5C223B]">
                  <ImageIcon className="h-4 w-4" />
                  <span>{photoSrc ? 'Replace photograph' : 'Choose photograph'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {hasValidPhoto ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E6B40]">
                    <CheckCircle2 className="h-4 w-4" /> Photo ready for preview and print
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C3A08]">
                    <AlertTriangle className="h-4 w-4 text-[#8C5A12]" /> Upload a photo to enable checkout
                  </span>
                )}
              </div>

              {photoQualityWarning && (
                <p className="flex items-center gap-1.5 rounded-xl bg-[#FBF0DC] px-3 py-2 text-xs font-medium text-[#5C3A08]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#8C5A12]" /> Uploaded photograph appears low resolution and may look soft when printed.
                </p>
              )}
              {photoError && (
                <div className="flex items-center gap-2 rounded-xl bg-[#FFDAD6] px-3.5 py-2.5 text-xs font-medium text-[#93000A]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{photoError}</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Steps 3 & 4 side by side on desktop */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Step 3: Photo Presentation Mode */}
          <section className="space-y-5 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery sm:p-8 lg:col-span-7">
            <div className="flex items-center gap-3 border-b border-[#D6C1C6]/35 pb-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F3DDE2] font-headline text-sm font-semibold text-[#410C25]">3</span>
              <div>
                <h2 className="font-headline text-2xl font-semibold text-[#410C25]">Photo presentation</h2>
                <p className="text-xs text-[#514347]">Choose the original photograph, a clean cutout, or a scenic destination.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                onClick={() => setPhotoOption('full')}
                className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                  photoOption === 'full'
                    ? 'border-[#410C25] bg-[#410C25] text-white shadow-stationery'
                    : 'border-[#D6C1C6]/70 bg-[#FDF9F3] text-[#1C1C18] hover:border-[#8A4C59]'
                }`}
              >
                <p className="text-sm font-semibold">Full original</p>
                <p className={`mt-1 text-xs ${photoOption === 'full' ? 'text-[#FFD9E4]' : 'text-[#514347]'}`}>
                  Keeps the complete photograph intact.
                </p>
              </button>

              <button
                type="button"
                disabled={!hasValidPhoto || processingCutout}
                onClick={() => {
                  if (!photoSrc) return;
                  if (cutoutImg && !cutoutError) {
                    setPhotoOption('cutout');
                  } else {
                    runAIBgRemoval(photoSrc, 'cutout');
                  }
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  !hasValidPhoto || processingCutout
                    ? 'cursor-not-allowed border-[#D6C1C6]/40 bg-[#F1EDE7] text-[#847377] opacity-70'
                    : photoOption === 'cutout'
                    ? 'cursor-pointer border-[#410C25] bg-[#410C25] text-white shadow-stationery'
                    : 'cursor-pointer border-[#D6C1C6]/70 bg-[#FDF9F3] text-[#1C1C18] hover:border-[#8A4C59]'
                }`}
              >
                <p className="text-sm font-semibold">Person cutout</p>
                <p className={`mt-1 text-xs ${photoOption === 'cutout' ? 'text-[#FFD9E4]' : 'text-[#514347]'}`}>
                  Removes background on demand in browser.
                </p>
              </button>

              <button
                type="button"
                disabled={!hasValidPhoto || processingCutout}
                onClick={() => {
                  if (!photoSrc) return;
                  if (isDestinationEnabled) {
                    setPhotoOption('destination');
                  } else {
                    runAIBgRemoval(photoSrc, 'destination');
                  }
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  !hasValidPhoto || processingCutout
                    ? 'cursor-not-allowed border-[#D6C1C6]/40 bg-[#F1EDE7] text-[#847377] opacity-70'
                    : photoOption === 'destination'
                    ? 'cursor-pointer border-[#410C25] bg-[#410C25] text-white shadow-stationery'
                    : 'cursor-pointer border-[#D6C1C6]/70 bg-[#FDF9F3] text-[#1C1C18] hover:border-[#8A4C59]'
                }`}
              >
                <p className="text-sm font-semibold">Destination scene</p>
                <p className={`mt-1 text-xs ${photoOption === 'destination' ? 'text-[#FFD9E4]' : 'text-[#514347]'}`}>
                  Places cutout over a landmark backdrop.
                </p>
              </button>
            </div>

            {photoOption === 'destination' && isDestinationEnabled && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#514347]">Landmark destination</label>
                <select
                  value={destinationBg}
                  onChange={(e: any) => setDestinationBg(e.target.value)}
                  className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm text-[#1C1C18] outline-none transition focus:border-[#410C25]"
                >
                  <option value="london">London Bridge / Big Ben</option>
                  <option value="niagara">Niagara Falls</option>
                  <option value="statue">Statue of Liberty</option>
                </select>
              </div>
            )}

            {hasValidPhoto && !cutoutImg && !processingCutout && !cutoutError && (
              <p className="text-xs text-[#6B5A5F]">
                Full original keeps the page instant. Click <strong>Person cutout</strong> or <strong>Destination scene</strong> only if you want in-browser background removal.
              </p>
            )}
            {processingCutout && (
              <p className="text-xs font-medium text-[#8A4C59]">
                {cutoutProgress || 'Preparing transparent cutout in your browser...'}
              </p>
            )}
            {cutoutError && (
              <div className="space-y-2.5 rounded-xl bg-[#FFDAD6]/75 p-4 text-xs text-[#93000A]">
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{cutoutError}</span>
                </div>
                <button
                  onClick={handleRetryCutout}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#93000A] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#BA1A1A]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retry cutout
                </button>
              </div>
            )}
          </section>

          {/* Step 4: Card Presentation Style */}
          <section className="space-y-5 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-stationery sm:p-8 lg:col-span-5">
            <div className="flex items-center gap-3 border-b border-[#D6C1C6]/35 pb-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F3DDE2] font-headline text-sm font-semibold text-[#410C25]">4</span>
              <div>
                <h2 className="font-headline text-2xl font-semibold text-[#410C25]">Card style</h2>
                <p className="text-xs text-[#514347]">Add letterpress borders & text, or keep photo-only.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <button
                onClick={() => setPresentationStyle('card')}
                className={`cursor-pointer rounded-xl border px-4 py-3.5 text-left transition-all ${
                  presentationStyle === 'card'
                    ? 'border-[#410C25] bg-[#410C25] text-white shadow-stationery'
                    : 'border-[#D6C1C6]/70 bg-[#FDF9F3] text-[#1C1C18] hover:border-[#8A4C59]'
                }`}
              >
                <p className="text-sm font-semibold">Card style (borders & message)</p>
                <p className={`mt-0.5 text-xs ${presentationStyle === 'card' ? 'text-[#FFD9E4]' : 'text-[#514347]'}`}>
                  Framed greeting with your headline and note.
                </p>
              </button>
              <button
                onClick={() => setPresentationStyle('photoOnly')}
                className={`cursor-pointer rounded-xl border px-4 py-3.5 text-left transition-all ${
                  presentationStyle === 'photoOnly'
                    ? 'border-[#410C25] bg-[#410C25] text-white shadow-stationery'
                    : 'border-[#D6C1C6]/70 bg-[#FDF9F3] text-[#1C1C18] hover:border-[#8A4C59]'
                }`}
              >
                <p className="text-sm font-semibold">Photo-only composition</p>
                <p className={`mt-0.5 text-xs ${presentationStyle === 'photoOnly' ? 'text-[#FFD9E4]' : 'text-[#514347]'}`}>
                  Clean portrait canvas without text overlays.
                </p>
              </button>
            </div>
          </section>
        </div>
      </div>

      <AdvancedAIGreetingCreator
        photoSrc={photoSrc}
        cutoutSrc={cutoutSrc}
        recipient={recipient}
        occasion={occasion}
        language={language}
        relationship={relationship}
        message={customMessage}
        customerBalance={customerBalance}
        isAuthenticated={isLoggedIn}
        onRequireAuth={onRequireAuth}
        onGeneratedOptions={() => setHasGeneratedFourOptions(true)}
        onResetGeneratedOptions={() => setHasGeneratedFourOptions(false)}
        onBalanceUpdate={onBalanceUpdate}
        onWishSaved={onWishSaved}
      />

      {/* Step 5: Preview 4 Distinct Designs & Purchase */}
      <section className="space-y-6 rounded-3xl border border-[#D6C1C6]/60 bg-[#F7F3ED] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-[#D6C1C6]/45 pb-5 sm:flex-row sm:items-end">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#410C25] font-headline text-sm font-semibold text-white">5</span>
            <div>
              <h2 className="font-headline text-2xl font-semibold text-[#410C25] sm:text-3xl">
                Preview your four stationery editions
              </h2>
              <p className="mt-1 text-sm text-[#514347]">
                Preview free · <span className="tabular-nums font-medium text-[#410C25]">₹{standardPrice}</span> per selected high-resolution download
              </p>
            </div>
          </div>
          <p className="text-xs font-medium text-[#514347]">
            For {recipient || 'Dear'} · {language} · {occasion}
          </p>
        </div>

        {!showFourPreviews ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-[#D6C1C6] bg-white px-6 py-12 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-[#F3DDE2] text-[#410C25]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h3 className="font-headline text-xl font-semibold text-[#410C25]">
                {!isLoggedIn
                  ? 'Register to unlock your four previews'
                  : 'Generate four AI options to view previews'}
              </h3>
              <p className="text-sm leading-relaxed text-[#514347]">
                {!isLoggedIn
                  ? 'Please register or sign in to your account, then click Generate four AI options above to unlock your four greeting previews.'
                  : 'Upload your photograph above and click Generate four AI options in the Advanced AI Studio to reveal Image 1 through Image 4.'}
              </p>
            </div>
            {!isLoggedIn && onRequireAuth && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="cursor-pointer rounded-full bg-[#410C25] px-6 py-2.5 text-sm font-semibold text-white shadow-stationery transition-colors hover:bg-[#5C223B]"
              >
                Register / Sign in
              </button>
            )}
          </div>
        ) : (
          <>
            {!hasValidPhoto && (
              <div className="flex items-center gap-2.5 rounded-xl border border-[#8C5A12]/25 bg-[#FBF0DC] px-4 py-3 text-xs font-medium text-[#5C3A08]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#8C5A12]" />
                <span>Upload a valid photograph in Step 2 to unlock downloads and checkout.</span>
              </div>
            )}

            {purchaseError && (
              <div className="flex items-center gap-2.5 rounded-xl bg-[#FFDAD6] px-4 py-3 text-xs font-medium text-[#93000A]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{purchaseError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[
                { id: 'des_1', name: 'Image 1', ref: stageRef1 },
                { id: 'des_2', name: 'Image 2', ref: stageRef2 },
                { id: 'des_3', name: 'Image 3', ref: stageRef3 },
                { id: 'des_4', name: 'Image 4', ref: stageRef4 }
              ].map((d) => {
                const purchaseKey = savedWishId ? `${savedWishId}_${d.id}` : null;
                const isPurchased = purchaseKey ? Boolean(purchasedDesigns[purchaseKey]) : false;
                const purchaseId = purchaseKey ? purchasedDesigns[purchaseKey] : undefined;

                return (
                  <article
                    key={d.id}
                    className="flex flex-col items-center space-y-5 rounded-2xl border border-[#D6C1C6]/55 bg-white p-5 shadow-stationery sm:p-6"
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <h3 className="font-headline text-xl font-semibold text-[#410C25]">{d.name}</h3>
                      {isPurchased ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F4E7] px-3 py-1 text-xs font-medium text-[#184626]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Purchased
                        </span>
                      ) : (
                        <span className="tabular-nums text-xs font-medium text-[#514347]">
                          Preview free · ₹{standardPrice}
                        </span>
                      )}
                    </div>

                    <div className="flex w-full justify-center overflow-hidden rounded-xl border border-[#D6C1C6]/45 bg-[#F1EDE7] p-3">
                      <div className="origin-center scale-[0.82] sm:scale-[0.88] -my-8 sm:-my-5">
                        <Stage width={400} height={480} ref={d.ref}>
                          {renderDesignContent(parseInt(d.id.replace('des_', '')))}
                        </Stage>
                      </div>
                    </div>

                    <div className="w-full">
                      {isPurchased && purchaseId ? (
                        <button
                          onClick={() => handleDownload(purchaseId, d.name)}
                          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2E6B40] px-5 py-3 text-sm font-medium text-white shadow-stationery transition-colors hover:bg-[#184626]"
                        >
                          <Download className="h-4 w-4" /> Download again (free)
                        </button>
                      ) : (
                        <button
                          disabled={savingWish || !hasValidPhoto}
                          onClick={() => handlePurchaseClick(d.id, d.ref, d.name)}
                          className={`flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-colors ${
                            !hasValidPhoto
                              ? 'cursor-not-allowed bg-[#EBE8E2] text-[#847377]'
                              : 'cursor-pointer bg-[#410C25] text-white shadow-stationery hover:bg-[#5C223B]'
                          }`}
                        >
                          <CreditCard className="h-4 w-4" />
                          <span className="tabular-nums">
                            {savingWish ? 'Preparing card...' : !hasValidPhoto ? 'Upload photo to purchase' : `Purchase & download · ₹${standardPrice}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="border-t border-[#D6C1C6]/45 pt-4 text-[12px] leading-relaxed text-[#514347]">
              * Footnote: AI image tools cannot guarantee perfect identity preservation in every output. Hence customers are advised to check the image before downloading.
            </p>
          </>
        )}
      </section>

      {/* Purchase Confirmation Modal */}
      {confirmingDesign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C18]/50 p-4 backdrop-blur-xs">
          <div className="stationery-enter relative w-full max-w-md space-y-6 rounded-3xl border border-[#D6C1C6]/60 bg-white p-7 shadow-stationery sm:p-8">
            <button
              onClick={() => setConfirmingDesign(null)}
              aria-label="Close confirmation"
              className="absolute right-5 top-5 cursor-pointer rounded-full p-1.5 text-[#514347] transition-colors hover:bg-[#F3DDE2] hover:text-[#410C25]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-2 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F3DDE2] text-[#410C25]">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="font-headline text-2xl font-semibold text-[#410C25]">Confirm greeting download</h3>
              <p className="text-sm text-[#514347]">Review your wallet summary before completing this purchase.</p>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#D6C1C6]/50 bg-[#FDF9F3] p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[#514347]">Selected edition</span>
                <span className="font-medium text-[#1C1C18] text-right">{confirmingDesign.name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#514347]">Download price</span>
                <span className="tabular-nums font-semibold text-[#410C25]">₹{standardPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#514347]">Current balance</span>
                <span className="tabular-nums font-medium text-[#1C1C18]">
                  ₹{customerBalance !== undefined ? customerBalance.toFixed(2) : '0.00'}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-t border-[#D6C1C6]/45 pt-3">
                <span className="font-medium text-[#1C1C18]">Balance after download</span>
                <span
                  className={`tabular-nums font-semibold ${
                    (customerBalance ?? 0) - standardPrice < 0 ? 'text-[#93000A]' : 'text-[#2E6B40]'
                  }`}
                >
                  ₹{customerBalance !== undefined ? (customerBalance - standardPrice).toFixed(2) : '0.00'}
                </span>
              </div>
            </div>

            <p className="text-center text-xs leading-relaxed text-[#514347]">
              Only this selected edition is charged. Re-downloading from your account later is free.
            </p>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
              <button
                onClick={() => setConfirmingDesign(null)}
                className="cursor-pointer rounded-full border border-[#D6C1C6] bg-white px-5 py-3 text-sm font-medium text-[#410C25] transition-colors hover:bg-[#F3DDE2]/60"
              >
                Cancel
              </button>
              <button
                onClick={executePurchase}
                className="flex-1 cursor-pointer rounded-full bg-[#410C25] px-5 py-3 text-sm font-medium text-white shadow-stationery transition-colors hover:bg-[#5C223B]"
              >
                <span className="tabular-nums">Confirm & download · ₹{standardPrice}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
