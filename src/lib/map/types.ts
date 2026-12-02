/** A place as shown on the map (shared by the server, which loads it, and the map component). */
export type MapPlace = {
	id: number;
	name: string;
	lat: number;
	lng: number;
	category: { name: string; icon: string; color: string };
	/** 0 means "to visit". */
	visitCount: number;
};
