import { describe, expect, it } from 'vitest';
import type { View } from '@wordpress/dataviews';
import { viewToQuery } from '../view-utils';

function viewWithFilter( filter: NonNullable< View[ 'filters' ] >[ number ] ) {
	return { type: 'table', filters: [ filter ] } as View;
}

describe( 'viewToQuery', () => {
	it( 'queries the authors picked with "is any"', () => {
		const query = viewToQuery(
			viewWithFilter( {
				field: 'author',
				operator: 'isAny',
				value: [ 2, 3 ],
			} ),
			'page'
		);
		expect( query.author ).toEqual( [ 2, 3 ] );
		expect( query ).not.toHaveProperty( 'author_exclude' );
	} );

	it( 'excludes the authors picked with "is none of"', () => {
		const query = viewToQuery(
			viewWithFilter( {
				field: 'author',
				operator: 'isNone',
				value: [ 2 ],
			} ),
			'page'
		);
		expect( query.author_exclude ).toEqual( [ 2 ] );
		expect( query ).not.toHaveProperty( 'author' );
	} );

	it( 'queries the modified date of attachments', () => {
		expect(
			viewToQuery(
				viewWithFilter( {
					field: 'modified',
					operator: 'after',
					value: '2026-12-01',
				} ),
				'attachment'
			)
		).toMatchObject( { modified_after: '2026-12-01' } );
		expect(
			viewToQuery(
				viewWithFilter( {
					field: 'modified',
					operator: 'before',
					value: '2026-12-01',
				} ),
				'attachment'
			)
		).toMatchObject( { modified_before: '2026-12-01' } );
	} );
} );
