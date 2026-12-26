import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Circle, Group, Line } from 'react-konva';
import { Sparkles, Download, Camera, RefreshCw, Layers, Image as ImageIcon, Check, Globe } from 'lucide-react';

interface KonvaGreetingDesignerProps {
  initialPhotoUrl?: string | null;
  initialRecipient?: string;
  initialOccasion?: string;
  initialLanguage?: string;
}

export function KonvaGreetingDesigner({
  initialPhotoUrl,
  initialRecipient = 'Anuja',
  initialOccasion = 'Birthday',
  initialLanguage = 'English'
}: KonvaGreetingDesignerProps) {
  const [recipient, setRecipient] = useState(initialRecipient);
  const [occasion, setOccasion] = useState(initialOccasion);
  const [language, setLanguage] = useState(initialLanguage);
  const [selectedDesignId, setSelectedDesignId] = useState<number>(1);
  const [photoOption, setPhotoOption] = useState<'full' | 'cutout' | 'destination'>('full');
  const [destinationBg, setDestinationBg] = useState<'london' | 'niagara' | 'statue'>('london');
  const [presentationStyle, setPresentationStyle] = useState<'card' | 'photoOnly'>('card');
  const [customMessage, setCustomMessage] = useState('May all your dreams come true, good health, happiness and success always.');
  
  const [photoSrc, setPhotoSrc] = useState<string>(initialPhotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80');
  const [cutoutSrc, setCutoutSrc] = useState<string>('');
  const [processingCutout, setProcessingCutout] = useState(false);

  // Loaded images for Konva
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [cutoutImg, setCutoutImg] = useState<HTMLImageElement | null>(null);
  const [destImg, setDestImg] = useState<HTMLImageElement | null>(null);

  const stageRef = useRef<any>(null);

  // Destination background images
  const destinationUrls = {
    london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1000&auto=format&fit=crop&q=80', // London Bridge / Big Ben
    niagara: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1000&auto=format&fit=crop&q=80', // Niagara Falls
    statue: 'https://images.unsplash.com/photo-1485738422979-f5c462d49f74?w=1000&auto=format&fit=crop&q=80'  // Statue of Liberty
  };

  // Handle photo upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result as string;
        setPhotoSrc(res);
        generateBrowserCutout(res);
      };
      reader.readAsDataURL(file);
    }
  };

  // Browser-side background removal cutout heuristic (color-key / edge alpha mask)
  const generateBrowserCutout = (imgSrc: string) => {
    setProcessingCutout(true);
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = imgSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setCutoutSrc(imgSrc);
        setProcessingCutout(false);
        return;
      }
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // Sample corner pixels to estimate background color
      const rSum = data[0] + data[4] + data[8];
      const gSum = data[1] + data[5] + data[9];
      const bSum = data[2] + data[6] + data[10];
      const avgR = rSum / 3;
      const avgG = gSum / 3;
      const avgB = bSum / 3;

      // Simple threshold chroma key / luminance mask for local browser cutout
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const diff = Math.abs(r - avgR) + Math.abs(g - avgG) + Math.abs(b - avgB);
        const x = (i / 4) % canvas.width;
        const y = Math.floor((i / 4) / canvas.width);
        const isEdge = x < 20 || x > canvas.width - 20 || y < 20 || y > canvas.height - 20;
        
        if (isEdge && diff < 45) {
          data[i + 3] = 0; // Alpha 0
        }
      }

      ctx.putImageData(imgData, 0, 0);
      setCutoutSrc(canvas.toDataURL());
      setProcessingCutout(false);
    };
  };

  // Initial cutout generation on mount
  useEffect(() => {
    if (photoSrc) {
      generateBrowserCutout(photoSrc);
    }
  }, [photoSrc]);

  // Load image objects for Konva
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

  // Handle PNG Export
  const handleExport = () => {
    if (stageRef.current) {
      const dataURL = stageRef.current.toDataURL({ pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `MyWarmWishes-${recipient}-${occasion}-Design${selectedDesignId}.png`;
      link.href = dataURL;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Localized title & wishes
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

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 bg-slate-50 rounded-3xl border border-rose-100 shadow-xl my-8">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 bg-rose-100 text-rose-700 px-4 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" /> Standard Browser Greeting Engine (Konva Powered)
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900">Professional Client Greeting Designer Studio</h2>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto">
          Client-side browser rendering with 4 distinct professional designs, 3 photo options (full, cutout, destination composition), and high-res PNG export.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl shadow-md border border-slate-200 space-y-6">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Layers className="w-5 h-5 text-rose-600" /> Customization Controls
          </h3>

          {/* Occasion & Language */}
          <div className="grid grid-cols-2 gap-4">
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

          {/* 4 Distinct Designs Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Choose Design Layout (4 Distinct Styles)</label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 1, name: 'Royal Baroque' },
                { id: 2, name: 'Minimalist Floral' },
                { id: 3, name: 'Festive Garland' },
                { id: 4, name: 'Scenic Vignette' }
              ].map(d => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDesignId(d.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-between ${
                    selectedDesignId === d.id
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{d.name}</span>
                  {selectedDesignId === d.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Photograph Options */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700 uppercase">Photograph Composition Option</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setPhotoOption('full')}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold border text-center ${
                  photoOption === 'full' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                A. Full Photo
              </button>
              <button
                onClick={() => setPhotoOption('cutout')}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold border text-center ${
                  photoOption === 'cutout' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                B. Person Cutout
              </button>
              <button
                onClick={() => setPhotoOption('destination')}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold border text-center ${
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
              {processingCutout && <p className="text-[10px] text-amber-600 mt-1 font-semibold animate-pulse">Processing browser-side background removal...</p>}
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
                Greeting Card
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

          {/* High-Res PNG Export Button */}
          <button
            onClick={handleExport}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Download High-Res PNG
          </button>
        </div>

        {/* Konva Canvas Stage Preview Column */}
        <div className="lg:col-span-7 bg-slate-900 p-6 rounded-3xl shadow-xl flex flex-col items-center justify-center space-y-4">
          <div className="flex items-center justify-between w-full text-white text-xs font-medium px-2">
            <span className="flex items-center gap-1.5 text-amber-300 font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Konva Canvas Engine (Live Render)
            </span>
            <span className="text-slate-400">Design #{selectedDesignId} • {presentationStyle === 'card' ? 'Card Style' : 'Photo Only'}</span>
          </div>

          {/* Stage Container */}
          <div className="rounded-2xl overflow-hidden shadow-2xl border-2 border-slate-700 bg-black">
            <Stage width={500} height={600} ref={stageRef}>
              <Layer>
                {/* Background Rendering depending on Design & Destination */}
                {selectedDesignId === 1 && (
                  <Rect width={500} height={600} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:500, y:600}} fillLinearGradientColorStops={[0, '#311026', 1, '#150810']} />
                )}
                {selectedDesignId === 2 && (
                  <Rect width={500} height={600} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:500, y:600}} fillLinearGradientColorStops={[0, '#fdfbfb', 1, '#ebedee']} />
                )}
                {selectedDesignId === 3 && (
                  <Rect width={500} height={600} fillLinearGradientStartPoint={{x:0, y:0}} fillLinearGradientEndPoint={{x:500, y:600}} fillLinearGradientColorStops={[0, '#0f172a', 1, '#1e1b4b']} />
                )}
                {selectedDesignId === 4 && (
                  <Rect width={500} height={600} fill="#000000" />
                )}

                {/* If Destination composition selected, render background destination image */}
                {photoOption === 'destination' && destImg && (
                  <KonvaImage image={destImg} width={500} height={600} opacity={0.85} />
                )}

                {/* Photograph Layer (Full, Cutout, or Destination placed) */}
                {photoOption === 'destination' ? (
                  <Group>
                    <Circle x={250} y={260} radius={135} fill="#d97706" shadowBlur={25} shadowColor="black" />
                    {cutoutImg && (
                      <KonvaImage
                        image={cutoutImg}
                        x={130}
                        y={120}
                        width={240}
                        height={280}
                        cornerRadius={120}
                      />
                    )}
                  </Group>
                ) : photoOption === 'cutout' ? (
                  <Group>
                    <Rect x={85} y={80} width={330} height={360} cornerRadius={24} fill="#1e293b" shadowBlur={20} shadowColor="black" />
                    {cutoutImg && (
                      <KonvaImage
                        image={cutoutImg}
                        x={95}
                        y={90}
                        width={310}
                        height={340}
                      />
                    )}
                  </Group>
                ) : (
                  <Group>
                    <Rect x={75} y={70} width={350} height={380} cornerRadius={20} fill="#ffffff" shadowBlur={15} shadowColor="black" />
                    {photoImg && (
                      <KonvaImage
                        image={photoImg}
                        x={85}
                        y={80}
                        width={330}
                        height={360}
                      />
                    )}
                  </Group>
                )}

                {/* Design 1: Royal Baroque Frame & Decor */}
                {selectedDesignId === 1 && presentationStyle === 'card' && (
                  <Group>
                    <Rect x={30} y={30} width={440} height={540} stroke="#f59e0b" strokeWidth={3} cornerRadius={16} />
                    <Rect x={40} y={40} width={420} height={520} stroke="#f59e0b" strokeWidth={1} cornerRadius={12} />
                    <Text text={getGreetingText()} x={40} y={480} width={420} align="center" fontSize={26} fill="#fef08a" fontStyle="bold" fontFamily="serif" />
                    <Text text={`"${customMessage}"`} x={50} y={520} width={400} align="center" fontSize={13} fill="#fde047" fontStyle="italic" />
                  </Group>
                )}

                {/* Design 2: Minimalist Floral Frame */}
                {selectedDesignId === 2 && presentationStyle === 'card' && (
                  <Group>
                    <Rect x={35} y={35} width={430} height={530} stroke="#db2777" strokeWidth={2} cornerRadius={20} />
                    <Text text={getGreetingText()} x={40} y={475} width={420} align="center" fontSize={24} fill="#be185d" fontStyle="bold" fontFamily="sans-serif" />
                    <Text text={`"${customMessage}"`} x={50} y={515} width={400} align="center" fontSize={13} fill="#831843" />
                  </Group>
                )}

                {/* Design 3: Festive Garland & Confetti */}
                {selectedDesignId === 3 && presentationStyle === 'card' && (
                  <Group>
                    <Line points={[50, 50, 450, 50]} stroke="#38bdf8" strokeWidth={4} dash={[10, 10]} />
                    <Text text={getGreetingText()} x={40} y={470} width={420} align="center" fontSize={26} fill="#38bdf8" fontStyle="bold" />
                    <Text text={`"${customMessage}"`} x={50} y={515} width={400} align="center" fontSize={13} fill="#e2e8f0" />
                  </Group>
                )}

                {/* Design 4: Scenic Vignette Header */}
                {selectedDesignId === 4 && presentationStyle === 'card' && (
                  <Group>
                    <Rect x={40} y={40} width={420} height={520} stroke="#10b981" strokeWidth={2} cornerRadius={24} />
                    <Text text={getGreetingText()} x={40} y={470} width={420} align="center" fontSize={25} fill="#34d399" fontStyle="bold" />
                    <Text text={`"${customMessage}"`} x={50} y={515} width={400} align="center" fontSize={13} fill="#a7f3d0" />
                  </Group>
                )}
              </Layer>
            </Stage>
          </div>

          <p className="text-[11px] text-slate-400 text-center">
            All composition rendered locally in browser using HTML5 Canvas & Konva. Zero external API cost.
          </p>
        </div>
      </div>
    </div>
  );
}
