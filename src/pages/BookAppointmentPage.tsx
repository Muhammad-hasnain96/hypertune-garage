import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { BRANDS } from '../data/brands';
import { SERVICES } from '../data/services';
import { SITE_INFO, getWhatsAppUrl } from '../data/siteInfo';
import { Breadcrumb } from '../components/Breadcrumb';

const YEARS = Array.from({ length: 2026 - 2002 + 1 }, (_, i) => String(2026 - i));
const POWERTRAINS = ['Petrol', 'Hybrid / HEV', 'Electric (EV)', 'Turbo Diesel'];
const TIME_SLOTS = [
  '10:00 AM - 11:30 AM (Morning Slot)',
  '12:00 PM - 01:30 PM (Midday Slot)',
  '02:30 PM - 04:00 PM (Afternoon Slot)',
  '05:00 PM - 06:30 PM (Evening Slot)',
  '07:30 PM - 09:00 PM (Night Slot)',
];

export function BookAppointmentPage() {
  const [searchParams] = useSearchParams();
  const initialBrand = searchParams.get('brand') || BRANDS[0].name;
  const initialServiceSlug = searchParams.get('service') || SERVICES[0].slug;
  const matchedService = SERVICES.find((s) => s.slug === initialServiceSlug) ?? SERVICES[0];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [brandName, setBrandName] = useState(initialBrand);
  const [modelVariant, setModelVariant] = useState('');
  const [modelYear, setModelYear] = useState('2023');
  const [powertrain, setPowertrain] = useState('Petrol');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([matchedService.slug]);

  const [branch] = useState('Islamabad Flagship Hub');
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedServices = useMemo(
    () => SERVICES.filter((s) => selectedSlugs.includes(s.slug)),
    [selectedSlugs]
  );

  const servicesSummary = useMemo(
    () => selectedServices.map((s) => s.title).join(', '),
    [selectedServices]
  );

  const toggleService = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.length > 1 ? prev.filter((item) => item !== slug) : prev;
      }
      return [...prev, slug];
    });
  };

  const resetWizard = () => {
    setSubmittedRef(null);
    setStep(1);
    setModelVariant('');
    setNotes('');
    setSubmitError(null);
  };

  const whatsappMessage = useMemo(() => {
    return [
      `Assalam-o-Alaikum HyperTune Garage! Appointment (${submittedRef || 'New'}):`,
      `• Customer: ${customerName || 'N/A'} (${customerPhone || 'N/A'})`,
      `• Vehicle: ${modelYear} ${brandName}${modelVariant ? ` ${modelVariant}` : ''} (${powertrain})`,
      `• Services: ${servicesSummary}`,
      `• Workshop Location: HyperTune Garage - ${branch}`,
      `• Scheduled Date & Time: ${date} • ${timeSlot}`,
      notes ? `• Notes: ${notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [submittedRef, brandName, modelVariant, modelYear, powertrain, servicesSummary, branch, date, timeSlot, customerName, customerPhone, notes]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: brandName,
          modelVariant,
          modelYear,
          powertrain,
          serviceSlug: selectedSlugs.join(','),
          serviceTitle: servicesSummary,
          branch: `HyperTune Garage - ${branch}`,
          preferredDate: date,
          timeSlot,
          customerName,
          customerPhone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save appointment.');
      }
      setSubmittedRef(data.reference_id);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Network error saving appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-slate-800/90 bg-[#070b12] p-6 sm:p-10 shadow-2xl">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Appointment Confirmed!
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
              Booking Reference:{' '}
              <span className="font-mono font-bold text-cyan-400">{submittedRef}</span>
              {' '}• Saved to Workshop Database
            </p>
          </div>

          {/* Key-Value Summary Table matching official layout */}
          <div className="mt-8 divide-y divide-slate-800/80 rounded-2xl border border-slate-800/90 bg-[#04070e] px-5 sm:px-7">
            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs sm:text-sm text-slate-400">Customer:</span>
              <span className="text-xs sm:text-sm font-bold text-white sm:text-right">
                {customerName} ({customerPhone})
              </span>
            </div>

            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs sm:text-sm text-slate-400">Vehicle:</span>
              <span className="text-xs sm:text-sm font-bold text-white sm:text-right">
                {modelYear} {brandName}
                {modelVariant ? ` ${modelVariant}` : ''} ({powertrain})
              </span>
            </div>

            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs sm:text-sm text-slate-400">Workshop Location:</span>
              <span className="text-xs sm:text-sm font-bold text-white sm:text-right">
                HyperTune Garage - {branch}
              </span>
            </div>

            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs sm:text-sm text-slate-400">Scheduled Date &amp; Time:</span>
              <span className="text-xs sm:text-sm font-bold text-cyan-400 sm:text-right">
                {date} • {timeSlot}
              </span>
            </div>

            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-start sm:justify-between">
              <span className="shrink-0 text-xs sm:text-sm text-slate-400">Services:</span>
              <span className="text-xs sm:text-sm font-bold text-white sm:max-w-[68%] sm:text-right">
                {servicesSummary}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <a
              href={getWhatsAppUrl(whatsappMessage)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Send Confirmation via WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={resetWizard}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3.5 text-xs sm:text-sm font-bold text-white transition-colors hover:border-slate-600 hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Book Another Appointment</span>
            </button>

            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3.5 text-xs sm:text-sm font-bold text-cyan-400 transition-colors hover:bg-cyan-500/20"
            >
              Back to Home Page
            </Link>
          </div>

          <div className="mt-5 text-center">
            <Link
              to="/admin/"
              className="text-xs font-medium text-slate-400 underline decoration-slate-700 underline-offset-4 hover:text-cyan-400"
            >
              Manage this booking in Workshop Admin Portal →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Book Appointment' }]} />

      <div className="rounded-3xl border border-slate-800 bg-[#070b12] p-4 sm:p-10 shadow-2xl">
        <div className="flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              3-Step Workshop Reservation
            </span>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Book Your Bay at HyperTune Garage
            </h1>
          </div>

          <div className="grid w-full grid-cols-3 gap-1.5 text-[11px] font-bold sm:flex sm:w-auto sm:items-center sm:gap-2 sm:text-xs">
            {[
              { num: 1, label: '01. Vehicle' },
              { num: 2, label: '02. Schedule' },
              { num: 3, label: '03. Review' },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num as 1 | 2 | 3)}
                className={`truncate rounded-xl px-2 py-2 text-center transition-colors cursor-pointer sm:px-3 ${
                  step === s.num
                    ? 'bg-cyan-500 text-slate-950'
                    : step > s.num
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-900 text-slate-400 border border-slate-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="mt-8 space-y-6">
            <div>
              <p className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-cyan-400">
                Select Vehicle Manufacturer (28 Brands + Other)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 md:grid-cols-7">
                {BRANDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBrandName(b.name)}
                    className={`truncate rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                      brandName === b.name
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setBrandName('Other')}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    brandName === 'Other'
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  Other
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="model-variant" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Model / Variant
                </label>
                <input
                  id="model-variant"
                  name="modelVariant"
                  type="text"
                  value={modelVariant}
                  onChange={(e) => setModelVariant(e.target.value)}
                  placeholder="e.g. Civic RS, H6 HEV, 530i"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="model-year" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Model Year
                </label>
                <select
                  id="model-year"
                  name="modelYear"
                  value={modelYear}
                  onChange={(e) => setModelYear(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="powertrain" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Engine / Powertrain
                </label>
                <select
                  id="powertrain"
                  name="powertrain"
                  value={powertrain}
                  onChange={(e) => setPowertrain(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                >
                  {POWERTRAINS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Select Services (One or Multiple)
                </p>
                <span className="text-xs text-slate-400">
                  {selectedSlugs.length} selected
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {SERVICES.map((s) => {
                  const isSelected = selectedSlugs.includes(s.slug);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleService(s.slug)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold">{s.title}</p>
                        <p className="mt-0.5 text-[11px] text-cyan-400">{s.priceRange}</p>
                      </div>
                      {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 sm:w-auto cursor-pointer"
              >
                <span>Next: Branch &amp; Schedule</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="mt-8 space-y-6">
            <div>
              <p className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-cyan-400">
                Select Workshop Branch
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-cyan-400 bg-cyan-500/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <MapPin className="h-4 w-4 text-cyan-400" />
                      Islamabad Flagship Hub
                    </span>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                      OPEN
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">{SITE_INFO.islamabadAddress}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{SITE_INFO.hours} ({SITE_INFO.offDay})</p>
                </div>

                <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-4 opacity-70">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-300">Rawalpindi Hub</span>
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                      COMING SOON
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">{SITE_INFO.rawalpindiAddress}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="preferred-date" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Preferred Date (Sat – Thu)
                </label>
                <input
                  id="preferred-date"
                  name="preferredDate"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <p className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Preferred Arrival Slot
                </p>
                <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold sm:text-center cursor-pointer ${
                        timeSlot === slot
                          ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:border-slate-600 sm:w-auto cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 sm:w-auto cursor-pointer"
              >
                <span>Next: Contact &amp; Review</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <form onSubmit={handleConfirm} className="mt-8 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="customer-name" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Full Name *
                </label>
                <input
                  id="customer-name"
                  name="customerName"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="customer-phone" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  id="customer-phone"
                  name="customerPhone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+923XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="booking-notes" className="mb-1.5 block text-xs font-semibold text-slate-300">
                Symptoms or Special Requests (Optional)
              </label>
              <textarea
                id="booking-notes"
                name="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe any warning lights, noises, or specific PPF/detailing requests..."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="divide-y divide-slate-800/80 rounded-2xl border border-slate-800 bg-[#04070e] px-5">
              <div className="flex justify-between py-3 text-xs">
                <span className="text-slate-400">Vehicle:</span>
                <span className="font-bold text-white">
                  {modelYear} {brandName}{modelVariant ? ` ${modelVariant}` : ''} ({powertrain})
                </span>
              </div>
              <div className="flex justify-between py-3 text-xs">
                <span className="text-slate-400">Workshop Location:</span>
                <span className="font-bold text-white">HyperTune Garage - {branch}</span>
              </div>
              <div className="flex justify-between py-3 text-xs">
                <span className="text-slate-400">Scheduled Date &amp; Time:</span>
                <span className="font-bold text-cyan-400">{date} • {timeSlot}</span>
              </div>
              <div className="flex justify-between gap-4 py-3 text-xs">
                <span className="shrink-0 text-slate-400">Services:</span>
                <span className="text-right font-bold text-white">{servicesSummary}</span>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                {submitError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:border-slate-600 sm:w-auto cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400 disabled:opacity-60 sm:w-auto cursor-pointer"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
                <span>{submitting ? 'Saving Appointment...' : 'Confirm Appointment'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
