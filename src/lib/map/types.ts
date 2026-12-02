/** A place as shown on the map and in the list (loaded by the server, shown by the components). */
export type MapPlace = {
	id: number;
	name: string;
	lat: number;
	lng: number;
	address: string | null;
	category: { id: number; name: string; icon: string; color: string };
	/** 0 means "to visit". */
	visitCount: number;
	/** Average of the rated visits (1–10 half-stars), or null. */
	averageRating: number | null;
	/** Day of the most recent visit (YYYY-MM-DD), or null. */
	lastVisit: string | null;
};
