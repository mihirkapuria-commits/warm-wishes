import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Circle, Group, Line } from 'react-konva';
import { Sparkles, Download, Layers, AlertTriangle, CreditCard, CheckCircle2, X, Camera, User, Check, RefreshCw } from 'lucide-react';
import { removeBackground } from '@imgly/background-removal';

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
  onBalanceUpdate,
  onWishSaved
}: KonvaGreetingDesignerProps) {
  // Step 1: Occasion & Recipient State
  const [recipient, setRecipient] = useState(initialRecipient);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [relationship, setRelationship] = useState(initialRelationship);
  const [language, setLanguage] = useState(initialLanguage);
  const [customMessage, setCustomMessage] = useState(initialMessage);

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
  const [cutoutError, setCutoutError] = useState<string | null>(null);

  // Step 4: Greeting Presentation Style
  const [presentationStyle, setPresentationStyle] = useState<'card' | 'photoOnly'>('card');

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
    if (initialOccasion) setOccasion(initialOccasion);
    if (initialLanguage) setLanguage(initialLanguage);
    if (initialMessage) setCustomMessage(initialMessage);
  }, [initialPhotoUrl, initialRecipient, initialOccasion, initialLanguage, initialMessage]);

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
      setPhotoSrc(result);
    };
    reader.onerror = () => {
      setPhotoError('Failed to read image file. The file may be malformed or corrupted.');
    };
    reader.readAsDataURL(file);
  };

  const runAIBgRemoval = async (imgSrc: string) => {
    if (lastProcessedPhotoRef.current === imgSrc) return;
    lastProcessedPhotoRef.current = imgSrc;
    setProcessingCutout(true);
    setCutoutError(null);
    if (cutoutSrc) {
      URL.revokeObjectURL(cutoutSrc);
    }
    setCutoutSrc('');
    try {
      const blob = await removeBackground(imgSrc, {
        publicPath: 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@latest/dist/'
      });
      const url = URL.createObjectURL(blob);
      setCutoutSrc(url);
    } catch (err: any) {
      console.warn('Background removal extraction error:', err);
      setCutoutError('Background removal extraction failed. You can retry or use Full Photo mode.');
      setCutoutSrc('');
      if (photoOption === 'destination' || photoOption === 'cutout') {
        setPhotoOption('full');
      }
    } finally {
      setProcessingCutout(false);
    }
  };

  const handleRetryCutout = () => {
    if (!photoSrc) return;
    lastProcessedPhotoRef.current = '';
    runAIBgRemoval(photoSrc);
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
    // English
    if (occasion === 'Birthday') return rel ? `Happy Birthday to my dearest ${rel}, ${recipient || 'Dear'}!` : `Happy Birthday ${recipient || 'Dear'}!`;
    if (occasion === 'Anniversary') return rel ? `Happy Anniversary to my cherished ${rel}, ${recipient || 'Dear'}!` : `Happy Anniversary ${recipient || 'Dear'}!`;
    if (occasion === 'Wedding') return rel ? `Heartiest Wedding Blessings to my dear ${rel}, ${recipient || 'Dear'}!` : `Happy Wedding ${recipient || 'Dear'}!`;
    return rel ? `Warmest greetings to my ${rel}, ${recipient || 'Dear'}!` : `Happy ${occasion} ${recipient || 'Dear'}!`;
  };

  const renderDesignContent = (designId: number) => {
    const isDestinationValid = photoOption === 'destination' && cutoutImg && !processingCutout && !cutoutError;

    return (
      <Layer>
        {designId === 1 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#452B3F', 1, '#2D1B29']} />
        )}
        {designId === 2 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#FAF7F2', 1, '#F3E7E5']} />
        )}
        {designId === 3 && (
          <Rect width={400} height={480} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:400, y:480}} fillLinearGradientColorStops={[0, '#333039', 1, '#1A181D']} />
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
              <Circle x={200} y={200} radius={105} fill="#C6A56B" shadowBlur={15} shadowColor="black" />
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
              <Text text={processingCutout ? "Processing AI Cutout..." : "Cutout failed. Use Full Photo mode."} x={75} y={180} width={250} align="center" fontSize={12} fill="#f87171" wrap="word" />
            </Group>
          )
        ) : (
          <Group>
            <Rect x={55} y={50} width={290} height={300} cornerRadius={16} fill="#ffffff" shadowBlur={12} shadowColor="black" />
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
                <Rect x={65} y={60} width={270} height={280} fill="#FAF7F2" cornerRadius={16} />
                <Text text="Please upload a photograph in Step 2" x={75} y={180} width={250} align="center" fontSize={12} fill="#C98791" fontStyle="bold" wrap="word" />
              </Group>
            )}
          </Group>
        )}

        {designId === 1 && presentationStyle === 'card' && (
          <Group>
            <Rect x={20} y={20} width={360} height={440} stroke="#C6A56B" strokeWidth={2.5} cornerRadius={12} />
            <Text text={getGreetingText()} x={25} y={380} width={350} align="center" fontSize={22} fill="#FAF7F2" fontStyle="bold" fontFamily="serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={30} y={420} width={340} align="center" fontSize={11} fill="#C6A56B" fontStyle="italic" wrap="word" />
          </Group>
        )}

        {designId === 2 && presentationStyle === 'card' && (
          <Group>
            <Rect x={25} y={25} width={350} height={430} stroke="#C98791" strokeWidth={2} cornerRadius={16} />
            <Text text={getGreetingText()} x={30} y={375} width={340} align="center" fontSize={21} fill="#452B3F" fontStyle="bold" fontFamily="sans-serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={35} y={415} width={330} align="center" fontSize={11} fill="#333039" wrap="word" />
          </Group>
        )}

        {designId === 3 && presentationStyle === 'card' && (
          <Group>
            <Line points={[30, 30, 370, 30]} stroke="#C6A56B" strokeWidth={3} dash={[8, 8]} />
            <Text text={getGreetingText()} x={30} y={375} width={340} align="center" fontSize={22} fill="#C6A56B" fontStyle="bold" wrap="word" />
            <Text text={`"${customMessage}"`} x={35} y={415} width={330} align="center" fontSize={11} fill="#FAF7F2" wrap="word" />
          </Group>
        )}

        {designId === 4 && presentationStyle === 'card' && (
          <Group>
            <Rect x={30} y={30} width={340} height={420} stroke="#C98791" strokeWidth={2} cornerRadius={20} />
            <Text text={getGreetingText()} x={35} y={375} width={330} align="center" fontSize={21} fill="#FAF7F2" fontStyle="bold" wrap="word" />
            <Text text={`"${customMessage}"`} x={40} y={415} width={320} align="center" fontSize={11} fill="#C6A56B" wrap="word" />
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
    <div className="mx-auto max-w-[1440px] space-y-8 bg-[#FBF8F4] px-4 py-6 font-inter text-[#332431] sm:px-6 lg:px-10 lg:py-10">
      {editingWishId && (
        <div className="bg-[#452B3F] text-white p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md border border-[#C6A56B]/30">
          <div className="flex items-center gap-2.5 text-xs font-medium">
            <Sparkles className="w-5 h-5 text-[#C6A56B]" />
            <span>Editing Saved Design (ID: {editingWishId})</span>
          </div>
          <div className="flex items-center gap-3">
            {updateSuccess && <span className="text-xs text-emerald-300 font-bold">✓ Saved Successfully!</span>}
            <button
              disabled={updatingWish}
              onClick={handleUpdateWish}
              className="bg-[#C6A56B] hover:bg-[#b59359] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              {updatingWish ? 'Saving Changes...' : 'Save Changes to Saved Design'}
            </button>
          </div>
        </div>
      )}

      {/* 5-Step Visual Progress Indicator matching reference mockup */}
      <div className="bg-white p-5 rounded-3xl border border-[#C6A56B]/20 shadow-warm">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div className="flex flex-col items-center space-y-1">
            <div className="w-8 h-8 rounded-full bg-[#452B3F] text-white font-bold flex items-center justify-center text-xs shadow-xs">1</div>
            <span className="text-xs font-bold text-[#452B3F]">Occasion</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <div className="w-8 h-8 rounded-full bg-[#452B3F] text-white font-bold flex items-center justify-center text-xs shadow-xs">2</div>
            <span className="text-xs font-bold text-[#452B3F]">Personalise</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <div className="w-8 h-8 rounded-full bg-[#452B3F] text-white font-bold flex items-center justify-center text-xs shadow-xs">3</div>
            <span className="text-xs font-bold text-[#452B3F]">Design</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <div className="w-8 h-8 rounded-full bg-[#452B3F] text-white font-bold flex items-center justify-center text-xs shadow-xs">4</div>
            <span className="text-xs font-bold text-[#452B3F]">Preview</span>
          </div>
          <div className="flex flex-col items-center space-y-1 sm:col-span-1 col-span-2">
            <div className="w-8 h-8 rounded-full bg-[#C6A56B] text-white font-bold flex items-center justify-center text-xs shadow-xs">5</div>
            <span className="text-xs font-bold text-[#C6A56B]">Checkout</span>
          </div>
        </div>
      </div>

      {/* Studio Header */}
      <div className="relative overflow-hidden rounded-[2rem] border border-[#E9DED5] bg-white px-6 py-10 text-center shadow-[0_18px_55px_rgba(69,43,63,.07)] sm:px-10 sm:py-14"><div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#C98791] via-[#C6A56B] to-[#452B3F]"/>
        <span className="inline-flex items-center gap-1.5 bg-[#F3E7E5] text-[#452B3F] px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-[#C98791]/30">
          <Sparkles className="w-4 h-4 text-[#C6A56B]" /> Standard Greeting Studio
        </span>
        <h1 className="mt-2 font-playfair text-4xl font-medium tracking-tight text-[#452B3F] sm:text-5xl lg:text-6xl">Create a greeting worth keeping.</h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#766A72] sm:text-base">A favourite photograph, a few thoughtful words and a design chosen with care. Create your personal greeting in a few simple steps.</p>
      </div>

      <nav aria-label="Greeting creation steps" className="rounded-2xl border border-[#E9DED5] bg-white px-3 py-4 shadow-sm sm:px-6">
        <ol className="grid grid-cols-5 gap-2">
          {[
            ['1','Personalise'],['2','Photograph'],['3','Photo style'],['4','Card style'],['5','Preview']
          ].map(([number,label]) => (
            <li key={number} className="flex min-w-0 flex-col items-center gap-2 text-center">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-[#DCCBC0] bg-[#FBF8F4] font-semibold text-[#70485F]">{number}</span>
              <span className="text-[10px] font-semibold leading-tight text-[#766A72] sm:text-xs">{label}</span>
            </li>
          ))}
        </ol>
      </nav>

      {/* Step 1: Occasion and Recipient */}
      <div className="space-y-6 rounded-[1.75rem] border border-[#E9DED5] bg-white p-6 shadow-[0_12px_38px_rgba(69,43,63,.055)] sm:p-9">
        <div className="flex items-center gap-3 border-b border-[#F3E7E5] pb-4">
          <div className="w-8 h-8 rounded-xl bg-[#452B3F] text-[#FAF7F2] font-playfair font-bold flex items-center justify-center text-sm shadow-xs">1</div>
          <h3 className="text-lg font-playfair font-bold text-[#452B3F]">Occasion and Recipient Details</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <label className="block text-xs font-bold text-[#452B3F] uppercase mb-1.5">Occasion</label>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#C6A56B]/30 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-[#C98791] focus:outline-hidden"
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
            <label className="block text-xs font-bold text-[#452B3F] uppercase mb-1.5">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#C6A56B]/30 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-[#C98791] focus:outline-hidden"
            >
              {(supportedLanguages.length ? supportedLanguages : ['English','Hindi','Gujarati']).map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#452B3F] uppercase mb-1.5">Recipient Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Amitbhai"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#C6A56B]/30 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-[#C98791] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#452B3F] uppercase mb-1.5">Relationship</label>
            <input
              type="text"
              placeholder="e.g. Friend, Family, Spouse"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#C6A56B]/30 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-[#C98791] focus:outline-hidden"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-bold text-[#452B3F] uppercase mb-1.5">Custom Greeting Message *</label>
            <textarea
              rows={2}
              required
              placeholder="Enter greeting message to display across all 4 design previews"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#C6A56B]/30 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-[#C98791] focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Step 2: Upload Photograph */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#C6A56B]/20 shadow-warm space-y-6">
        <div className="flex items-center gap-3 border-b border-[#F3E7E5] pb-4">
          <div className="w-8 h-8 rounded-xl bg-[#452B3F] text-[#FAF7F2] font-playfair font-bold flex items-center justify-center text-sm shadow-xs">2</div>
          <div>
            <h3 className="text-lg font-playfair font-bold text-[#452B3F]">Upload Photograph</h3>
            <p className="text-xs text-[#333039]/70">Required for Standard Greeting purchase. Supported formats: JPEG, PNG, WebP (Max 10MB).</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-28 h-28 rounded-2xl bg-[#FAF7F2] border border-[#C6A56B]/30 flex items-center justify-center overflow-hidden shadow-inner shrink-0 relative">
            {photoSrc ? (
              <img src={photoSrc} alt="Customer Upload" className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-[#C98791]" />
            )}
          </div>

          <div className="flex-1 space-y-3 w-full">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/jpg"
              onChange={handlePhotoUpload}
              className="text-xs text-[#333039] file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#452B3F] file:text-[#FAF7F2] hover:file:bg-[#333039] cursor-pointer"
            />
            {hasValidPhoto ? (
              <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Valid photograph uploaded and successfully verified.
              </p>
            ) : (
              <p className="text-xs text-amber-700 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> A valid uploaded photograph is required before purchase.
              </p>
            )}
            {photoQualityWarning && (
              <p className="text-xs text-amber-600 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Warning: Uploaded photo resolution is low.
              </p>
            )}
            {photoError && (
              <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl border border-rose-200 font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{photoError}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step 3: Choose Photograph Presentation Mode */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#C6A56B]/20 shadow-warm space-y-6">
        <div className="flex items-center gap-3 border-b border-[#F3E7E5] pb-4">
          <div className="w-8 h-8 rounded-xl bg-[#452B3F] text-[#FAF7F2] font-playfair font-bold flex items-center justify-center text-sm shadow-xs">3</div>
          <div>
            <h3 className="text-lg font-playfair font-bold text-[#452B3F]">Choose Photograph Presentation Mode</h3>
            <p className="text-xs text-[#333039]/70">Select full photo, AI person cutout, or destination background compositing.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => setPhotoOption('full')}
            className={`p-4 rounded-2xl border text-left space-y-1 transition-all cursor-pointer ${
              photoOption === 'full' ? 'bg-[#452B3F] text-[#FAF7F2] border-[#452B3F] shadow-md' : 'bg-[#FAF7F2] text-[#333039] border-[#C6A56B]/30 hover:border-[#C6A56B]'
            }`}
          >
            <p className="font-bold text-sm">A. Full Original Photo</p>
            <p className={`text-xs ${photoOption === 'full' ? 'text-[#FAF7F2]/80' : 'text-[#333039]/70'}`}>Keeps your complete original photograph intact.</p>
          </button>

          <button
            disabled={!cutoutImg || processingCutout || !!cutoutError}
            onClick={() => setPhotoOption('cutout')}
            className={`p-4 rounded-2xl border text-left space-y-1 transition-all ${
              !cutoutImg || processingCutout || !!cutoutError
                ? 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                : photoOption === 'cutout'
                ? 'bg-[#452B3F] text-[#FAF7F2] border-[#452B3F] shadow-md cursor-pointer'
                : 'bg-[#FAF7F2] text-[#333039] border-[#C6A56B]/30 hover:border-[#C6A56B] cursor-pointer'
            }`}
          >
            <p className="font-bold text-sm">B. AI Person Cutout</p>
            <p className="text-xs opacity-80">Removes background cleanly using browser AI.</p>
          </button>

          <button
            disabled={!isDestinationEnabled}
            onClick={() => {
              if (isDestinationEnabled) setPhotoOption('destination');
            }}
            className={`p-4 rounded-2xl border text-left space-y-1 transition-all ${
              !isDestinationEnabled
                ? 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                : photoOption === 'destination'
                ? 'bg-[#452B3F] text-[#FAF7F2] border-[#452B3F] shadow-md cursor-pointer'
                : 'bg-[#FAF7F2] text-[#333039] border-[#C6A56B]/30 hover:border-[#C6A56B] cursor-pointer'
            }`}
          >
            <p className="font-bold text-sm">C. Destination Background</p>
            <p className="text-xs opacity-80">Composites cutout onto landmark scenes.</p>
          </button>
        </div>

        {photoOption === 'destination' && isDestinationEnabled && (
          <div className="pt-2">
            <label className="block text-xs font-bold text-[#452B3F] uppercase mb-1">Select Landmark Destination</label>
            <select
              value={destinationBg}
              onChange={(e: any) => setDestinationBg(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#C6A56B]/30 rounded-xl px-4 py-3 text-xs font-semibold"
            >
              <option value="london">London Bridge / Big Ben</option>
              <option value="niagara">Niagara Falls</option>
              <option value="statue">Statue of Liberty</option>
            </select>
          </div>
        )}

        {processingCutout && (
          <p className="text-xs text-[#C6A56B] font-semibold animate-pulse pt-1">Running browser-side AI background removal...</p>
        )}
        {cutoutError && (
          <div className="bg-rose-50 text-rose-700 text-xs p-4 rounded-2xl border border-rose-200 space-y-2">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{cutoutError}</span>
            </div>
            <button
              onClick={handleRetryCutout}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Background Removal
            </button>
          </div>
        )}
      </div>

      {/* Step 4: Choose Greeting Presentation Style */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#C6A56B]/20 shadow-warm space-y-6">
        <div className="flex items-center gap-3 border-b border-[#F3E7E5] pb-4">
          <div className="w-8 h-8 rounded-xl bg-[#452B3F] text-[#FAF7F2] font-playfair font-bold flex items-center justify-center text-sm shadow-xs">4</div>
          <div>
            <h3 className="text-lg font-playfair font-bold text-[#452B3F]">Choose Greeting Presentation Style</h3>
            <p className="text-xs text-[#333039]/70">Select card style with decorative borders and text or clean photo-only composition.</p>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => setPresentationStyle('card')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              presentationStyle === 'card' ? 'bg-[#452B3F] text-[#FAF7F2] border-[#452B3F] shadow-sm' : 'bg-[#FAF7F2] text-[#333039] border-[#C6A56B]/30'
            }`}
          >
            Card Style (Text & Borders)
          </button>
          <button
            onClick={() => setPresentationStyle('photoOnly')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              presentationStyle === 'photoOnly' ? 'bg-[#452B3F] text-[#FAF7F2] border-[#452B3F] shadow-sm' : 'bg-[#FAF7F2] text-[#333039] border-[#C6A56B]/30'
            }`}
          >
            Photo-Only Composition
          </button>
        </div>
      </div>

      {/* Step 5: Preview 4 Distinct Designs & Purchase */}
      <div className="space-y-8 rounded-[2rem] border border-[#E9DED5] bg-[#F2EAE6] p-5 shadow-[0_16px_45px_rgba(69,43,63,.07)] sm:p-9">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E5D8D0] px-1 pb-5 text-xs font-medium text-[#5F4D59] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#C6A56B] text-white font-bold flex items-center justify-center text-xs">5</div>
            <span className="text-amber-300 font-bold text-sm">Preview 4 Distinct Design Options (Preview Free • ₹{standardPrice} per Selected Design)</span>
          </div>
          <span className="text-slate-300 font-medium">Recipient: {recipient || 'Dear'} • {language} • {occasion}</span>
        </div>

        {!hasValidPhoto && (
          <div className="bg-amber-500/20 text-amber-200 text-xs p-4 rounded-2xl border border-amber-500/30 font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Please upload a valid photograph in Step 2 to enable purchasing Standard Greetings.</span>
          </div>
        )}

        {purchaseError && (
          <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl border border-rose-200 font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{purchaseError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[
            { id: 'des_1', name: 'Design 1: Royal Baroque', ref: stageRef1 },
            { id: 'des_2', name: 'Design 2: Minimalist Floral', ref: stageRef2 },
            { id: 'des_3', name: 'Design 3: Festive Garland', ref: stageRef3 },
            { id: 'des_4', name: 'Design 4: Scenic Vignette', ref: stageRef4 }
          ].map(d => {
            const purchaseKey = savedWishId ? `${savedWishId}_${d.id}` : null;
            const isPurchased = purchaseKey ? Boolean(purchasedDesigns[purchaseKey]) : false;
            const purchaseId = purchaseKey ? purchasedDesigns[purchaseKey] : undefined;

            return (
              <div key={d.id} className="flex flex-col items-center space-y-4 rounded-[1.5rem] border border-[#E7DCD4] bg-white p-4 shadow-[0_10px_30px_rgba(69,43,63,.07)] sm:p-6">
                <div className="flex justify-between items-center w-full text-xs">
                  <span className="font-bold text-amber-300 text-sm font-playfair">{d.name}</span>
                  {isPurchased ? (
                    <span className="bg-emerald-500/20 text-emerald-400 font-bold px-3 py-1 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Purchased
                    </span>
                  ) : (
                    <span className="text-slate-300 font-medium bg-white/5 px-3 py-1 rounded-full">Preview Free (₹{standardPrice})</span>
                  )}
                </div>

                <div className="max-w-full scale-[0.88] origin-top overflow-hidden rounded-2xl border border-[#E9DED5] bg-[#F7F1ED] shadow-inner">
                  <Stage width={400} height={480} ref={d.ref}>
                    {renderDesignContent(parseInt(d.id.replace('des_', '')))}
                  </Stage>
                </div>

                <div className="w-full pt-1">
                  {isPurchased && purchaseId ? (
                    <button
                      onClick={() => handleDownload(purchaseId, d.name)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
                    >
                      <Download className="w-4 h-4" /> Download Again (Free)
                    </button>
                  ) : (
                    <button
                      disabled={savingWish || !hasValidPhoto}
                      onClick={() => handlePurchaseClick(d.id, d.ref, d.name)}
                      className={`w-full font-bold py-3.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition-all ${
                        !hasValidPhoto
                          ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60'
                          : 'bg-gradient-to-r from-[#C98791] to-[#C6A56B] text-[#FAF7F2] hover:opacity-95 cursor-pointer'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" /> {savingWish ? 'Saving...' : !hasValidPhoto ? 'Upload Photo to Purchase' : `Purchase & Download (₹${standardPrice})`}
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
