import React from 'react';
import {
  ArrowRight, Camera, Check, CheckCircle2, Download, Gift, Heart,
  ShieldCheck, Sparkles, WandSparkles, Wallet, Flower2, Cake,
  PartyPopper, Play
} from 'lucide-react';

type HomePageProps = {
  onCreate: () => void;
  onOccasions: () => void;
  onSelectOccasion: (occasion: string) => void;
  videoMuted: boolean;
  onToggleVideo: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
};

const occasions = [
  { name: 'Birthday', note: 'Make their day feel extraordinary', image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900&auto=format&fit=crop&q=85', icon: Cake },
  { name: 'Anniversary', note: 'Celebrate a story made together', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=900&auto=format&fit=crop&q=85', icon: Heart },
  { name: 'Wedding', note: 'Share blessings for a beautiful beginning', image: 'https://images.unsplash.com/photo-1519225421980-888cb7d46a68?w=900&auto=format&fit=crop&q=85', icon: Flower2 },
  { name: 'Diwali / Festivals', note: 'Send warmth across every celebration', image: 'https://images.unsplash.com/photo-1606293926075-69a00db12fcd?w=900&auto=format&fit=crop&q=85', icon: PartyPopper }
];

const benefits = [
  { icon: Camera, title: 'Make it personal', body: 'Add a photograph, a name and a message that feels truly yours.' },
  { icon: WandSparkles, title: 'Choose your style', body: 'Preview four greeting designs and select the one you love.' },
  { icon: ShieldCheck, title: 'Your photo, your choice', body: 'Your original photograph is preserved in Standard Greeting mode.' },
  { icon: Download, title: 'Keep and share', body: 'Purchase your chosen design and download a high-resolution greeting.' }
];

export function HomePage({ onCreate, onOccasions, onSelectOccasion, videoMuted, onToggleVideo, videoRef }: HomePageProps) {
  return (
    <div className="bg-[#FBF8F4] text-[#332431]">
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_18%,rgba(201,135,145,.16),transparent_38%),radial-gradient(ellipse_at_88%_78%,rgba(198,165,107,.18),transparent_34%)]" />
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:gap-16 lg:px-12 lg:pb-28 lg:pt-20">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#D9C6B4] bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[.18em] text-[#70485F] shadow-sm">
              <Sparkles className="h-4 w-4 text-[#B38B52]" /> Thoughtful wishes, beautifully made
            </div>
            <h1 className="font-playfair text-[clamp(2.8rem,5.2vw,5.3rem)] font-medium leading-[1.04] tracking-[-.045em] text-[#452B3F]">
              Make every wish <span className="italic text-[#B87986]">personal.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#655963] sm:text-lg">
              Turn a favourite photograph and a heartfelt message into a greeting they will want to keep.
              Create something personal for birthdays, anniversaries, festivals and the moments in between.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button onClick={onCreate} className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#452B3F] px-8 text-sm font-semibold text-white shadow-[0_14px_32px_rgba(69,43,63,.2)] transition hover:-translate-y-0.5 hover:bg-[#57364F]">
                Create your greeting <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </button>
              <button onClick={onOccasions} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-[#D7C5B6] bg-white/80 px-8 text-sm font-semibold text-[#452B3F] transition hover:border-[#A87983] hover:bg-white">
                Explore occasions
              </button>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-[#E9DED5] pt-6 text-xs font-medium text-[#6F626B]">
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#A77D4C]" /> Personal photo and message</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#A77D4C]" /> Multiple languages</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#A77D4C]" /> High-resolution download</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[610px]">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-[#E9D5D6]/60 blur-3xl" />
            <div className="relative rounded-[2rem] border border-white/80 bg-white p-3 shadow-[0_28px_80px_rgba(69,43,63,.16)] sm:p-4">
              <div className="relative overflow-hidden rounded-[1.5rem] bg-[#F0E4DD]">
                <img src="/assets/aistudio/angel_happy_birthda_2y_44fc23c1.png" alt="Example personalised birthday greeting" className="aspect-[4/4.15] w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#241421]/80 via-[#241421]/25 to-transparent px-6 pb-7 pt-24 text-white sm:px-8">
                  <span className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#F2DDBA]">A greeting made personal</span>
                  <p className="mt-2 font-playfair text-3xl sm:text-4xl">Happy Birthday</p>
                  <p className="mt-1 font-cormorant text-xl italic text-white/85">A little note, a lot of love.</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4 sm:px-3">
                <div><p className="text-sm font-semibold text-[#452B3F]">Made with a personal touch</p><p className="mt-1 text-xs text-[#8A7B83]">Your photo · Your words · Your design</p></div>
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F4E9E6] text-[#8C5A70]"><Heart className="h-5 w-5" /></div>
              </div>
            </div>
            <div className="absolute -bottom-7 -left-5 hidden rounded-2xl border border-[#E9D9CA] bg-white px-5 py-4 shadow-xl sm:block">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F6ECE9] text-[#8C5A70]"><Gift className="h-5 w-5" /></span><div><p className="text-xs font-semibold text-[#452B3F]">A thoughtful surprise</p><p className="mt-1 text-[11px] text-[#8A7B83]">Designed around someone special</p></div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#EEE3DA] bg-white/75">
        <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-6 px-5 py-7 sm:px-8 md:grid-cols-4 lg:px-12">
          {benefits.map(({icon: Icon, title, body}) => <div key={title} className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F6ECE9] text-[#8B5C70]"><Icon className="h-5 w-5" /></span><div><p className="text-sm font-semibold text-[#452B3F]">{title}</p><p className="mt-1 text-xs leading-5 text-[#82747C]">{body}</p></div></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#A77D4C]">Find the right moment</p><h2 className="mt-3 font-playfair text-4xl font-medium tracking-tight text-[#452B3F] sm:text-5xl">For every reason to celebrate</h2><p className="mt-3 max-w-xl text-sm leading-7 text-[#766A72]">A personal greeting makes the little moments feel just as special as the big ones.</p></div>
          <button onClick={onOccasions} className="inline-flex items-center gap-2 text-sm font-semibold text-[#70485F] hover:text-[#A77D4C]">View all occasions <ArrowRight className="h-4 w-4" /></button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {occasions.map(({name,note,image,icon: Icon}) => <button key={name} onClick={() => onSelectOccasion(name)} className="group overflow-hidden rounded-[1.5rem] border border-[#E9DED5] bg-white text-left shadow-[0_8px_24px_rgba(69,43,63,.045)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(69,43,63,.12)]">
            <div className="relative overflow-hidden"><img src={image} alt="" loading="lazy" className="aspect-[5/4] w-full object-cover transition duration-700 group-hover:scale-105" /><span className="absolute bottom-4 left-4 grid h-11 w-11 place-items-center rounded-full border border-white/60 bg-white/90 text-[#70485F] shadow-md"><Icon className="h-5 w-5" /></span></div>
            <div className="p-5"><h3 className="font-playfair text-2xl text-[#452B3F]">{name}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-[#82747C]">{note}</p><span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#8B5C70]">Create a greeting <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span></div>
          </button>)}
        </div>
      </section>

      <section className="bg-[#F1E8E4]">
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-12 lg:py-24">
          <div className="order-2 overflow-hidden rounded-[1.75rem] border-[8px] border-white bg-[#452B3F] shadow-[0_24px_60px_rgba(69,43,63,.15)] lg:order-1">
            <div className="relative aspect-video">
              <video ref={videoRef} src="/assets/aistudio/final_72d9e8e6.mp4" autoPlay loop muted={videoMuted} playsInline className="h-full w-full object-cover" />
              <button type="button" onClick={onToggleVideo} className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur">{videoMuted ? 'Unmute video' : 'Mute video'} <Play className="h-3.5 w-3.5" /></button>
            </div>
          </div>
          <div className="order-1 lg:order-2"><p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#9A7048]">Simple by design</p><h2 className="mt-3 font-playfair text-4xl font-medium leading-tight text-[#452B3F] sm:text-5xl">A few thoughtful details make it yours.</h2><div className="mt-8 space-y-5">
            {['Choose an occasion and language.','Add the recipient’s name, message and photograph.','Explore four designs, preview your favourite and purchase it securely.'].map((item,i)=><div key={item} className="flex gap-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#C7AA9A] bg-white font-playfair text-sm text-[#70485F]">{i+1}</span><p className="pt-1.5 text-sm leading-6 text-[#655963]">{item}</p></div>)}
          </div><button onClick={onCreate} className="mt-9 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#452B3F] px-7 text-sm font-semibold text-white transition hover:bg-[#57364F]">Start creating <ArrowRight className="h-4 w-4" /></button></div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-20 text-center sm:px-8 lg:px-12 lg:py-24">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.2em] text-[#A77D4C]"><Heart className="h-4 w-4" /> Make it meaningful</span>
        <h2 className="mx-auto mt-4 max-w-3xl font-playfair text-4xl font-medium leading-tight text-[#452B3F] sm:text-5xl">The best wishes are the ones that feel like they came from you.</h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#766A72]">Create a greeting with a familiar face, a personal message and a design chosen with care.</p>
        <button onClick={onCreate} className="mt-8 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#452B3F] px-9 text-sm font-semibold text-white shadow-lg shadow-[#452B3F]/15 transition hover:-translate-y-0.5 hover:bg-[#57364F]">Create your greeting <ArrowRight className="h-4 w-4" /></button>
      </section>
    </div>
  );
}
