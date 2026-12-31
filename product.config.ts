/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "aidletter",
  /** Short, lower case. Used for cookies and file names. */
  slug: "aidletter",
  port: 5205,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 10, students: 300, storageMb: 1 } } as Plan,
  plans: [
    { id: "adviser", name: "Adviser", monthly: 29, currency: "USD", stripePriceEnv: "STRIPE_PRICE_ADVISER", limits: { members: 1, students: 60, storageMb: 1 } },
    { id: "program", name: "Program", monthly: 119, currency: "USD", stripePriceEnv: "STRIPE_PRICE_PROGRAM", limits: { members: 10, students: 300, storageMb: 1 } },
    { id: "network", name: "Network", monthly: 349, currency: "USD", stripePriceEnv: "STRIPE_PRICE_NETWORK", limits: { members: 60, students: 1500, storageMb: 1 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
};
