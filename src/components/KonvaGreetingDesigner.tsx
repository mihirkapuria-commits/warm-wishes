import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Circle, Group, Line } from 'react-konva';
import { Sparkles, Download, Camera, RefreshCw, Layers, Check, AlertTriangle } from 'lucide-react';
import { removeBackground } from '@imgly/background-removal';

interface KonvaGreetingDesignerProps {
  initialPhotoUrl?: string | null;
  initialRecipient?: string;
  initialOccasion?: string;
  initialLanguage?: string;
  initialMessage?: string;
}

export function KonvaGreetingDesigner({
  initialPhotoUrl,
  initialRecipient = 'Anuja',
  initialOccasion = 'Birthday',
  initialLanguage = 'English',
  initialMessage = 'May all your dreams come true, good health, happiness and success always.'
}: KonvaGreetingDesignerProps) {
  const [recipient, setRecipient] = useState(initialRecipient);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [language, setLanguage] = useState(initialLanguage);
  const [photoOption, setPhotoOption] = useState<'full' | 'cutout' | 'destination'>('full');
  const [destinationBg, setDestinationBg] = useState<'london' | 'niagara' | 'statue'>('london');
  const [presentationStyle, setPresentationStyle] = useState<'card' | 'photoOnly'>('card');
  const [customMessage, setCustomMessage] = useState(initialMessage);
  
  const [photoSrc, setPhotoSrc] = useState<string>(initialPhotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80');
  const [cutoutSrc, setCutoutSrc] = useState<string>('');
  const [processingCutout, setProcessingCutout] = useState(false);
  const [cutoutError, setCutoutError] = useState<string | null>(null);

  // Loaded images for Konva
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [cutoutImg, setCutoutImg] = useState<HTMLImageElement | null>(null);
  const [destImg, setDestImg] = useState<HTMLImageElement | null>(null);

  const stageRef1 = useRef<any>(null);
  const stageRef2 = useRef<any>(null);
  const stageRef3 = useRef<any>(null);
  const stageRef4 = useRef<any>(null);

  // Destination background images
  const destinationUrls = {
    london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1000&auto=format&fit=crop&q=80',
    niagara: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1000&auto=format&fit=crop&q=80',
    statue: 'https://images.unsplash.com/photo-1485738422979-f5c462d49f74?w=1000&auto=format&fit=crop&q=80'
  };

  // Handle photo upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result as string;
        setPhotoSrc(res);
        runAIBgRemoval(res);
      };
      reader.readAsDataURL(file);
    }
  };

  // Genuine browser-side AI background removal via @imgly/background-removal (WASM / ONNX)
  const runAIBgRemoval = async (imgSrc: string) => {
    setProcessingCutout(true);
    setCutoutError(null);
    try {
      const blob = await removeBackground(imgSrc, {
        publicPath: 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@latest/dist/'
      });
      const url = URL.createObjectURL(blob);
      setCutoutSrc(url);
    } catch (err: any) {
      console.warn('AI background removal fallback to full photo:', err);
      setCutoutError('AI background removal encountered an issue. Falling back to full photograph option.');
      setCutoutSrc(imgSrc);
    } finally {
      setProcessingCutout(false);
    }
  };

  // Run bg removal when photoSrc changes
  useEffect(() => {
    if (photoSrc) {
      runAIBgRemoval(photoSrc);
    }
  }, [photoSrc]);

  // Load image objects with crossOrigin anonymous
  useEffect(() => {
    if (photoSrc) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = photoSrc;
      img.onload = () => setPhotoImg(img);
    }
  }, [photoSrc]);

  useEffect(() => {
    const src = cutoutSrc || photoSrc;
    if (src) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = src;
      img.onload = () => setCutoutImg(img);
    }
  }, [cutoutSrc, photoSrc]);

  useEffect(() => {
    const url = destinationUrls[destinationBg];
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    img.onload = () => setDestImg(img);
  }, [destinationBg]);

  // Handle PNG Export for a specific design stage
  const handleExport = (stageRef: any, designName: string) => {
    if (stageRef.current) {
      const dataURL = stageRef.current.toDataURL({ pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `MyWarmWishes-${recipient}-${occasion}-${designName}.png`;
      link.href = dataURL;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Localized title & wishes (English, Hindi, Gujarati)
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
    // English default
    if (occasion === 'Birthday') return `Happy Birthday ${recipient}!`;
    if (occasion === 'Anniversary') return `Happy Anniversary ${recipient}!`;
    if (occasion === 'Wedding') return `Happy Wedding ${recipient}!`;
    return `Happy ${occasion} ${recipient}!`;
  };

  // Reusable Konva Render Function for any of the 4 Distinct Designs
  const renderDesignContent = (designId: number) => {
    return (
      <Layer>
        {/* Background Gradients */}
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

        {/* Destination Background if Option C selected */}
        {photoOption === 'destination' && destImg && (
          <KonvaImage image={destImg} width={400} height={480} opacity={0.85} />
        )}

        {/* Photograph Composition Layer */}
        {photoOption === 'destination' ? (
          <Group>
            <Circle x={200} y={200} radius={105} fill="#d97706" shadowBlur={15} shadowColor="black" />
            {cutoutImg ? (
              <KonvaImage
                image={cutoutImg}
                x={105}
                y={95}
                width={190}
                height={210}
                cornerRadius={95}
              />
            ) : photoImg ? (
              <KonvaImage
                image={photoImg}
                x={105}
                y={95}
                width={190}
                height={210}
              />
            ) : null}
          </Group>
        ) : photoOption === 'cutout' ? (
          <Group>
            <Rect x={65} y={60} width={270} height={280} cornerRadius={18} fill="#1e293b" shadowBlur={15} shadowColor="black" />
            {cutoutImg ? (
              <KonvaImage
                image={cutoutImg}
                x={75}
                y={70}
                width={250}
                height={260}
              />
            ) : photoImg ? (
              <KonvaImage
                image={photoImg}
                x={75}
                y={70}
                width={250}
                height={260}
              />
            ) : null}
          </Group>
        ) : (
          /* Option A: Full Original Photograph */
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

        {/* Design 1: Royal Baroque Frame & Typography */}
        {designId === 1 && presentationStyle === 'card' && (
          <Group>
            <Rect x={20} y={20} width={360} height={440} stroke="#f59e0b" strokeWidth={2.5} cornerRadius={12} />
            <Text text={getGreetingText()} x={25} y={380} width={350} align="center" fontSize={22} fill="#fef08a" fontStyle="bold" fontFamily="serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={30} y={420} width={340} align="center" fontSize={11} fill="#fde047" fontStyle="italic" wrap="word" />
          </Group>
        )}

        {/* Design 2: Minimalist Floral Frame */}
        {designId === 2 && presentationStyle === 'card' && (
          <Group>
            <Rect x={25} y={25} width={350} height={430} stroke="#db2777" strokeWidth={2} cornerRadius={16} />
            <Text text={getGreetingText()} x={30} y={375} width={340} align="center" fontSize={21} fill="#be185d" fontStyle="bold" fontFamily="sans-serif" wrap="word" />
            <Text text={`"${customMessage}"`} x={35} y={415} width={330} align="center" fontSize={11} fill="#831843" wrap="word" />
          </Group>
        )}

        {/* Design 3: Festive Garland & Confetti */}
        {designId === 3 && presentationStyle === 'card' && (
          <Group>
            <Line points={[30, 30, 370, 30]} stroke="#38bdf8" strokeWidth={3} dash={[8, 8]} />
            <Text text={getGreetingText()} x={30} y={375} width={340} align="center" fontSize={22} fill="#38bdf8" fontStyle="bold" wrap="word" />
            <Text text={`"${customMessage}"`} x={35} y={415} width={330} align="center" fontSize={11} fill="#e2e8f0" wrap="word" />
          </Group>
        )}

        {/* Design 4: Scenic Vignette Header */}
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 bg-slate-50 rounded-3xl border border-rose-100 shadow-xl my-8">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 bg-rose-100 text-rose-700 px-4 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" /> Standard Browser Greeting Engine (Konva & AI Cutout Powered)
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900">4 Distinct Professional Greeting Designs</h2>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto">
          Generated simultaneously from one request with local AI background removal, multilingual text (English, Hindi, Gujarati), and high-res export.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl shadow-md border border-slate-200 space-y-6">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Layers className="w-5 h-5 text-rose-600" /> Greeting Customization
          </h3>

          {/* Occasion & Language */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Occasion</label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold"
              >
                <option value="Birthday">Birthday</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Wedding">Wedding</option>
                <option value="Festival">Festival</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिंदी)</option>
                <option value="Gujarati">Gujarati (ગુજરાતી)</option>
              </select>
            </div>
          </div>

          {/* Recipient Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Recipient Name</label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold"
              placeholder="e.g. Anuja"
            />
          </div>

          {/* Custom Message */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Greeting Message</label>
            <textarea
              rows={2}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
            />
          </div>

          {/* Photograph Options */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700 uppercase">Photograph Composition Option</label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => setPhotoOption('full')}
                className={`py-2 px-1 rounded-xl text-[10px] font-bold border text-center ${
                  photoOption === 'full' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                A. Full Photo
              </button>
              <button
                onClick={() => setPhotoOption('cutout')}
                className={`py-2 px-1 rounded-xl text-[10px] font-bold border text-center ${
                  photoOption === 'cutout' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                B. AI Cutout
              </button>
              <button
                onClick={() => setPhotoOption('destination')}
                className={`py-2 px-1 rounded-xl text-[10px] font-bold border text-center ${
                  photoOption === 'destination' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                C. Destination
              </button>
            </div>

            {/* Destination Selector if C selected */}
            {photoOption === 'destination' && (
              <div className="pt-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Select Landmark Destination</label>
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

            {/* Upload New Photo */}
            <div className="pt-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Upload Customer Photograph</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-700"
              />
              {processingCutout && <p className="text-[10px] text-amber-600 mt-1 font-semibold animate-pulse">Running AI browser-side background removal...</p>}
              {cutoutError && (
                <p className="text-[10px] text-rose-600 mt-1 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {cutoutError}
                </p>
              )}
            </div>
          </div>

          {/* Presentation Style */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase">Presentation Style</span>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setPresentationStyle('card')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  presentationStyle === 'card' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Card Style
              </button>
              <button
                onClick={() => setPresentationStyle('photoOnly')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  presentationStyle === 'photoOnly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Photo Only
              </button>
            </div>
          </div>
        </div>

        {/* 4 Distinct Finished Design Previews Grid */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-slate-900 p-6 rounded-3xl shadow-xl space-y-4">
            <div className="flex items-center justify-between text-white text-xs font-medium px-2">
              <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Sparkles className="w-4 h-4" /> 4 Finished Design Previews (Generated from 1 Request)
              </span>
              <span className="text-slate-400">Multi-language: {language} • {occasion}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Design 1 */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 flex flex-col items-center">
                <div className="flex justify-between items-center w-full">
                  <span className="text-xs font-bold text-amber-400">Design 1: Royal Baroque</span>
                  <button
                    onClick={() => handleExport(stageRef1, 'Design1-RoyalBaroque')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Download PNG
                  </button>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-700 scale-[0.85] origin-top">
                  <Stage width={400} height={480} ref={stageRef1}>
                    {renderDesignContent(1)}
                  </Stage>
                </div>
              </div>

              {/* Design 2 */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 flex flex-col items-center">
                <div className="flex justify-between items-center w-full">
                  <span className="text-xs font-bold text-pink-400">Design 2: Minimalist Floral</span>
                  <button
                    onClick={() => handleExport(stageRef2, 'Design2-MinimalistFloral')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Download PNG
                  </button>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-700 scale-[0.85] origin-top">
                  <Stage width={400} height={480} ref={stageRef2}>
                    {renderDesignContent(2)}
                  </Stage>
                </div>
              </div>

              {/* Design 3 */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 flex flex-col items-center">
                <div className="flex justify-between items-center w-full">
                  <span className="text-xs font-bold text-sky-400">Design 3: Festive Garland</span>
                  <button
                    onClick={() => handleExport(stageRef3, 'Design3-FestiveGarland')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Download PNG
                  </button>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-700 scale-[0.85] origin-top">
                  <Stage width={400} height={480} ref={stageRef3}>
                    {renderDesignContent(3)}
                  </Stage>
                </div>
              </div>

              {/* Design 4 */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 flex flex-col items-center">
                <div className="flex justify-between items-center w-full">
                  <span className="text-xs font-bold text-emerald-400">Design 4: Scenic Vignette</span>
                  <button
                    onClick={() => handleExport(stageRef4, 'Design4-ScenicVignette')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Download PNG
                  </button>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-700 scale-[0.85] origin-top">
                  <Stage width={400} height={480} ref={stageRef4}>
                    {renderDesignContent(4)}
                  </Stage>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
