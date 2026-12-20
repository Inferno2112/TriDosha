import { useContext } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  Utensils,
  ClipboardPlus,
} from 'lucide-react';
import Brand from '../components/Brand';
import { AuthContext } from '../utils/auth';
const steps = [
  [
    ClipboardPlus,
    'Check your symptoms',
    'Answer a few questions about how you feel and when to contact a doctor.',
    'assessment',
  ],
  [
    Utensils,
    'Plan your meals',
    'Build a week of meals around foods you enjoy and ingredients you avoid.',
    'meals',
  ],
  [
    ChartNoAxesCombined,
    'See what changes',
    'Track symptoms over time and keep your health reports in one place.',
    'dashboard',
  ],
  [
    BookOpen,
    'Read the source',
    'Ask about Ayurveda in English, Hindi or Hinglish and open the Sanskrit passages.',
    'chat',
  ],
];
export default function Home() {
  const { user } = useContext(AuthContext);
  return (
    <div className="min-h-screen bg-[#faf9f2] text-[#193f33]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-5 sm:px-9">
        <Brand />
        <nav className="hidden gap-10 text-sm font-medium md:flex">
          <a href="#tools">How it works</a>
          <a href="#library">Charaka Samhita</a>
        </nav>
        <div className="flex items-center gap-4 text-sm font-semibold">
          {!user && <Link to="/login">Log in</Link>}
          <Link to={user ? '/dashboard' : '/signup'} className="td-btn">
            {user ? 'Dashboard' : 'Sign up'}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 pb-14 sm:px-9">
        <section className="grid items-center gap-9 py-8 lg:grid-cols-[1.02fr_1fr] lg:gap-16 lg:py-12">
          <div>
            <p className="td-kicker">Your daily Ayurveda journal</p>
            <h1 className="mt-6 font-serif text-[clamp(3.25rem,6.35vw,5.8rem)] leading-[1.02] tracking-[-.05em]">
              Know your body.
              <br />
              <em className="text-[#567b46]">Find your routine.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#4c6158]">
              Keep a record of how you feel, plan meals for the week and explore what the Charaka
              Samhita says about everyday habits.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link className="td-btn px-6! py-4!" to={user ? '/assessment' : '/signup'}>
                {user ? 'Start a check-in' : 'Create your journal'} <ArrowRight size={18} />
              </Link>
              <a href="#tools" className="font-semibold underline underline-offset-4">
                See how it works
              </a>
            </div>
            <p className="mt-5 text-sm text-[#5b695f]">
              For wellness and learning. Consult a doctor for medical advice.
            </p>
          </div>
          <img
            src="/valley.svg"
            alt="A person meditating by a mountain lake at sunrise"
            className="mx-auto aspect-[1.04] w-full rounded-[44%_44%_28px_28px] object-cover"
            width="720"
            height="760"
          />
        </section>
        <section id="tools" className="mt-10 border-t border-[#d6dccd] py-10">
          <h2 className="font-serif text-4xl tracking-tight">What would you like to do today?</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([Icon, title, copy, path]) => (
              <Link
                key={path}
                to={user ? '/' + path : '/signup'}
                state={{ next: '/' + path }}
                className="td-card group hover:border-emerald-600"
              >
                <div className="flex justify-between">
                  <Icon className="text-[#547644]" />
                  <ArrowUpRight className="opacity-50 group-hover:opacity-100" />
                </div>
                <h3 className="mt-6 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </Link>
            ))}
          </div>
        </section>
        <section id="library" className="rounded-3xl bg-[#163f32] p-8 text-white sm:p-12">
          <p className="td-kicker text-[#d9eaa6]!">Eight sections · 120 chapters</p>
          <h2 className="mt-4 font-serif text-4xl">Explore the Charaka Samhita</h2>
          <p className="mt-3 max-w-xl text-emerald-50">
            Start with a question like “What does Charaka say about sleep?” Compare the AI
            explanation with the linked Sanskrit text. Interpretations can contain errors.
          </p>
          <Link
            className="mt-6 inline-block font-semibold underline underline-offset-4"
            to={user ? '/chat' : '/signup'}
            state={{ next: '/chat' }}
          >
            Ask a question →
          </Link>
        </section>
      </main>
    </div>
  );
}
