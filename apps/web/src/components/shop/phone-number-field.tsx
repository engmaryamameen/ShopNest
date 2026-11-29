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

export function PhoneNumberField({ value, onChange, inputClassName }: { value: string; onChange: (value: string) => void; inputClassName: string }) {
  const initial = useRef(partsFromValue(value)).current;
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [national, setNational] = useState(initial.national);
  const [touched, setTouched] = useState(false);
  const lastEmitted = useRef(value);
  const input = useRef<HTMLInputElement>(null);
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

  return <label className="block min-w-0 text-sm font-semibold text-slate-800">
    Phone number
    <span className="mt-2 flex min-w-0 rounded-lg bg-white shadow-[0_0_0_1px_#cbd5e1] transition-[box-shadow] focus-within:shadow-[0_0_0_2px_rgb(102_112_133_/_20%),0_0_0_1px_#667085] hover:shadow-[0_0_0_1px_#94a3b8]">
      <span className="relative shrink-0 border-r border-slate-200">
        <select aria-label="Phone country or region" value={country} onChange={event => updateCountry(event.target.value as CountryCode)} className="h-12 w-[7.25rem] appearance-none rounded-l-lg bg-transparent py-0 pl-3 pr-7 text-sm font-medium text-slate-800 outline-none">
          {countries.map(option => <option key={option.code} value={option.code}>{flag(option.code)} {option.name} (+{option.dialCode})</option>)}
        </select>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-slate-500"><path d="m6 8 4 4 4-4" /></svg>
      </span>
      <input ref={input} required type="tel" inputMode="tel" autoComplete="tel-national" maxLength={30} value={national} onChange={event => updateNumber(event.target.value)} onBlur={() => setTouched(true)} onInvalid={() => setTouched(true)} aria-invalid={(touched && !valid) || undefined} aria-describedby={touched && !valid ? 'checkout-phone-error' : undefined} placeholder="Enter phone number" className={`${inputClassName} mt-0 min-w-0 flex-1 rounded-l-none border-0 shadow-none hover:border-0 focus-visible:border-0 focus-visible:ring-0`} />
    </span>
    {touched && !valid && <span id="checkout-phone-error" role="alert" className="mt-2 block text-xs font-medium text-red-700">Enter a valid number for {countryNames.of(country) ?? country}.</span>}
  </label>;
}
