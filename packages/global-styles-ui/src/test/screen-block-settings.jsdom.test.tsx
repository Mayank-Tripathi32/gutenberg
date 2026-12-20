import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { registerBlockType, unregisterBlockType } from '@wordpress/blocks';
import type { GlobalStylesConfig } from '@wordpress/global-styles-engine';
import { mergeGlobalStyles } from '@wordpress/global-styles-engine';
import { GlobalStylesContext } from '../context';
import ScreenBlock from '../screen-block';

globalThis.wpVitest.mockMatchMedia();

const base = {
	styles: {},
	settings: {
		color: {
			duotone: [],
			palette: {
				theme: [ { slug: 'accent', name: 'Accent', color: '#f00' } ],
			},
		},
		lightbox: { allowEditing: true },
		typography: {
			fontSizes: {
				theme: [ { slug: 'small', name: 'Small', size: '14px' } ],
			},
			textIndent: 'subsequent',
		},
	},
} as GlobalStylesConfig;

function renderScreenBlock( name: string, user: GlobalStylesConfig ) {
	const onChange = vi.fn();
	render(
		<GlobalStylesContext.Provider
			value={ {
				user,
				base,
				merged: mergeGlobalStyles( base, user ),
				onChange,
			} }
		>
			<ScreenBlock name={ name } />
		</GlobalStylesContext.Provider>
	);
	return { onChange };
}

describe( 'ScreenBlock settings', () => {
	beforeAll( () => {
		registerBlockType( 'core/paragraph', {
			apiVersion: 3,
			title: 'Paragraph',
			category: 'text',
			supports: { typography: { textIndent: true } },
			save: () => null,
		} );
	} );

	afterAll( () => {
		unregisterBlockType( 'core/paragraph' );
	} );

	it( 'writes only the lightbox setting to the block', () => {
		const { onChange } = renderScreenBlock( 'core/image', {
			styles: {},
			settings: {},
		} );

		fireEvent.click(
			screen.getByRole( 'checkbox', { name: 'Enlarge on click' } )
		);

		const config = onChange.mock.lastCall?.[ 0 ];
		expect( config.settings ).toEqual( {
			blocks: {
				'core/image': {
					lightbox: { allowEditing: true, enabled: true },
				},
			},
		} );
	} );

	it( 'writes only the text indent setting to the block', () => {
		// Fonts installed with the Font Library are user settings.
		const fontFamilies = {
			custom: [ { slug: 'inter', name: 'Inter', fontFamily: 'Inter' } ],
		};
		const { onChange } = renderScreenBlock( 'core/paragraph', {
			styles: {},
			settings: { typography: { fontFamilies } },
		} as GlobalStylesConfig );

		fireEvent.click(
			screen.getByRole( 'checkbox', { name: 'Indent all paragraphs' } )
		);

		const config = onChange.mock.lastCall?.[ 0 ];
		expect( config.settings ).toEqual( {
			typography: { fontFamilies },
			blocks: {
				'core/paragraph': { typography: { textIndent: 'all' } },
			},
		} );
	} );
} );
