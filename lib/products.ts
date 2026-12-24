/** A product as the shop shows it. Ella manages them in Studio, Shop. */
export type Product = {id: string; name: string; category: string; description: string; price: number; image: string | null; /** How many are left, or null when Ella doesn't count this product. */ left: number | null; featured: boolean};
export const money = (n: number) => "UGX " + n.toLocaleString("en-UG");
