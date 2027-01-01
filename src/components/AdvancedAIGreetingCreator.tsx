import React, { useEffect, useState } from 'react';
import { Sparkles, RefreshCw, CheckCircle2, AlertTriangle, CreditCard, Download } from 'lucide-react';

type Design = { id: string; name: string; providerName?: string; previewUrl: string; backgroundUrl?: string; finalUrl?: string };

interface Props {
  photoSrc: string | null;
  cutoutSrc: string;
  recipient: string;
  occasion: string;
  language: string;
  relationship: string;
  message: string;
  customerBalance?: number;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onGeneratedOptions?: () => void;
  onResetGeneratedOptions?: () => void;
  onBalanceUpdate?: (balance: number) => void;
  onWishSaved?: () => void;
}

const PRESETS: Record<string, string> = {
  statue: 'Statue of Liberty in New York, beautiful harbour view, realistic travel photography',
  paris: 'Paris with the Eiffel Tower, elegant city view, realistic travel photography',
  london: 'London with Big Ben and the River Thames, realistic travel photography',
  niagara: 'Niagara Falls, scenic waterfall viewpoint, realistic travel photography',
  beach: 'A beautiful tropical beach at golden hour, realistic travel photography',
  garden: 'A luxurious flower garden with soft natural light, photorealistic',
  custom: ''
};

const CAKE_ACTIONS = [
  'Cake displayed beside the person',
  'Cake beside the person with candles lit',
  'Person celebrating beside a decorated cake',
  'Cake-cutting celebration setup beside the person',
  'Birthday cake with candles ready to blow, placed beside the person'
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load an image for the preview.'));
    img.src = src;
  });
}

