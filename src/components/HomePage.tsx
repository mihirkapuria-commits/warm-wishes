import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  ImagePlus,
  Languages,
  Lock,
  PartyPopper,
  Pause,
  PenLine,
  Play,
  Printer,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';

type HomePageProps = {
  onCreate: () => void;
  onOccasions: () => void;
  onSelectOccasion: (occasion: string) => void;
};

const OCCASIONS = [
  {
    name: 'Birthday',
    description: 'Milestone years, surprise notes, and joyful family memories.',
    image: '/assets/aistudio/CAKE_a952989f.jpg',
    alt: 'Couple celebrating a birthday together with a lit cake and warm garden lights',
    imageClass: 'object-cover object-[50%_38%] transition duration-500 group-hover:scale-[1.03]',
  },
  {
    name: 'Anniversary',
    description: 'Romantic keepsakes celebrating years of shared life.',
    image: '/assets/aistudio/flowers_6daa546b.jpg',
    alt: 'Delicate pink and peach blooms arranged in glass vases in soft daylight',
    imageClass: 'object-cover object-center transition duration-500 group-hover:scale-[1.03]',
  },
  {
    name: 'Wedding',
    description: 'Blessings and warm congratulations for the newlyweds.',
    image: '/assets/aistudio/wedding_9cee71be.jpg',
    alt: 'Ivory wedding stationery border framed with gold geometric corners and pink blossoms',
    imageClass: 'bg-[#FAF6EC] object-contain p-1.5 transition duration-500 group-hover:scale-[1.03]',
  },
  {
    name: 'Festivals & Holidays',
    selectName: 'Diwali / Festivals',
    description: 'Diwali, Eid, Christmas, New Year, and family gatherings.',
    image: '/assets/aistudio/festivals_efa27dde.jpg',
    alt: 'Pastel pink, mint, and lavender holiday ornaments nestled in white tissue paper',
    imageClass: 'object-cover object-center transition duration-500 group-hover:scale-[1.03]',
  },
];

const MORE_CELEBRATIONS = ['Thank You', 'New Baby', 'Graduation', 'Retirement'];

const STEPS = [
  {
    icon: PartyPopper,
    title: 'Choose occasion & language',
    body: 'Select Birthday, Anniversary, Wedding, or a seasonal festival, then pick the language that feels closest to home.',
  },
  {
    icon: ImagePlus,
    title: 'Add your photo & message',
    body: 'Upload a favourite photograph, enter your recipient’s name, and write a personal note you want them to keep.',
  },
  {
    icon: ShieldCheck,
    title: 'Preview & download instantly',
    body: 'See your finished card before paying. Check out with your wallet and download securely right away.',
  },
];

const BENEFITS = [
  {
    icon: Languages,
    title: 'Multilingual warmth',
    body: 'Write and render greetings in English, Hindi, Spanish, French, and more.',
  },
  {
    icon: Lock,
    title: 'Private photo storage',
    body: 'Your family photographs stay protected with private download access.',
  },
  {
    icon: Wallet,
    title: 'Simple wallet pay',
    body: 'Pay per greeting transparently or keep a wallet balance for busy seasons.',
  },
  {
    icon: Printer,
    title: 'Print & share ready',
    body: 'Crisp, high-resolution files that look as good on paper as on a phone.',
  },
];

