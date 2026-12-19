import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { validateProfileForm } from '../../utils/authValidation';

function formatCreatedDate(dateString) {
  if (!dateString) return 'Not available';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

export function getInitialProfileFormValues(profile, user) {
  return {
    fullName: String(
      profile?.full_name ??
        user?.user_metadata?.full_name ??
        user?.user_metadata?.name ??
        ''
    ),
    phone: String(profile?.phone ?? user?.user_metadata?.mobile ?? '').replace(/\D/g, '').slice(0, 10),
  };
}

/**
 * Displays authenticated user information sourced directly from the Supabase
 * public.profiles row (via AuthContext / profileService) and allows inline editing
 * of full_name and phone while keeping email and created_at strictly read-only.
 */
export default function ProfileInfoSection({
  user,
  profile,
  onRefreshProfile,
  onUpdateProfile,
  isRefreshing = false,
  initialEditing = false,
}) {
  const fullName = profile?.full_name || 'Not provided';
  const email = profile?.email || user?.email || 'Not provided';
  const phone = profile?.phone || 'Not provided';
  const createdAt = formatCreatedDate(profile?.created_at || user?.created_at);
  const isProfileRowSynced = Boolean(profile?.id);

  const [isEditing, setIsEditing] = useState(initialEditing);
  const [formValues, setFormValues] = useState(() => getInitialProfileFormValues(profile, user));
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  useEffect(() => {
    if (!isEditing) {
      setFormValues(getInitialProfileFormValues(profile, user));
    }
  }, [profile, user, isEditing]);

  const handleStartEdit = () => {
    setFormValues(getInitialProfileFormValues(profile, user));
    setFieldErrors({});
    setSaveError('');
    setSaveSuccess('');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormValues(getInitialProfileFormValues(profile, user));
    setFieldErrors({});
    setSaveError('');
    setIsEditing(false);
  };

  const handleFieldChange = (field) => (e) => {
    let val = e.target.value;
    if (field === 'phone') {
      val = val.replace(/\D/g, '').slice(0, 10);
    }
    setFormValues((prev) => ({ ...prev, [field]: val }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (saveError) setSaveError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');

    const validation = validateProfileForm(formValues);
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    if (!onUpdateProfile) {
      setSaveError('Profile update handler is unavailable.');
      return;
    }

    setFieldErrors({});
    setIsSaving(true);
    const res = await onUpdateProfile({
      fullName: formValues.fullName,
      phone: formValues.phone,
    });
    setIsSaving(false);

    if (res?.error) {
      setSaveError(res.error);
      return;
    }

    if (res?.profile) {
      setFormValues(getInitialProfileFormValues(res.profile, user));
    }
    setIsEditing(false);
    setSaveSuccess('Profile updated successfully.');
  };

  const readOnlyItems = [
    {
      label: 'Full Name',
      value: fullName,
      icon: User,
      accentClass: 'bg-[#2563EB]/10 text-[#2563EB]',
    },
    {
      label: 'Email Address',
      value: email,
      icon: Mail,
      accentClass: 'bg-[#20C997]/15 text-[#129972]',
    },
    {
      label: 'Phone Number',
      value: phone,
      icon: Phone,
      accentClass: 'bg-[#FF8A24]/15 text-[#D96A0B]',
    },
    {
      label: 'Account Created',
      value: createdAt,
      icon: Calendar,
      accentClass: 'bg-slate-200/70 text-[#101C2C]',
    },
  ];

  const inputClass = (hasError) =>
    `mt-2.5 w-full rounded-xl border bg-white px-3.5 py-2 text-sm font-semibold text-[#101C2C] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 sm:mt-3 sm:text-base ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
        : 'border-slate-300 hover:border-slate-400 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
    }`;

  return (
    <section
      aria-labelledby="profile-info-heading"
      className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:mt-6 sm:rounded-3xl sm:p-6 lg:p-7"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:gap-4 sm:pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h2
              id="profile-info-heading"
              className="font-display text-lg font-bold text-[#101C2C] sm:text-xl"
            >
              Profile Information
            </h2>
            {isProfileRowSynced ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Profiles Table Synced
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Session Active
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:mt-1.5 sm:text-sm">
            Account details retrieved from your authenticated Shipora profile record.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {!isEditing && (
            <button
              type="button"
              onClick={handleStartEdit}
              className="shipora-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#101C2C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#17263B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-[#20C997] sm:h-4 sm:w-4" aria-hidden="true" />
              Edit Profile
            </button>
          )}
          <button
            type="button"
            onClick={onRefreshProfile}
            disabled={isRefreshing || isSaving}
            className="shipora-btn-secondary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#101C2C] hover:border-[#2563EB] hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-60 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isRefreshing ? 'animate-spin text-[#2563EB]' : ''}`}
              aria-hidden="true"
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh Profile'}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{saveSuccess}</span>
          </span>
          <button
            type="button"
            onClick={() => setSaveSuccess('')}
            aria-label="Dismiss success message"
            className="rounded p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium leading-relaxed text-red-800 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{saveError}</span>
        </div>
      )}

      {isEditing ? (
        <form onSubmit={handleSave} noValidate className="mt-4 sm:mt-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {/* Editable: Full Name */}
            <div className="min-w-0 rounded-xl border border-[#2563EB]/30 bg-[#F1F5F9]/75 p-3.5 sm:rounded-2xl sm:p-4 lg:p-5">
              <label
                htmlFor="profile-full-name"
                className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 sm:text-xs"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB] sm:h-9 sm:w-9 sm:rounded-xl">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                Full Name
              </label>
              <input
                id="profile-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                value={formValues.fullName}
                onChange={handleFieldChange('fullName')}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'profile-fullname-error' : undefined}
                className={inputClass(Boolean(fieldErrors.fullName))}
              />
              {fieldErrors.fullName && (
                <p id="profile-fullname-error" className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            {/* Read-only: Email Address */}
            <div className="min-w-0 rounded-xl border border-slate-200/80 bg-[#F1F5F9]/50 p-3.5 sm:rounded-2xl sm:p-4 lg:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#20C997]/15 text-[#129972] sm:h-9 sm:w-9 sm:rounded-xl">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                    Email Address
                  </span>
                </div>
                <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  Read-only
                </span>
              </div>
              <p
                className="mt-3 break-all text-sm font-bold text-slate-600 sm:mt-4 sm:break-words sm:text-base"
                title={email}
              >
                {email}
              </p>
            </div>

            {/* Editable: Phone Number */}
            <div className="min-w-0 rounded-xl border border-[#2563EB]/30 bg-[#F1F5F9]/75 p-3.5 sm:rounded-2xl sm:p-4 lg:p-5">
              <label
                htmlFor="profile-phone"
                className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 sm:text-xs"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF8A24]/15 text-[#D96A0B] sm:h-9 sm:w-9 sm:rounded-xl">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                Phone Number
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                value={formValues.phone}
                onChange={handleFieldChange('phone')}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'profile-phone-error' : undefined}
                className={inputClass(Boolean(fieldErrors.phone))}
              />
              {fieldErrors.phone && (
                <p id="profile-phone-error" className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* Read-only: Account Created */}
            <div className="min-w-0 rounded-xl border border-slate-200/80 bg-[#F1F5F9]/50 p-3.5 sm:rounded-2xl sm:p-4 lg:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200/70 text-[#101C2C] sm:h-9 sm:w-9 sm:rounded-xl">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                    Account Created
                  </span>
                </div>
                <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  Read-only
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-600 sm:mt-4 sm:text-base">
                {createdAt}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:mt-5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSaving}
              className="shipora-btn-secondary inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#101C2C] hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="shipora-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#2563EB]/20 hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101C2C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-75 sm:w-auto cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {readOnlyItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="min-w-0 rounded-xl border border-slate-200/80 bg-[#F1F5F9]/60 p-3.5 sm:rounded-2xl sm:p-4 lg:p-5"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${item.accentClass}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                    {item.label}
                  </span>
                </div>
                <p
                  className="mt-2 break-all text-sm font-bold text-[#101C2C] sm:mt-3.5 sm:break-words sm:text-base"
                  title={item.value}
                >
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {!isProfileRowSynced && (
        <p className="mt-4 text-xs leading-relaxed text-slate-600 sm:mt-5 sm:text-sm">
          Your Supabase Auth session is active, and your{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-[#101C2C]">
            public.profiles
          </code>{' '}
          row will appear automatically once database permissions and sync complete.
        </p>
      )}
    </section>
  );
}
