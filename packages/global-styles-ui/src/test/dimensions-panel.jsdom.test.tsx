import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from '@wordpress/element';
import type { GlobalStylesConfig } from '@wordpress/global-styles-engine';
import { mergeGlobalStyles } from '@wordpress/global-styles-engine';
import { GlobalStylesContext } from '../context';
import DimensionsPanel from '../dimensions-panel';

globalThis.wpVitest.mockMatchMedia();

const base: GlobalStylesConfig = {
	styles: {},
	settings: {
		appearanceTools: true,
		layout: { contentSize: '620px', wideSize: '1000px' },
		spacing: { units: [ 'px' ] },
	},
} as GlobalStylesConfig;

function renderPanel( initialUser: GlobalStylesConfig ) {
	const onChange = vi.fn();
	function Provider() {
		const [ user, setUser ] = useState( initialUser );
		return (
			<GlobalStylesContext.Provider
				value={ {
					user,
					base,
					merged: mergeGlobalStyles( base, user ),
					onChange: ( config: GlobalStylesConfig ) => {
						onChange( config );
						setUser( config );
					},
				} }
			>
				<DimensionsPanel />
			</GlobalStylesContext.Provider>
		);
	}
	render( <Provider /> );
	return { onChange };
}

describe( 'DimensionsPanel', () => {
	it( 'keeps the block settings when the content width changes', () => {
		const { onChange } = renderPanel( {
			styles: {},
			settings: {
				blocks: {
					'core/image': { lightbox: { enabled: true } },
				},
			},
		} as GlobalStylesConfig );

		fireEvent.change(
			screen.getAllByRole( 'spinbutton', { name: 'Content width' } )[ 0 ],
			{ target: { value: '700' } }
		);

		const config = onChange.mock.lastCall?.[ 0 ];
		expect( config.settings.layout.contentSize ).toBe( '700px' );
		expect( config.settings.blocks ).toEqual( {
			'core/image': { lightbox: { enabled: true } },
		} );
	} );

	it( 'resets the spacing and the layout together', async () => {
		const { onChange } = renderPanel( {
			styles: { spacing: { padding: '50px' } },
			settings: { layout: { contentSize: '700px' } },
		} );

		fireEvent.click(
			screen.getByRole( 'button', { name: 'Dimensions options' } )
		);
		fireEvent.click(
			await screen.findByRole( 'menuitem', { name: 'Reset all' } )
		);

		await waitFor( () => expect( onChange ).toHaveBeenCalled() );
		const config = onChange.mock.lastCall?.[ 0 ];
		expect( config.styles.spacing?.padding ).toBeUndefined();
		expect( config.settings.layout?.contentSize ).toBeUndefined();
	} );
} );