export function AdvancedAIGreetingCreator({
  photoSrc, cutoutSrc, recipient, occasion, language, relationship, message,
  customerBalance, isAuthenticated, onRequireAuth, onGeneratedOptions, onResetGeneratedOptions,
  onBalanceUpdate, onWishSaved
}: Props) {
  const [backgroundChoice, setBackgroundChoice] = useState('statue');
  const [customBackground, setCustomBackground] = useState('');
  const [cakeEnabled, setCakeEnabled] = useState(false);
  const [cakeAction, setCakeAction] = useState(CAKE_ACTIONS[0]);
  const [designs, setDesigns] = useState<Design[]>([]);
  const [selectedDesign, setSelectedDesign] = useState('des_1');
  const [generating, setGenerating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [failedProviders, setFailedProviders] = useState<Array<{ providerKey: string; providerName: string; error: string }>>([]);
  const [advancedPrice, setAdvancedPrice] = useState(10);
  const [batchId, setBatchId] = useState('');
  const [savedWishId, setSavedWishId] = useState('');
  const [purchaseBusy, setPurchaseBusy] = useState(false);

  useEffect(() => {
    fetch('/api/pricing').then(r => r.json()).then(d => {
      if (d.success && d.advancedPrice !== undefined) setAdvancedPrice(Number(d.advancedPrice));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!generating) return;
    const timer = window.setInterval(() => setElapsedSeconds(seconds => seconds + 1), 1000);
    return () => window.clearInterval(timer);
  }, [generating]);

  // If the customer changes the source photograph or greeting details, the saved
  // advanced image set is no longer valid and must be rebuilt before purchase.
  useEffect(() => {
    setSavedWishId('');
  }, [photoSrc, cutoutSrc, recipient, occasion, language, relationship, message]);

  const getToken = () => localStorage.getItem('mww_token') || localStorage.getItem('mww_admin_token') || '';

  const generate = async (retryOnly = false) => {
    if (!photoSrc) {
      setError('Please upload a photograph first.');
      return;
    }
    const description = backgroundChoice === 'custom' ? customBackground.trim() : PRESETS[backgroundChoice];
    if (!description) {
      setError('Please describe the background you want.');
      return;
    }
    const token = getToken();
    if (!token || isAuthenticated === false) {
      setError('Please register or sign in before generating AI options.');
      onRequireAuth?.();
      return;
    }
    if (retryOnly && failedProviders.length === 0) return;

    setGenerating(true);
    setElapsedSeconds(0);
    setError('');
    if (!retryOnly) {
      setDesigns([]);
      setFailedProviders([]);
      setSavedWishId('');
      onResetGeneratedOptions?.();
    }

    const activeBatchId = retryOnly && batchId
      ? batchId
      : 'wish_bg_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    setBatchId(activeBatchId);

    const requestProvider = async (providerKey: string) => {
      try {
        const response = await fetch('/api/wishes/generate-backgrounds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            occasion, language, backgroundDescription: description, cakeEnabled,
            cakeAction: cakeEnabled ? cakeAction : '',
            retryProviderKeys: [providerKey], batchId: activeBatchId
          })
        });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.designs) || data.designs.length === 0) {
          const providerFailure = Array.isArray(data.failedProviders) && data.failedProviders.length
            ? data.failedProviders[0]
            : { providerKey, providerName: providerKey, error: data.error || 'This provider could not generate an image.' };
          setFailedProviders(previous => [
            ...previous.filter(item => item.providerKey !== providerKey),
            providerFailure
          ]);
          return;
        }

        for (const item of data.designs as Design[]) {
          try {
            const imgResponse = await fetch(item.previewUrl, { headers: { Authorization: `Bearer ${token}` } });
            if (!imgResponse.ok) throw new Error('Generated image could not be loaded.');
            const blob = await imgResponse.blob();
            const loadedDesign = { ...item, backgroundUrl: URL.createObjectURL(blob) };
            setDesigns(previous => {
              const merged = new Map(previous.map(existing => [existing.id, existing]));
              merged.set(loadedDesign.id, loadedDesign);
              return Array.from(merged.values()).sort((a, b) => a.id.localeCompare(b.id));
            });
            setSelectedDesign(previous => previous === 'des_1' && loadedDesign.id !== 'des_1' ? loadedDesign.id : previous);
            setFailedProviders(previous => previous.filter(failure => failure.providerKey !== providerKey));
            onGeneratedOptions?.();
          } catch (loadError: any) {
            setFailedProviders(previous => [
              ...previous.filter(failure => failure.providerKey !== providerKey),
              { providerKey, providerName: item.providerName || providerKey, error: loadError?.message || 'Image preview could not be loaded.' }
            ]);
          }
        }
      } catch (requestError: any) {
        setFailedProviders(previous => [
          ...previous.filter(item => item.providerKey !== providerKey),
          { providerKey, providerName: providerKey, error: requestError?.message || 'Provider request failed.' }
        ]);
      }
    };

    try {
      let providerKeys: string[] = [];
      if (retryOnly) {
        providerKeys = failedProviders.map(provider => provider.providerKey);
        setFailedProviders([]);
      } else {
        const discovery = await fetch('/api/wishes/generate-backgrounds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            occasion, language, backgroundDescription: description,
            cakeEnabled, cakeAction: cakeEnabled ? cakeAction : '', listProviders: true
          })
        });
        const discoveryData = await discovery.json();
        if (!discovery.ok || !Array.isArray(discoveryData.providers)) {
          throw new Error(discoveryData.error || 'Could not find enabled image providers.');
        }
        providerKeys = discoveryData.providers;
      }
      if (!providerKeys.length) throw new Error('No enabled image providers are available. Please check Admin → AI Providers.');
      // Each provider has its own request. A completed image is displayed immediately,
      // without waiting for the other providers to finish.
      await Promise.all(providerKeys.map(requestProvider));
      if (designs.length === 0 && failedProviders.length === 0) {
        // State updates are asynchronous; provider-specific errors are shown below.
      }
    } catch (e: any) {
      setError(e?.message || 'AI generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const createFinalDesigns = async () => {
    if (!photoSrc || designs.length < 1) throw new Error('Generate at least one background and upload a photograph first.');
    const personSrc = cutoutSrc || photoSrc;
    const person = await loadImage(personSrc);
    const finals: Array<{ designId: string; dataUrl: string }> = [];
    for (const design of designs) {
      if (!design.backgroundUrl) throw new Error('A background preview is missing. Please regenerate.');
      const background = await loadImage(design.backgroundUrl);
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser cannot prepare the final image.');
      ctx.drawImage(background, 0, 0, 1024, 1024);

      const scale = Math.min(760 / person.width, 790 / person.height);
      const w = person.width * scale;
      const h = person.height * scale;
      const x = (1024 - w) / 2;
      const y = 80 + (790 - h) / 2;
      if (cutoutSrc) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.28)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        ctx.drawImage(person, x, y, w, h);
        ctx.restore();
      } else {
        const frameW = Math.min(820, w + 44);
        const frameH = Math.min(850, h + 44);
        const fx = (1024 - frameW) / 2;
        const fy = Math.max(30, (1024 - frameH) / 2 - 40);
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = 24;
        ctx.fillRect(fx, fy, frameW, frameH);
        ctx.restore();
        ctx.drawImage(person, (1024 - w) / 2, fy + (frameH - h) / 2, w, h);
      }

      const footer = ctx.createLinearGradient(0, 820, 0, 1024);
      footer.addColorStop(0, 'rgba(20,12,18,0)');
      footer.addColorStop(1, 'rgba(20,12,18,0.76)');
      ctx.fillStyle = footer;
      ctx.fillRect(0, 820, 1024, 204);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 8;
      ctx.font = 'bold 48px Georgia, serif';
      ctx.fillText(`${occasion} wishes`, 512, 900, 900);
      ctx.font = '32px Georgia, serif';
      ctx.fillText(`To ${recipient || 'you'}`, 512, 948, 900);
      if (message.trim()) {
        ctx.font = 'italic 22px Georgia, serif';
        ctx.fillText(message.trim().slice(0, 110), 512, 990, 940);
      }
      ctx.shadowBlur = 0;
      finals.push({ designId: design.id, dataUrl: canvas.toDataURL('image/jpeg', 0.92) });
    }
    return finals;
  };

  const purchase = async () => {
    const chosen = designs.find(d => d.id === selectedDesign);
    if (!chosen) return;
    if ((customerBalance ?? 0) < advancedPrice) {
      setError(`Your wallet balance is not enough. Please add ₹${(advancedPrice - (customerBalance ?? 0)).toFixed(2)}.`);
      return;
    }
    if (!window.confirm(`Purchase the selected AI greeting for ₹${advancedPrice.toFixed(2)}? Only this selected design will be charged.`)) return;
    const token = getToken();
    if (!token) { setError('Please log in again.'); return; }
    setPurchaseBusy(true);
    setError('');
    try {
      let wishId = savedWishId;
      if (!wishId) {
        setSaving(true);
        const finalDesigns = await createFinalDesigns();
        const saveResponse = await fetch('/api/wishes/save-advanced', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ occasion, language, recipientName: recipient, relationship, advancedPrompt: `Background batch ${batchId}; cake: ${cakeEnabled ? cakeAction : 'none'}; preserve uploaded person's face, body structure and apparent age.`, designs: finalDesigns })
        });
        const saveData = await saveResponse.json();
        if (!saveResponse.ok || !saveData.success || !saveData.wishId) throw new Error(saveData.error || 'Could not save the final greeting images.');
        wishId = saveData.wishId;
        setSavedWishId(wishId);
      }
      const purchaseResponse = await fetch('/api/wishes/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ wishId, designId: selectedDesign, isAdvanced: true })
      });
      const purchaseData = await purchaseResponse.json();
      if (!purchaseResponse.ok || !purchaseData.success || !purchaseData.purchaseId) throw new Error(purchaseData.error || 'Purchase failed.');
      if (purchaseData.newBalance !== undefined && onBalanceUpdate) onBalanceUpdate(Number(purchaseData.newBalance));
      const downloadResponse = await fetch(`/api/wishes/download?purchaseId=${encodeURIComponent(purchaseData.purchaseId)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!downloadResponse.ok) throw new Error('Purchase completed, but the download could not start. You can download it again from your account.');
      const file = await downloadResponse.blob();
      const url = URL.createObjectURL(file);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `MyWarmWishes-${recipient || 'Greeting'}-AI.jpg`;
      anchor.click();
      URL.revokeObjectURL(url);
      onWishSaved?.();
    } catch (e: any) {
      setError(e?.message || 'Could not complete the purchase.');
    } finally {
      setSaving(false);
      setPurchaseBusy(false);
    }
  };

  useEffect(() => () => {
    designs.forEach(d => { if (d.backgroundUrl) URL.revokeObjectURL(d.backgroundUrl); });
  }, [designs]);

  const canGenerate = Boolean(photoSrc && !generating && !purchaseBusy);

  return (
    <section className="space-y-5 rounded-3xl border border-[#8A4C59]/30 bg-white p-5 shadow-stationery sm:p-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8A4C59]">Advanced AI Studio</p>
        <h2 className="font-headline text-2xl font-semibold text-[#410C25] sm:text-3xl">Create a new scene with your photograph</h2>
        <p className="text-sm leading-relaxed text-[#514347]">AI creates the background only. Your uploaded person is placed into the scene from the original photograph or its background-removed cutout.</p>
        <p className="rounded-xl bg-[#F7F3ED] p-3 text-xs leading-relaxed text-[#514347]">Identity protection: the design keeps the same face, body build, proportions and apparent age. It must not turn an adult into a child, make a person thinner or heavier, or replace their face. In this first version, the person's clothing and pose also stay as in the uploaded photo; AI creates the background and cake only. The cake is placed beside the person.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#514347]">Choose a background</label>
          <select value={backgroundChoice} onChange={e => setBackgroundChoice(e.target.value)} className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm">
            <option value="statue">Statue of Liberty, New York</option>
            <option value="paris">Eiffel Tower, Paris</option>
            <option value="london">Big Ben, London</option>
            <option value="niagara">Niagara Falls</option>
            <option value="beach">Tropical beach</option>
            <option value="garden">Flower garden</option>
            <option value="custom">Write my own background</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#514347]">Cake</label>
          <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm">
            <input type="checkbox" checked={cakeEnabled} onChange={e => setCakeEnabled(e.target.checked)} />
            Include a cake beside the person
          </label>
        </div>
      </div>
      {backgroundChoice === 'custom' && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#514347]">Describe the background</label>
          <textarea value={customBackground} onChange={e => setCustomBackground(e.target.value)} rows={3} placeholder="Example: A beautiful garden in Kashmir with mountains and flowers..." className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm" />
        </div>
      )}
      {cakeEnabled && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#514347]">Cake presentation</label>
          <select value={cakeAction} onChange={e => setCakeAction(e.target.value)} className="w-full rounded-xl border border-[#D6C1C6] bg-[#FDF9F3] px-4 py-3 text-sm">
            {CAKE_ACTIONS.map(action => <option key={action} value={action}>{action}</option>)}
          </select>
          <p className="mt-1 text-xs text-[#6B5A5F]">The cake and candles can be arranged in the scene. The person's real pose and body will not be changed to simulate holding, cutting or blowing.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!canGenerate} onClick={() => generate(false)} className="inline-flex items-center gap-2 rounded-full bg-[#410C25] px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
          {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {generating ? 'Generating available AI backgrounds…' : designs.length ? 'Regenerate backgrounds' : 'Generate AI backgrounds'}
        </button>
        <span className="text-xs text-[#514347]">One image is requested from each provider. Gemini uses your existing allowance; the other services use free-tier quotas and may have queues or rate limits.</span>
      </div>

      {generating && (
        <div className="rounded-xl border border-[#D6C1C6] bg-[#F7F3ED] p-3 text-sm text-[#410C25]" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">Generation time</span>
            <span className="font-semibold tabular-nums">{Math.floor(elapsedSeconds / 60)}:{String(elapsedSeconds % 60).padStart(2, '0')} elapsed</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E7DDE0]">
            <div className="h-full rounded-full bg-[#8A4C59] transition-all" style={{ width: `${Math.min(100, elapsedSeconds / 90 * 100)}%` }} />
          </div>
          <p className="mt-2 text-xs text-[#514347]">Gemini may take up to 90 seconds. Other providers have shorter limits. Images appear here one by one as each provider finishes; actual time can vary with provider speed and internet connection.</p>
        </div>
      )}
      {failedProviders.length > 0 && <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><p className="font-semibold">Some providers could not generate an image. Your successful previews are safe.</p>{failedProviders.map(provider => <p key={provider.providerKey}>{provider.providerName}: {provider.error}</p>)}<button type="button" disabled={generating} onClick={() => generate(true)} className="rounded-full bg-[#410C25] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Retry failed providers only</button></div>}
      {error && <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#FFDAD6] p-3 text-sm text-[#93000A]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}

      {designs.length > 0 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {designs.map(d => (
              <button type="button" key={d.id} onClick={() => setSelectedDesign(d.id)} className={`overflow-hidden rounded-2xl border-2 text-left ${selectedDesign === d.id ? 'border-[#410C25] ring-2 ring-[#410C25]/15' : 'border-[#D6C1C6]'}`}>
                <div className="relative aspect-square overflow-hidden bg-[#F1EDE7]">
                  {d.backgroundUrl && <img src={d.backgroundUrl} alt={d.name + ' background'} className="absolute inset-0 h-full w-full object-cover" />}
                  {photoSrc && (cutoutSrc
                    ? <img src={cutoutSrc} alt="Your original person cutout" className="absolute bottom-0 left-1/2 max-h-[86%] max-w-[82%] -translate-x-1/2 object-contain drop-shadow-xl" />
                    : <div className="absolute inset-x-[16%] bottom-[10%] top-[8%] flex items-center justify-center border-[10px] border-white bg-white shadow-xl"><img src={photoSrc} alt="Your original photograph" className="max-h-full max-w-full object-contain" /></div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="text-sm font-semibold text-[#410C25]">{d.name}<span className="mt-1 block text-xs font-normal text-[#6B5A5F]">Generated by {d.providerName || 'AI provider'}</span></span>
                  {selectedDesign === d.id && <CheckCircle2 className="h-5 w-5 text-[#2E6B40]" />}
                </div>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-[#F7F3ED] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#410C25]">Selected AI greeting · ₹{advancedPrice.toFixed(2)}</p>
              <p className="text-xs text-[#514347]">Only the selected final design is charged. Preview and generation are separate from purchase.</p>
            </div>
            <button type="button" disabled={purchaseBusy || saving} onClick={purchase} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#410C25] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {purchaseBusy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              {saving ? 'Preparing final images…' : purchaseBusy ? 'Processing purchase…' : 'Purchase selected design'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
