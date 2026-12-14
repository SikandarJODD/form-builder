import type { Snippet } from 'svelte';
import type { ButtonElementProps } from '../button';
import type { UseClipboard } from '../../../hooks/use-clipboard.svelte';
import type { WithChildren } from 'bits-ui';

export type CopyButtonPropsWithoutHTML = WithChildren<
	Pick<ButtonElementProps, 'size' | 'variant'> & {
		ref?: HTMLButtonElement | null;
		text: string;
		icon?: Snippet<[]>;
		animationDuration?: number;
		onCopy?: (status: UseClipboard['status']) => void;
	}
>;

export type CopyButtonProps = CopyButtonPropsWithoutHTML &
	Omit<ButtonElementProps, 'children' | 'href' | 'ref' | 'size' | 'variant'>;
