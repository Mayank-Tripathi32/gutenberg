import { privateApis as blockEditorPrivateApis } from '@wordpress/block-editor';
import { useContext, useMemo } from '@wordpress/element';
import { setSetting, setStyle } from '@wordpress/global-styles-engine';
import { GlobalStylesContext } from './context';
import { useStyle, useSetting } from './hooks';
import { unlock } from './lock-unlock';

const { useSettingsForBlockElement, DimensionsPanel: StylesDimensionsPanel } =
	unlock( blockEditorPrivateApis );

const DEFAULT_CONTROLS = {
	contentSize: true,
	wideSize: true,
	padding: true,
	margin: true,
	blockGap: true,
	height: true,
	minHeight: true,
	minWidth: true,
	width: true,
	childLayout: false,
};

export default function DimensionsPanel() {
	const { user, onChange: onChangeGlobalStyles } =
		useContext( GlobalStylesContext );
	const [ style ] = useStyle( '', undefined, 'user', false );
	const [ inheritedStyle ] = useStyle( '', undefined, 'merged', false );
	const [ userLayout ] = useSetting( 'layout', undefined, 'user' );
	const [ rawSettings ] = useSetting( '' );
	const settings = useSettingsForBlockElement( rawSettings );

	// These intermediary objects are needed because the "layout" property is stored
	// in settings rather than styles.
	const inheritedStyleWithLayout = useMemo( () => {
		return {
			...inheritedStyle,
			layout: settings.layout,
		};
	}, [ inheritedStyle, settings.layout ] );

	const styleWithLayout = useMemo( () => {
		return {
			...style,
			layout: userLayout,
		};
	}, [ style, userLayout ] );

	// Styles and layout are written in one change: two separate changes would
	// each start from the same config, and the second would undo the first.
	// Only `settings.layout` is written, so other user settings are kept.
	const onChange = ( newStyle: any ) => {
		const { layout: newLayout, ...updatedStyle } = newStyle;
		let updatedConfig = setStyle( user, '', updatedStyle );

		if ( newLayout !== userLayout ) {
			let layoutToSet = newLayout;

			// Ensure any changes to layout definitions are not persisted.
			if ( layoutToSet?.definitions ) {
				const { definitions, ...layoutWithoutDefinitions } =
					layoutToSet;
				layoutToSet = layoutWithoutDefinitions;
			}

			updatedConfig = setSetting( updatedConfig, 'layout', layoutToSet );
		}

		onChangeGlobalStyles( updatedConfig );
	};

	return (
		<StylesDimensionsPanel
			inheritedValue={ inheritedStyleWithLayout }
			value={ styleWithLayout }
			onChange={ onChange }
			settings={ settings }
			includeLayoutControls
			defaultControls={ DEFAULT_CONTROLS }
		/>
	);
}
