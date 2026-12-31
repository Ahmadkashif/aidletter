import { addOffer, NewOffer } from "@/product/students";
import { api } from "@/server/api";

export const POST = api(async ({ ws, body }) => ({ offer: addOffer(ws, await body(NewOffer)) }));
