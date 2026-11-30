'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';
import { AdminSelect } from '@/components/ui/admin-form';

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = getCountries()
  .map(code => ({ code, name: countryNames.of(code) ?? code, dialCode: getCountryCallingCode(code) }))
  .sort((left, right) => left.name.localeCompare(right.name));

function flag(code: CountryCode) {
  return String.fromCodePoint(...code.split('').map(letter => 127397 + letter.charCodeAt(0)));
}

function partsFromValue(value: string) {
  const parsed = parsePhoneNumberFromString(value);
  return {
    country: parsed?.country ?? 'PK' as CountryCode,
    national: parsed?.formatNational() ?? '',
  };
}

export function PhoneNumberField({ value, onChange, inputClassName, className = '' }: { value: string; onChange: (value: string) => void; inputClassName: string; className?: string }) {
  const initial = useRef(partsFromValue(value)).current;
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [national, setNational] = useState(initial.national);
  const [touched, setTouched] = useState(false);
  const lastEmitted = useRef(value);
  const input = useRef<HTMLInputElement>(null);
  const empty = !national.trim();
  const valid = value ? isValidPhoneNumber(value) : false;

  useEffect(() => {
    if (value === lastEmitted.current) return;
    const next = partsFromValue(value);
    setCountry(next.country);
    setNational(next.national);
    lastEmitted.current = value;
  }, [value]);

  useEffect(() => {
    input.current?.setCustomValidity(value && !valid ? 'Enter a valid phone number for the selected country.' : '');
  }, [valid, value]);

  function emit(nextNational: string, nextCountry: CountryCode) {
    const parsed = parsePhoneNumberFromString(nextNational, nextCountry);
    const digits = nextNational.replace(/\D/g, '');
    const nextValue = parsed?.number ?? (digits ? `+${getCountryCallingCode(nextCountry)}${digits}` : '');
    lastEmitted.current = nextValue;
    onChange(nextValue);
  }

  function updateNumber(raw: string) {
    const formatted = new AsYouType(country).input(raw.replace(/[^\d]/g, ''));
    setNational(formatted);
    emit(formatted, country);
  }

  function updateCountry(nextCountry: CountryCode) {
    setCountry(nextCountry);
    const digits = national.replace(/\D/g, '');
    const formatted = new AsYouType(nextCountry).input(digits);
    setNational(formatted);
    emit(formatted, nextCountry);
  }

  return <div className={`block min-w-0 text-sm font-semibold text-slate-800 ${className}`}>
    <label htmlFor="checkout-phone">Phone number</label>
    <div className="mt-2 flex min-w-0 rounded-lg border border-slate-300 bg-white transition-[border-color,box-shadow] hover:border-slate-400 focus-within:border-[#667085] focus-within:ring-2 focus-within:ring-[#667085]/20">
      <div className="w-40 shrink-0 border-r border-slate-200">
        <label htmlFor="checkout-phone-country" className="sr-only">Phone country or region</label>
        <AdminSelect
          id="checkout-phone-country"
          value={country}
          options={countries.map(option => ({ value: option.code, label: `${flag(option.code)} ${option.name} (+${option.dialCode})` }))}
          onChange={value => updateCountry(value as CountryCode)}
          searchable
          className="h-12 rounded-r-none border-0 bg-transparent px-3 shadow-none focus-visible:border-0 focus-visible:ring-0"
          menuClassName="w-80 max-w-[calc(100vw-2rem)]"
        />
      </div>
      <input id="checkout-phone" ref={input} required type="tel" inputMode="tel" autoComplete="tel-national" maxLength={30} value={national} onChange={event => updateNumber(event.target.value)} onBlur={() => setTouched(true)} onInvalid={() => setTouched(true)} aria-invalid={(touched && !valid) || undefined} aria-describedby={touched && !valid ? 'checkout-phone-error' : undefined} placeholder="Mobile number" className={`${inputClassName} !mt-0 min-w-0 flex-1 !rounded-l-none !border-0 !bg-transparent !shadow-none hover:!border-0 focus-visible:!border-0 focus-visible:!ring-0`} />
    </div>
    {touched && !valid && <span id="checkout-phone-error" role="alert" className="mt-2 block text-xs font-medium text-red-700">{empty ? 'Phone number is required.' : `Enter a valid number for ${countryNames.of(country) ?? country}.`}</span>}
  </div>;
}
