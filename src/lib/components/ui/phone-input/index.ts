/*
	jsrepo 1.29.1
	Installed from github/ieedan/shadcn-svelte-extras
	31-1-2025
*/

import PhoneInput from './phone-input.svelte';
import type {
	Country,
	CountryCode,
	DetailedValue,
	TelInputOptions
} from 'svelte-tel-input/types';

export type Props = {
	country?: CountryCode | null;
	defaultCountry?: CountryCode | null;
	el?: HTMLInputElement;
	name?: string;
	placeholder?: string;
	disabled?: boolean;
	readonly?: boolean;
	class?: string;
	value?: string;
	valid?: boolean;
	detailedValue?: Partial<DetailedValue> | null;
	options?: TelInputOptions;
	order?: ((a: Country, b: Country) => number) | undefined;
	id?: string;
};

export const defaultOptions: TelInputOptions = {
	spaces: true,
	autoPlaceholder: false
};

export { PhoneInput };
