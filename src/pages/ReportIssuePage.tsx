import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  NEIGHBORHOODS,
  validateReportDraft,
} from '../utils/civicLogic';
import type { IssueCategory, IssuePriority, IssueReport, ReportDraft } from '../types/civic';
import { LeafletMap } from '../components/LeafletMap';
import { MagneticButton } from '../components/MagneticButton';
import { Footer } from '../components/Footer';

const SAMPLE_PRESET_PHOTOS = [
  {
    label: 'Asphalt Pothole',
    url: '/src/assets/images/issue_road_pothole_1796309322205.jpg',
  },
  {
    label: 'Broken Streetlight',
    url: '/src/assets/images/issue_broken_streetlight_1796309322785.jpg',
  },
  {
    label: 'Water Main Leak',
    url: '/src/assets/images/issue_water_leakage_1796309322762.jpg',
  },
];

export function ReportIssuePage() {
  const { user, demoLogin } = useAuth();
  const { issues, createIssue, navigate } = useCivic();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submittedIssue, setSubmittedIssue] = useState<IssueReport | null>(null);
  const [draft, setDraft] = useState<ReportDraft>({
    title: '',
    description: '',
    category: '',
    locationAddress: '',
    neighborhood: user?.neighborhood || 'Northbridge',
    latitude: 47.6095,
    longitude: -122.3335,
    priority: 'Medium',
    images: [],
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ReportDraft, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI assistant states
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<'category' | 'improve' | 'duplicates' | null>(null);
  const [duplicates, setDuplicates] = useState<
    Array<{ id: string; reason: string; similarityLabel: string }>
  >([]);

  const handleNext = (nextStep: 2 | 3) => {
    const check = validateReportDraft(draft, nextStep === 2 ? 1 : 2);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setStep(nextStep);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files)
      .slice(0, 3 - draft.images.length)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setDraft((prev) => ({
              ...prev,
              images: [...prev.images, reader.result as string].slice(0, 3),
            }));
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleAiSuggestCategory = async () => {
    setAiLoading('category');
    setAiStatus(null);
    try {
      const res = await fetch('/api/ai/suggest-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: draft.title, description: draft.description }),
      });
      const data = (await res.json()) as {
        category?: IssueCategory;
        suggestedPriority?: IssuePriority;
        confidenceReason?: string;
        error?: string;
      };
      if (!res.ok || !data.category) {
        throw new Error(data.error || 'AI classification failed.');
      }
      setDraft((prev) => ({
        ...prev,
        category: data.category!,
        priority: data.suggestedPriority ?? prev.priority,
      }));
      setAiStatus(`Suggested ${data.category} (${data.suggestedPriority}): ${data.confidenceReason}`);
    } catch (err) {
      setAiStatus(err instanceof Error ? err.message : 'Unable to classify right now.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleAiImproveDescription = async () => {
    setAiLoading('improve');
    setAiStatus(null);
    try {
      const res = await fetch('/api/ai/improve-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          category: draft.category,
          locationAddress: draft.locationAddress,
        }),
      });
      const data = (await res.json()) as { improvedDescription?: string; error?: string };
      if (!res.ok || !data.improvedDescription) {
        throw new Error(data.error || 'AI refinement failed.');
      }
      setDraft((prev) => ({ ...prev, description: data.improvedDescription! }));
      setAiStatus('Description refined for municipal dispatch clarity.');
    } catch (err) {
      setAiStatus(err instanceof Error ? err.message : 'Unable to refine description.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleAiCheckDuplicates = async () => {
    setAiLoading('duplicates');
    setAiStatus(null);
    try {
      const res = await fetch('/api/ai/detect-duplicates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          category: draft.category,
          locationAddress: draft.locationAddress,
        }),
      });
      const data = (await res.json()) as {
        potentialDuplicates?: Array<{ id: string; reason: string; similarityLabel: string }>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Duplicate check failed.');
      }
      const list = data.potentialDuplicates ?? [];
      setDuplicates(list);
      setAiStatus(
        list.length > 0
          ? `Found ${list.length} similar active report(s). Review before submitting.`
          : 'No active duplicate reports matched your draft.'
      );
    } catch (err) {
      setAiStatus(err instanceof Error ? err.message : 'Unable to check duplicates.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateReportDraft(draft);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      if (!user) {
        await demoLogin('citizen');
      }
      const created = await createIssue(draft);
      setSubmittedIssue(created);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedIssue) {
    return (
      <div className="min-h-screen bg-[#101310] text-[#F1F3ED] flex flex-col">
        <main className="flex-1 max-w-[780px] w-full mx-auto px-4 sm:px-6 py-16">
          <div className="bg-[#191E19] border border-[#A8F36B]/40 rounded-lg p-8 sm:p-10 space-y-6">
            <div className="w-12 h-12 rounded-md bg-[#A8F36B] text-[#101310] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs text-[#A8F36B]">
                Issue Logged · {submittedIssue.id}
              </p>
              <h1 className="font-display text-3xl font-bold text-[#F1F3ED]">
                Report Submitted to Municipal Ledger
              </h1>
              <p className="text-sm text-[#929B91] leading-relaxed">
                Your submission has been routed to{' '}
                <strong className="text-[#F1F3ED]">{submittedIssue.assignedDepartment}</strong>.
                Save your tracking ID to monitor crew assignment and repair milestones.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.09] text-xs font-mono">
              <div>
                <span className="text-[#929B91] block">Ticket ID</span>
                <span className="text-[#A8F36B] text-sm font-semibold">{submittedIssue.id}</span>
              </div>
              <div>
                <span className="text-[#929B91] block">Category</span>
                <span className="text-[#F1F3ED] text-sm">{submittedIssue.category}</span>
              </div>
              <div>
                <span className="text-[#929B91] block">Location</span>
                <span className="text-[#F1F3ED] text-sm">{submittedIssue.locationAddress}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <MagneticButton
                variant="primary"
                onClick={() => navigate(`/issues/${submittedIssue.id}`)}
              >
                <span>Track Issue Details</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={() => navigate('/citizen')}>
                <span>Open Citizen Dashboard</span>
              </MagneticButton>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#101310] text-[#F1F3ED] flex flex-col">
      <main className="flex-1 max-w-[1040px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.09] pb-6">
          <div>
            <p className="font-mono text-xs text-[#A8F36B] mb-2">Citizen Intake Workflow</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F1F3ED]">
              Report an Infrastructure Issue
            </h1>
          </div>

          {!user && (
            <div className="bg-[#191E19] border border-white/[0.09] rounded-md px-4 py-2.5 flex items-center gap-3 text-xs">
              <span className="text-[#929B91]">Guest mode:</span>
              <button
                type="button"
                onClick={() => demoLogin('citizen')}
                className="text-[#A8F36B] font-medium hover:underline whitespace-nowrap"
              >
                Sign in as Demo Citizen
              </button>
              <span className="text-white/20">/</span>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-[#F1F3ED] hover:underline whitespace-nowrap"
              >
                Account Login
              </button>
            </div>
          )}
        </div>

        {/* Step Progress Indicator */}
        <nav aria-label="Report progress" className="grid grid-cols-3 gap-3">
          {[
            { num: 1 as const, label: '01. Details & AI Triage' },
            { num: 2 as const, label: '02. Map Pin & Photos' },
            { num: 3 as const, label: '03. Priority & Submit' },
          ].map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num < step) setStep(item.num);
                }}
                className={`text-left px-4 py-3 rounded-md border transition-colors ${
                  active
                    ? 'bg-[#202820] border-[#A8F36B] text-[#F1F3ED]'
                    : completed
                      ? 'bg-[#191E19] border-[#A8F36B]/40 text-[#A8F36B]'
                      : 'bg-[#191E19] border-white/[0.09] text-[#929B91]'
                }`}
              >
                <span className="font-mono text-xs block">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 sm:p-8 space-y-6">
              <div>
                <label
                  htmlFor="issue-title"
                  className="block text-sm font-medium text-[#F1F3ED] mb-2"
                >
                  Issue Title
                </label>
                <input
                  id="issue-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Deep pothole near crosswalk on 4th Ave"
                  className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-4 py-3 text-sm text-[#F1F3ED] placeholder:text-[#929B91] focus:outline-none focus:border-[#A8F36B]"
                />
                {errors.title && <p className="mt-1.5 text-xs text-rose-400">{errors.title}</p>}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="issue-description"
                    className="block text-sm font-medium text-[#F1F3ED]"
                  >
                    Detailed Description
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAiSuggestCategory}
                      disabled={aiLoading !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#202820] border border-[#A8F36B]/35 text-xs font-medium text-[#A8F36B] hover:border-[#A8F36B] disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{aiLoading === 'category' ? 'Classifying...' : 'AI Suggest Category'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAiImproveDescription}
                      disabled={aiLoading !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#202820] border border-white/15 text-xs font-medium text-[#F1F3ED] hover:border-[#A8F36B]/60 disabled:opacity-50"
                    >
                      <span>{aiLoading === 'improve' ? 'Refining...' : 'AI Improve Clarity'}</span>
                    </button>
                  </div>
                </div>
                <textarea
                  id="issue-description"
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Describe the hazard, visibility impact, approximate size, or safety risk..."
                  className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-4 py-3 text-sm text-[#F1F3ED] placeholder:text-[#929B91] focus:outline-none focus:border-[#A8F36B]"
                />
                {errors.description && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.description}</p>
                )}
              </div>

              {aiStatus && (
                <div className="p-3.5 rounded-md bg-[#101310] border border-[#A8F36B]/30 text-xs text-[#D7DCD3] font-mono">
                  {aiStatus}
                </div>
              )}

              <div>
                <span className="block text-sm font-medium text-[#F1F3ED] mb-2.5">
                  Infrastructure Category
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ISSUE_CATEGORIES.map((cat) => {
                    const selected = draft.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setDraft({ ...draft, category: cat })}
                        className={`px-3.5 py-3 rounded-md border text-left text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#A8F36B] text-[#101310] border-[#A8F36B] font-semibold'
                            : 'bg-[#101310] text-[#F1F3ED] border-white/[0.1] hover:border-[#A8F36B]/50'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                {errors.category && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.category}</p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between gap-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handleAiCheckDuplicates}
                  disabled={aiLoading !== null || (!draft.title && !draft.description)}
                  className="text-xs font-mono text-[#929B91] hover:text-[#A8F36B] disabled:opacity-40"
                >
                  {aiLoading === 'duplicates' ? 'Scanning ledger...' : 'Check for Duplicate Reports'}
                </button>
                <MagneticButton type="button" variant="primary" onClick={() => handleNext(2)}>
                  <span>Continue to Location</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </MagneticButton>
              </div>

              {duplicates.length > 0 && (
                <div className="p-4 rounded-md bg-[#101310] border border-amber-400/35 space-y-2.5">
                  <p className="text-xs font-mono text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Similar Active Reports Detected</span>
                  </p>
                  {duplicates.map((dup) => (
                    <div
                      key={dup.id}
                      className="flex items-center justify-between gap-3 text-xs border-t border-white/[0.07] pt-2"
                    >
                      <div>
                        <span className="font-mono text-[#A8F36B]">{dup.id}</span> ·{' '}
                        <span className="text-[#F1F3ED]">{dup.similarityLabel}</span>
                        <p className="text-[#929B91] mt-0.5">{dup.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/issues/${dup.id}`)}
                        className="text-[#A8F36B] hover:underline shrink-0"
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="issue-address"
                    className="block text-sm font-medium text-[#F1F3ED] mb-2"
                  >
                    Street Address or Cross-Street
                  </label>
                  <input
                    id="issue-address"
                    type="text"
                    value={draft.locationAddress}
                    onChange={(e) => setDraft({ ...draft, locationAddress: e.target.value })}
                    placeholder="e.g. 412 Harrow Ave & 4th St"
                    className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-4 py-2.5 text-sm text-[#F1F3ED] placeholder:text-[#929B91] focus:outline-none focus:border-[#A8F36B]"
                  />
                  {errors.locationAddress && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.locationAddress}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="issue-neighborhood"
                    className="block text-sm font-medium text-[#F1F3ED] mb-2"
                  >
                    Neighborhood
                  </label>
                  <select
                    id="issue-neighborhood"
                    value={draft.neighborhood}
                    onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })}
                    className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-4 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
                  >
                    {NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F1F3ED] inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
                    <span>Click on the map to pinpoint coordinates</span>
                  </span>
                  {draft.latitude !== null && draft.longitude !== null && (
                    <span className="font-mono text-xs text-[#A8F36B]">
                      {draft.latitude.toFixed(5)}, {draft.longitude.toFixed(5)}
                    </span>
                  )}
                </div>
                <LeafletMap
                  issues={issues}
                  pickerMode
                  pickedCoords={
                    draft.latitude !== null && draft.longitude !== null
                      ? { lat: draft.latitude, lng: draft.longitude }
                      : null
                  }
                  onPickCoords={({ lat, lng }) =>
                    setDraft((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                  heightClass="h-[320px]"
                />
                {errors.latitude && (
                  <p className="text-xs text-rose-400">{errors.latitude}</p>
                )}
              </div>

              {/* Photo Upload & Sample Evidence */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F1F3ED]">
                    Field Photographs (up to 3)
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#929B91]">Quick attach:</span>
                    {SAMPLE_PRESET_PHOTOS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            images: prev.images.includes(preset.url)
                              ? prev.images
                              : [...prev.images, preset.url].slice(0, 3),
                          }))
                        }
                        className="px-2 py-1 rounded bg-[#101310] border border-white/10 text-[#929B91] hover:text-[#A8F36B]"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label
                  htmlFor="photo-upload-input"
                  className="flex flex-col items-center justify-center p-6 rounded-md border border-dashed border-white/20 bg-[#101310] hover:border-[#A8F36B]/60 transition-colors cursor-pointer"
                >
                  <Upload className="w-5 h-5 text-[#A8F36B] mb-2" aria-hidden="true" />
                  <span className="text-sm text-[#F1F3ED]">
                    Upload PNG or JPG site evidence
                  </span>
                  <span className="text-xs text-[#929B91] mt-1">
                    Click to browse files from your device
                  </span>
                  <input
                    id="photo-upload-input"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>

                {draft.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-3">
                    {draft.images.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-[4/3] rounded-md overflow-hidden border border-white/15 bg-[#101310]"
                      >
                        <img
                          src={src}
                          alt={`Uploaded evidence ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 p-1 rounded bg-[#101310]/85 text-[#F1F3ED] hover:text-rose-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 text-sm text-[#929B91] hover:text-[#F1F3ED]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <MagneticButton type="button" variant="primary" onClick={() => handleNext(3)}>
                  <span>Review & Priority</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 sm:p-8 space-y-6">
              <div>
                <span className="block text-sm font-medium text-[#F1F3ED] mb-2.5">
                  Urgency & Priority Level
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {ISSUE_PRIORITIES.map((p) => {
                    const selected = draft.priority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDraft({ ...draft, priority: p })}
                        className={`p-3.5 rounded-md border text-left transition-colors ${
                          selected
                            ? 'bg-[#A8F36B] text-[#101310] border-[#A8F36B] font-semibold'
                            : 'bg-[#101310] text-[#F1F3ED] border-white/[0.1] hover:border-[#A8F36B]/50'
                        }`}
                      >
                        <span className="block text-sm font-display">{p}</span>
                        <span
                          className={`block text-[11px] mt-0.5 ${
                            selected ? 'text-[#101310]/80' : 'text-[#929B91]'
                          }`}
                        >
                          {p === 'Critical'
                            ? 'Immediate safety hazard'
                            : p === 'High'
                              ? 'Major disruption'
                              : p === 'Medium'
                                ? 'Standard repair queue'
                                : 'Routine maintenance'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Final Verification Summary */}
              <div className="bg-[#101310] border border-white/[0.09] rounded-md p-5 space-y-3 text-sm">
                <p className="font-mono text-xs text-[#A8F36B]">Submission Review</p>
                <h2 className="font-display text-lg font-semibold text-[#F1F3ED]">{draft.title}</h2>
                <p className="text-[#929B91] leading-relaxed">{draft.description}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-white/[0.07] font-mono text-xs">
                  <div>
                    <span className="text-[#929B91] block">Category</span>
                    <span className="text-[#F1F3ED]">{draft.category}</span>
                  </div>
                  <div>
                    <span className="text-[#929B91] block">Neighborhood</span>
                    <span className="text-[#F1F3ED]">{draft.neighborhood}</span>
                  </div>
                  <div>
                    <span className="text-[#929B91] block">Location</span>
                    <span className="text-[#F1F3ED]">{draft.locationAddress}</span>
                  </div>
                </div>
              </div>

              {submitError && (
                <div className="p-3 rounded-md bg-rose-950/50 border border-rose-500/30 text-xs text-rose-200">
                  {submitError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 text-sm text-[#929B91] hover:text-[#F1F3ED]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <MagneticButton type="submit" variant="primary" disabled={isSubmitting}>
                  <span>{isSubmitting ? 'Submitting Report...' : 'Submit Official Report'}</span>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>
          )}
        </form>
      </main>
      <Footer />
    </div>
  );
}
