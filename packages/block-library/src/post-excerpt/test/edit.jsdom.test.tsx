import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render } from '@testing-library/react';
import { useEntityProp } from '@wordpress/core-data';
import { useSelect } from '@wordpress/data';
import { create, getTextContent } from '@wordpress/rich-text';
import PostExcerptEdit from '../edit';

const richTextValues = vi.hoisted( () => [] as string[] );

vi.mock(
	import( '@wordpress/block-editor' ),
	async ( importOriginal ) =>
		( {
			...( ( await importOriginal() ) as object ),
			InspectorControls: () => null,
			useBlockProps: ( props?: object ) => ( { ...props } ),
			RichText: ( { identifier, value }: Record< string, unknown > ) => {
				if ( identifier !== 'moreText' ) {
					richTextValues.push( value as string );
				}
				return null;
			},
		} ) as never
);

vi.mock( import( '@wordpress/core-data' ), async ( importOriginal ) => ( {
	...( await importOriginal() ),
	useEntityProp: vi.fn(),
} ) );

vi.mock( import( '@wordpress/data' ), async ( importOriginal ) => ( {
	...( await importOriginal() ),
	useSelect: vi.fn(),
} ) );

vi.mock( import( '../../utils/hooks' ), async ( importOriginal ) => ( {
	...( await importOriginal() ),
	useCanEditEntity: () => true,
	useToolsPanelDropdownMenuProps: () => ( {} ),
} ) );

vi.mock( import( '../../utils/deprecated-text-align-attributes' ), () => ( {
	default: () => {},
} ) );

function getFieldValue( excerpt: { raw: string; rendered: string } ) {
	const field = { ...excerpt, protected: false };
	vi.mocked( useEntityProp ).mockReturnValue( [
		excerpt.raw,
		vi.fn(),
		field,
	] as unknown as ReturnType< typeof useEntityProp > );
	vi.mocked( useSelect ).mockImplementation( ( mapSelect ) =>
		( mapSelect as ( select: unknown ) => unknown )( () => ( {
			getEntityRecord: () => ( { excerpt: field, modified_gmt: '1' } ),
			getPostType: () => ( { supports: { excerpt: true } } ),
			getEntityConfig: () => undefined,
		} ) )
	);
	const props = {
		attributes: { excerptLength: 55, showMoreOnNewLine: true },
		setAttributes: vi.fn(),
		isSelected: false,
		context: { postId: 1, postType: 'post' },
	} as unknown as Parameters< typeof PostExcerptEdit >[ 0 ];
	render( <PostExcerptEdit { ...props } /> );
	return richTextValues.at( -1 )!;
}

describe( 'PostExcerptEdit', () => {
	beforeEach( () => {
		richTextValues.length = 0;
	} );

	test( 'keeps the text of a generated excerpt as text', () => {
		const value = getFieldValue( {
			raw: '',
			rendered:
				'<p>Use the &lt;div&gt; element &amp; &lt;img src=x onerror=alert(1)&gt; here</p>',
		} );

		expect( value ).toBe(
			'Use the &lt;div> element &amp; &lt;img src=x onerror=alert(1)> here'
		);
		expect( getTextContent( create( { html: value } ) ) ).toBe(
			'Use the <div> element & <img src=x onerror=alert(1)> here'
		);
	} );

	test( 'passes a stored excerpt through unchanged', () => {
		expect(
			getFieldValue( {
				raw: 'Stored <em>excerpt</em> &amp; more',
				rendered: '<p>Stored <em>excerpt</em> &amp; more</p>',
			} )
		).toBe( 'Stored <em>excerpt</em> &amp; more' );
	} );
} );
