import { useState } from 'react';
import { CheckCircle2, Clock, Loader2, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { SITE_INFO, getWhatsAppUrl } from '../data/siteInfo';
import { Breadcrumb } from '../components/Breadcrumb';

export function ContactPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit inquiry.');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error submitting inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Contact Us' }]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Get In Touch
            </span>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
              Contact HyperTune Garage
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Call, WhatsApp, or visit our Sector O-9 Islamabad workshop for estimates, diagnostics, or PPF consultations.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#070b12] p-6 text-sm">
            <a href={SITE_INFO.phoneHref} className="flex items-center gap-3 text-slate-200 hover:text-cyan-400">
              <Phone className="h-5 w-5 text-cyan-400" />
              <span>{SITE_INFO.phoneDisplay}</span>
            </a>
            <a href={`mailto:${SITE_INFO.email}`} className="flex items-center gap-3 text-slate-200 hover:text-cyan-400">
              <Mail className="h-5 w-5 text-cyan-400" />
              <span>{SITE_INFO.email}</span>
            </a>
            <div className="flex items-start gap-3 text-slate-300">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
              <span>{SITE_INFO.islamabadAddress}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-300">
              <Clock className="h-5 w-5 text-cyan-400" />
              <span>{SITE_INFO.hours} ({SITE_INFO.offDay})</span>
            </div>
          </div>

          <a
            href={getWhatsAppUrl('Assalam-o-Alaikum HyperTune Garage, I have a question about my vehicle.')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat Directly on WhatsApp</span>
          </a>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-8 lg:col-span-7">
          {sent ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <h2 className="mt-4 font-display text-2xl font-bold text-white">Inquiry Saved!</h2>
              <p className="mt-2 text-sm text-slate-300">
                Thank you, {name}. Our service advisor will reach out to {phone} shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setName('');
                  setPhone('');
                  setMessage('');
                }}
                className="mt-6 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:border-cyan-500 cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-xl font-bold text-white">Send Us a Message</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-slate-300">Name *</label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-semibold text-slate-300">Phone / WhatsApp *</label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX XXXXXXX"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-slate-300">Vehicle &amp; Message *</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us your car model, year, and what service or repair you need..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
