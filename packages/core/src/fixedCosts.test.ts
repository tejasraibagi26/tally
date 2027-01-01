import { describe, expect, it } from "vitest";
import { isFixedCost } from "./fixedCosts";

const system = (slug: string) => isFixedCost({ slug, name: "Renamed", custom: false });
const own = (name: string, parentSlug?: string) => isFixedCost({ slug: "x", name, custom: true, parentSlug });

describe("isFixedCost", () => {
  it("covers housing, utilities, loans, health, insurance and tax, whatever they're renamed to", () => {
    for (const s of ["rent-and-utilities", "rent-and-utilities-rent", "rent-and-utilities-gas-and-electricity", "rent-and-utilities-water", "loan-payments-mortgage-payment", "medical-dental-care", "general-services-insurance", "government-and-non-profit-tax-payment"]) expect(system(s), s).toBe(true);
  });
  it("leaves what someone can choose to pay less for", () => {
    for (const s of ["rent-and-utilities-telephone", "rent-and-utilities-internet-and-cable", "subscriptions", "food-and-drink-restaurant", "food-and-drink-groceries", "general-merchandise", "transportation-gas", "general-services"]) expect(system(s), s).toBe(false);
  });
  it("reads the name of a category someone made", () => {
    for (const n of ["Rent", "Hydro", "Car insurance", "Daycare", "Property tax", "Water"]) expect(own(n), n).toBe(true);
    for (const n of ["Car rental", "Water sports", "Taxis", "Parents", "Hobbies"]) expect(own(n), n).toBe(false);
  });
  it("counts one they put under a fixed group, except phone and internet", () => {
    expect(own("Apartment", "rent-and-utilities")).toBe(true);
    expect(own("Cell phone", "rent-and-utilities")).toBe(false);
    expect(own("Apartment", "travel")).toBe(false);
  });
});
