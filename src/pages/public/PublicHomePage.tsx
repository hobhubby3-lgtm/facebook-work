import React, { useState } from 'react';
import { ArrowRight, BarChart3, CheckCircle2, ChevronRight, ClipboardList, Menu, ShieldCheck, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const features = [
  { icon: ClipboardList, title: 'Daily work reports', text: 'Track videos, reels, posts, shares, comments, designs and working hours in one place.' },
  { icon: BarChart3, title: 'Performance analytics', text: 'Review targets, progress, team performance and leaderboard results.' },
  { icon: ShieldCheck, title: 'Admin review & control', text: 'Manage team access, review submissions, provide feedback and export reports.' },
  { icon: Users, title: 'Team workspace', text: 'Keep members, portfolios, proof files and report history organised.' },
];

export function PublicHomePage() {
  const { navigate } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const openSignIn = () => { setMenuOpen(false); navigate('login'); };
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
          <a href="/" className="flex items-center gap-3" aria-label="INSPIRE FACEBOOK home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#172554] text-sm font-black text-white">IF</span>
            <span className="text-sm font-extrabold tracking-tight text-[#172554]">INSPIRE FACEBOOK</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-blue-700">Features</a>
            <a href="#workflow" className="hover:text-blue-700">How it works</a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <a href="/admin" className="rounded-lg border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50">Admin Panel</a>
            <button onClick={openSignIn} className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">Workspace sign in <ArrowRight className="ml-2 inline h-4 w-4" /></button>
          </div>
          <button onClick={() => setMenuOpen(v => !v)} className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden" aria-label="Open menu">{menuOpen ? <X className="h-5 w-5"/> : <Menu className="h-5 w-5"/>}</button>
        </div>
        {menuOpen && <div className="border-t border-slate-200 bg-white px-5 py-4 md:hidden"><div className="flex flex-col gap-4 text-sm"><a onClick={() => setMenuOpen(false)} href="#features">Features</a><a onClick={() => setMenuOpen(false)} href="#workflow">How it works</a><button onClick={openSignIn} className="rounded-lg bg-blue-600 px-4 py-3 text-left font-semibold text-white">Sign in to workspace <ArrowRight className="ml-2 inline h-4 w-4"/></button></div></div>}
      </header>

      <main>
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:py-28">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700"><span className="h-2 w-2 rounded-full bg-blue-600"/> Facebook content team workspace</div>
              <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight text-[#172554] sm:text-5xl lg:text-6xl">Create better content. <span className="text-blue-600">Track every result.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-600">INSPIRE FACEBOOK brings your team's daily activity reports, proof of work, performance targets and admin reviews together in one organised workspace.</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <button onClick={openSignIn} className="rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">Sign in to workspace <ArrowRight className="ml-2 inline h-4 w-4"/></button>
                <a href="/admin" className="rounded-xl border border-blue-200 bg-white px-6 py-3.5 text-center text-sm font-bold text-blue-700 hover:bg-blue-50">Open Admin Panel</a>
                <a href="#features" className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-center text-sm font-bold text-slate-700 hover:border-blue-200 hover:text-blue-700">Explore features <ChevronRight className="ml-1 inline h-4 w-4"/></a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-500"><span><CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-600"/>Admin & member roles</span><span><CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-600"/>Daily report history</span><span><CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-600"/>Secure team access</span></div>
            </div>
            <div className="relative">
              <div className="absolute -inset-5 rounded-[2rem] bg-blue-100/70 blur-2xl"/>
              <div className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/10">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><p className="text-xs font-semibold text-slate-400">TEAM OVERVIEW</p><p className="mt-1 text-lg font-extrabold text-[#172554]">Performance snapshot</p></div><span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">Workspace</span></div>
                <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Daily reports</p><p className="mt-2 text-3xl font-black text-[#172554]">Reports</p><p className="mt-1 text-xs text-slate-500">Submit & review work</p></div><div className="rounded-xl bg-blue-50 p-4"><p className="text-xs text-blue-700">Team targets</p><p className="mt-2 text-3xl font-black text-blue-800">Goals</p><p className="mt-1 text-xs text-blue-700">Track daily progress</p></div></div>
                <div className="mt-4 rounded-xl border border-slate-100 p-4"><div className="mb-4 flex items-center justify-between"><p className="text-sm font-bold text-slate-800">Team workflow</p><span className="text-xs text-slate-400">Overview</span></div>{['Create content & complete tasks','Submit daily report with proof','Admin reviews and shares feedback'].map((item,i)=><div key={item} className="mb-3 flex items-center gap-3 last:mb-0"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{i+1}</span><span className="text-sm text-slate-600">{item}</span><CheckCircle2 className="ml-auto h-4 w-4 text-emerald-500"/></div>)}</div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-600">One connected workspace</p><h2 className="mt-3 text-3xl font-black tracking-tight text-[#172554] sm:text-4xl">Everything your content team needs</h2><p className="mt-4 text-sm leading-7 text-slate-500">A clear workflow for members and complete visibility for administrators.</p></div><div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{features.map(({icon:Icon,title,text})=><article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Icon className="h-5 w-5"/></span><h3 className="mt-5 text-base font-bold text-[#172554]">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{text}</p></article>)}</div></section>

        <section id="workflow" className="bg-[#172554] px-5 py-16 text-white"><div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 md:flex-row md:items-center lg:px-3"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-300">Get started</p><h2 className="mt-3 text-3xl font-black">Your team's work, all in one place.</h2><p className="mt-3 max-w-xl text-sm leading-7 text-blue-100/80">Workspace access is private. Sign in with an account created by your administrator.</p></div><button onClick={openSignIn} className="shrink-0 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#172554] hover:bg-blue-50">Open workspace <ArrowRight className="ml-2 inline h-4 w-4"/></button></div></section>
      </main>
      <footer className="border-t border-slate-200 bg-white px-5 py-7"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 text-xs text-slate-500 sm:flex-row lg:px-3"><span className="font-bold text-[#172554]">INSPIRE FACEBOOK</span><span className="flex items-center gap-4"><a href="/team" className="hover:text-blue-700">Team Sign In</a><a href="/admin" className="hover:text-blue-700">Admin Portal</a><span>Private team workspace · Create • Track • Grow</span></span></div></footer>
    </div>
  );
}
