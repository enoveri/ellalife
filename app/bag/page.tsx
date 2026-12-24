import type {Metadata} from "next";
import {BagView} from "@/components/bag-view";
import {listProducts} from "@/lib/shop";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "Your bag"};
export default async function Bag() {
  return <BagView products={await listProducts()} />;
}
