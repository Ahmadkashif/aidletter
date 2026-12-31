import { changeOffer, OfferChange, removeOffer } from "@/product/students";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => ({ offer: changeOffer(ws, params.id, await body(OfferChange)) }));
export const DELETE = api(({ ws, params }) => { removeOffer(ws, params.id); return { ok: true }; });
