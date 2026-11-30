import {
	createContext,
	useContext,
	type CSSProperties,
	type PointerEvent as ReactPointerEvent,
} from 'react';

export interface SheetDragHandle {
	onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
	style: CSSProperties;
}

export const SheetDragContext = createContext<SheetDragHandle | null>(null);

export function useSheetDragHandle(): SheetDragHandle | null {
	return useContext(SheetDragContext);
}