export function HomePage({ onCreate, onOccasions, onSelectOccasion }: HomePageProps) {
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const togglePlay = () => {
    const video = heroVideoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = heroVideoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    if (!nextMuted && video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    }
    setIsMuted(nextMuted);
  };

  return (
    <div className="bg-[#FDF9F3] text-[#1C1C18]">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="flex flex-col gap-6 lg:col-span-5">
            <h1 className="font-headline text-[clamp(2.4rem,4.6vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#410C25]">
              Make Every Wish Personal.
            </h1>

            <p className="max-w-xl text-[17px] leading-[1.6] text-[#514347]">
              Turn your favourite photograph and heartfelt words into a timeless greeting card in minutes. Crafted in your preferred language for birthdays, weddings, anniversaries, and every cherished milestone.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onCreate}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#410C25] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(65,12,37,0.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#5C223B]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Create Your Greeting</span>
              </button>

              <button
                type="button"
                onClick={onOccasions}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D6C1C6] bg-white px-7 py-3.5 text-sm font-semibold text-[#410C25] transition duration-200 hover:bg-[#F3DDE2]/60"
              >
                <span>Explore Occasions</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-[13px] text-[#514347]">
              <span className="inline-flex items-center gap-1.5">
                <Languages className="h-4 w-4 text-[#8A4C59]" aria-hidden="true" />
                <span>12+ Languages</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#8A4C59]" aria-hidden="true" />
                <span>Private Photo Storage</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-4 w-4 text-[#8A4C59]" aria-hidden="true" />
                <span>Instant Print-Ready Download</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-3xl border border-[#D6C1C6]/60 bg-[#F7F3ED] p-3.5 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.08)] sm:p-4">
              <div className="group relative aspect-video overflow-hidden rounded-2xl bg-[#1C1C18]">
                <video
                  ref={heroVideoRef}
                  className="h-full w-full cursor-pointer object-cover"
                  poster="/assets/editorial/hero-video-poster.jpg"
                  autoPlay
                  muted={isMuted}
                  loop
                  playsInline
                  preload="metadata"
                  onClick={togglePlay}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                  aria-label="MyWarmWishes introduction video"
                >
                  <source src="/assets/editorial/mywarmwishes-intro.mp4" type="video/mp4" />
                  <source src="/assets/aistudio/final_uploaded2_458c6e30.mp4" type="video/mp4" />
                </video>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-end gap-2 bg-gradient-to-t from-[#1C1C18]/45 via-transparent to-transparent p-3.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#FDF9F3]/60 bg-[#410C25]/85 text-[#FDF9F3] backdrop-blur-sm transition hover:bg-[#410C25]"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-pressed={isMuted}
                    aria-label={isMuted ? 'Muted — click to turn sound on' : 'Sound on — click to mute'}
                    className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#FDF9F3]/60 bg-[#FDF9F3]/90 px-3 py-2 text-xs font-semibold text-[#410C25] backdrop-blur-sm transition hover:bg-white"
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sound on</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 px-2 pb-1 pt-4">
                <div>
                  <p className="font-headline text-[21px] font-medium leading-tight text-[#410C25]">
                    Crafted with your photo &amp; voice
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#514347]">
                    Ready to share digitally or print at home
                  </p>
                </div>
                <span className="shrink-0 text-[13px] font-semibold text-[#51222C] tabular-nums">
                  From ₹5
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-[#D6C1C6]/45 bg-[#F7F3ED] py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-headline text-3xl font-semibold tracking-[-0.01em] text-[#410C25] sm:text-[34px]">
              Thoughtful greetings in three unhurried steps
            </h2>
            <p className="mt-2.5 text-[16px] leading-relaxed text-[#514347]">
              No design experience needed. Bring a memory and a few warm words — we handle the stationery craft.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, body }) => (
              <article
                key={title}
                className="flex h-full flex-col gap-3.5 rounded-2xl border border-[#D6C1C6]/55 bg-white p-6 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3DDE2] text-[#51222C]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-headline text-[22px] font-medium leading-snug text-[#410C25]">
                  {title}
                </h3>
                <p className="text-[15px] leading-relaxed text-[#514347]">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Occasions Section */}
      <section id="occasions" className="py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h2 className="font-headline text-3xl font-semibold tracking-[-0.01em] text-[#410C25] sm:text-[34px]">
                Cards for every moment worth remembering
              </h2>
              <p className="mt-2 text-[16px] text-[#514347]">
                Choose an occasion to start with curated ivory, blush, and plum stationery layouts.
              </p>
            </div>
            <button
              type="button"
              onClick={onOccasions}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#410C25] transition hover:text-[#8A4C59]"
            >
              <span>View all celebrations</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {OCCASIONS.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => onSelectOccasion(item.selectName || item.name)}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#D6C1C6]/60 bg-white text-left shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] transition duration-200 hover:-translate-y-1 hover:border-[#8A4C59]/60 hover:shadow-[0_14px_32px_-10px_rgba(65,12,37,0.14)]"
              >
                <div className="aspect-square overflow-hidden bg-[#FAF6EC]">
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="eager"
                    decoding="async"
                    className={`h-full w-full ${item.imageClass}`}
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-headline text-[22px] font-medium text-[#1C1C18] transition-colors group-hover:text-[#410C25]">
                      {item.name}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#514347]">
                      {item.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#410C25]">
                    <span>Personalise</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-[13px] font-medium text-[#514347]">More celebrations:</span>
            {MORE_CELEBRATIONS.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => onSelectOccasion(name)}
                className="rounded-full border border-[#D6C1C6]/70 bg-[#F7F3ED] px-4 py-1.5 text-[13px] font-medium text-[#1C1C18] transition duration-150 hover:bg-[#F3DDE2] hover:text-[#410C25]"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Greeting Examples Showcase */}
      <section id="examples" className="border-y border-[#D6C1C6]/45 bg-[#F7F3ED] py-14 sm:py-18 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-headline text-3xl font-semibold tracking-[-0.01em] text-[#410C25] sm:text-[34px]">
              See how personal wishes come to life
            </h2>
            <p className="mt-2 text-[16px] text-[#514347]">
              Every card balances your uploaded photograph with refined typography and generous stationery margins.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            <article className="flex flex-col items-stretch gap-6 rounded-2xl border border-[#D6C1C6]/60 bg-white p-6 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] sm:flex-row sm:items-center">
              <img
                src="/assets/aistudio/angel_happy_birthda_2y_e44807ae.png"
                alt="Happy Birthday Angel greeting card with roses and gift box"
                loading="eager"
                decoding="async"
                width={850}
                height={768}
                className="aspect-[850/768] w-full shrink-0 rounded-xl border border-[#D6C1C6]/45 bg-[#F7F3ED] object-contain sm:aspect-[3/4] sm:w-44"
              />
              <div className="flex flex-1 flex-col gap-2.5">
                <p className="text-[12px] font-medium tracking-wide text-[#8A4C59]">
                  Birthday · English
                </p>
                <h3 className="font-headline text-[26px] font-semibold leading-tight text-[#410C25]">
                  Happy Birthday! Angel
                </h3>
                <p className="font-headline text-[18px] italic leading-relaxed text-[#514347]">
                  “May all your dreams come true, and may every day bring you happiness, good health and love.”
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#847377]">
                  <span>Have a wonderful year ahead!</span>
                  <button
                    type="button"
                    onClick={() => onSelectOccasion('Birthday')}
                    className="inline-flex items-center gap-1 font-semibold text-[#410C25] transition hover:text-[#8A4C59]"
                  >
                    <span>Create a birthday wish</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 border-t border-[#D6C1C6]/45 pt-2.5 text-[11px] leading-relaxed text-[#847377]">
                  * Footnote: This sample features an AI-generated image. Any likeness to any real person is purely coincidental.
                </p>
              </div>
            </article>

            <article className="flex flex-col items-stretch gap-6 rounded-2xl border border-[#D6C1C6]/60 bg-white p-6 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] sm:flex-row sm:items-center">
              <img
                src="/assets/aistudio/diwali_130e714a.jpg"
                alt="Happy Diwali greeting graphic with glowing red diyas and lanterns"
                loading="eager"
                decoding="async"
                width={301}
                height={298}
                className="aspect-square w-full shrink-0 rounded-xl bg-[#2A0505] object-contain sm:aspect-[3/4] sm:w-44"
              />
              <div className="flex flex-1 flex-col gap-2.5">
                <p className="text-[12px] font-medium tracking-wide text-[#8A4C59]">
                  Festival · Bilingual
                </p>
                <h3 className="font-headline text-[26px] font-semibold leading-tight text-[#410C25]">
                  Warm Diwali Wishes, Sharma Family
                </h3>
                <p className="font-headline text-[18px] italic leading-relaxed text-[#514347]">
                  “May your home glow with peace, good health, and shared joy throughout the coming year.”
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#847377]">
                  <span>— From the Kapoors in London</span>
                  <button
                    type="button"
                    onClick={() => onSelectOccasion('Diwali / Festivals')}
                    className="inline-flex items-center gap-1 font-semibold text-[#410C25] transition hover:text-[#8A4C59]"
                  >
                    <span>Create a Diwali wish</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 border-t border-[#D6C1C6]/45 pt-2.5 text-[11px] leading-relaxed text-[#847377]">
                  * Footnote: This sample features an AI-generated image. Any likeness to any real person is purely coincidental.
                </p>
              </div>
            </article>

            <article className="flex flex-col items-stretch gap-6 rounded-2xl border border-[#D6C1C6]/60 bg-white p-6 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] sm:flex-row sm:items-center">
              <img
                src="/assets/aistudio/anniversary_couple_a3805b10.jpg"
                alt="Couple embracing softly in warm evening lights"
                loading="eager"
                decoding="async"
                width={316}
                height={477}
                className="aspect-[4/3] w-full shrink-0 rounded-xl bg-[#F7F3ED] object-cover object-top sm:aspect-[3/4] sm:w-44"
              />
              <div className="flex flex-1 flex-col gap-2.5">
                <p className="text-[12px] font-medium tracking-wide text-[#8A4C59]">
                  Anniversary · English
                </p>
                <h3 className="font-headline text-[26px] font-semibold leading-tight text-[#410C25]">
                  Happy Anniversary
                </h3>
                <p className="font-headline text-[18px] italic leading-relaxed text-[#514347]">
                  “Ten years of laughter, quiet Sunday mornings, and building a home full of warmth. Wishing you many more adventures together.”
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#847377]">
                  <span>— With love, Mom &amp; Dad</span>
                  <button
                    type="button"
                    onClick={() => onSelectOccasion('Anniversary')}
                    className="inline-flex items-center gap-1 font-semibold text-[#410C25] transition hover:text-[#8A4C59]"
                  >
                    <span>Create an anniversary wish</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 border-t border-[#D6C1C6]/45 pt-2.5 text-[11px] leading-relaxed text-[#847377]">
                  * Footnote: This sample features an AI-generated image. Any likeness to any real person is purely coincidental.
                </p>
              </div>
            </article>

            <article className="flex flex-col items-stretch gap-6 rounded-2xl border border-[#D6C1C6]/60 bg-white p-6 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.06)] sm:flex-row sm:items-center">
              <img
                src="/assets/aistudio/festivals_lights_f0e9e316.jpg"
                alt="Crowd celebrating beneath glowing festival lights"
                loading="eager"
                decoding="async"
                width={469}
                height={313}
                className="aspect-[4/3] w-full shrink-0 rounded-xl bg-[#F7F3ED] object-cover sm:aspect-[3/4] sm:w-44"
              />
              <div className="flex flex-1 flex-col gap-2.5">
                <p className="text-[12px] font-medium tracking-wide text-[#8A4C59]">
                  Festival · English
                </p>
                <h3 className="font-headline text-[26px] font-semibold leading-tight text-[#410C25]">
                  Warm Festival Wishes
                </h3>
                <p className="font-headline text-[18px] italic leading-relaxed text-[#514347]">
                  “On this joyous festival, sending warm wishes from our family.”
                </p>
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectOccasion('Diwali / Festivals')}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#410C25] transition hover:text-[#8A4C59]"
                  >
                    <span>Create a festival wish</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 border-t border-[#D6C1C6]/45 pt-2.5 text-[11px] leading-relaxed text-[#847377]">
                  * Footnote: This sample features an AI-generated image. Any likeness to any real person is purely coincidental.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Editorial Studio Craft Preview */}
      <section className="py-14 sm:py-18 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-[#D6C1C6]/60 bg-[#F7F3ED] p-3 shadow-[0_8px_24px_-6px_rgba(65,12,37,0.08)] lg:col-span-7">
            <img
              src="/assets/aistudio/PHOTO_c6e9e097.jpg"
              alt="Hands holding a smartphone beside a book and a warm blush bedside lamp"
              loading="eager"
              decoding="async"
              width={572}
              height={316}
              className="aspect-[16/10] w-full rounded-2xl bg-[#F7F3ED] object-cover object-left"
            />
            <p className="px-2 pb-1 pt-2.5 text-[11px] leading-relaxed text-[#847377]">
              * Footnote: This sample features an AI-generated image. Any likeness to any real person is purely coincidental.
            </p>
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-headline text-3xl font-semibold tracking-[-0.01em] text-[#410C25] sm:text-[34px]">
              Simple by design, personal in every detail
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#514347]">
              See how quickly a favourite photo becomes a framed, print-ready greeting you can keep forever.
            </p>
            <ol className="mt-6 space-y-4">
              {[
                'Pick an occasion, language, and card style.',
                'Upload your photograph and write a personal note.',
                'Preview four finished layouts and download securely.',
              ].map((line, index) => (
                <li key={line} className="flex items-start gap-3.5 text-[15px] text-[#514347]">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3DDE2] text-[12px] font-semibold text-[#410C25] tabular-nums">
                    {index + 1}
                  </span>
                  <span className="pt-0.5 leading-relaxed">{line}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={onCreate}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#410C25] px-7 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(65,12,37,0.16)] transition hover:bg-[#5C223B]"
            >
              <span>Start creating</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="border-t border-[#D6C1C6]/45 bg-[#FDF9F3] py-14 sm:py-18 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-5">
            <h2 className="font-headline text-3xl font-semibold tracking-[-0.01em] text-[#410C25] sm:text-[34px]">
              Why families choose personalised greetings
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#514347]">
              Store-bought cards say what everyone else says. MyWarmWishes lets you send something unmistakably yours, kept private and ready whenever you need it.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
            {BENEFITS.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border border-[#D6C1C6]/50 bg-[#F7F3ED] p-6"
              >
                <Icon className="mb-3.5 h-6 w-6 text-[#410C25]" aria-hidden="true" />
                <h3 className="font-headline text-[21px] font-medium text-[#1C1C18]">
                  {title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#514347]">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Band */}
      <section className="bg-[#410C25] py-16 text-white sm:py-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-headline text-3xl font-semibold leading-tight tracking-[-0.01em] text-white sm:text-[42px]">
            Ready to send something they will truly keep?
          </h2>
          <p className="max-w-xl text-[16px] leading-relaxed text-[#FFD9E4]">
            Create your first personalised greeting in just a few minutes — no subscription required.
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#FDF9F3] px-8 py-3.5 text-sm font-semibold text-[#410C25] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#F3DDE2]"
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            <span>Create Your Greeting</span>
          </button>
        </div>
      </section>
    </div>
  );
}
