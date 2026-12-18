import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Badge, Empty, ErrorNote, Panel, ROW_HOVER, SkeletonList, Stack, Table } from "./ui";

/**
 * Ads › Places (2026-12-18; buyer repo migration 20261218100000, documentation/ad-rotation-personalised-plan-2026-12-18.md).
 * Per place and group of categories: how many campaigns run, the limit, and the views the least, middle and most shown of
 * them had there in 7 days. It answers two questions: do campaigns get their turns (the least shown isn't far behind the
 * most), and is a place filling up. Read through admin_ad_places() (super admins, ads moderators, support).
 */

/** Where each place is, as buyers see it; the ids are admin.ad_places (the buyer app's src/lib/adSlots.ts). */
const PLACES: Record<string, string> = {
  newArrivalsSponsored: "New Arrivals · Featured products",
  newArrivalsBrandPicks: "New Arrivals · Brand Picks",
  trendsSponsored: "Trends · Featured products",
  saleSponsored: "Sale · Featured deals",
  forYouSponsored: "For You · Related To Recent Views",
  followingBrands: "Following · Looking for New Brands?",
  followingPopular: "Following · Most popular",
  searchSponsored: "Search · Featured products",
  searchResultsSponsored: "Search results · Featured products",
  productPage: "A listing's page · Featured products",
};

/** A group is a buyer interest (the buyer app's src/lib/buyerCategories.ts), or a main category none covers. */
const GROUPS: Record<string, string> = {
  fabrics: "Fabrics", "womens-clothing": "Women's Clothing", "mens-clothing": "Men's Clothing", cosmetics: "Cosmetics",
  "unisex-clothing": "Unisex Clothing", kidswear: "Kidswear", accessories: "Accessories", "labels-tags": "Labels & Tags",
  "it-software": "IT & Software", "raw-materials": "Raw Materials", packaging: "Packaging",
  "trims-accessories": "Trims & Accessories", "fashion-designer": "Fashion Designer", "marketing-pr": "Marketing & PR",
  freelancers: "Freelance", exporter: "Exporter", photography: "Photography",
};

/** At most this many times a place's size run in one group (admin.ad_cap_multiple(), switch ad_place_cap; Mitra, 2026-12-18). */
const LIMIT = 5;

interface PlaceRow {
  place: string; size: number; capped: boolean; grp: string; group_name: string | null;
  running: number; least_views: number; middle_views: number; most_views: number;
}

const n = (v: number) => Number(v).toLocaleString("en-IN");

export default function AdPlaces() {
  const places = useQuery({
    queryKey: ["ads", "places"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_ad_places");
      if (error) throw new Error(error.message);
      return (data ?? []) as PlaceRow[];
    },
  });
  if (places.isLoading) return <SkeletonList rows={3} height="h-40" />;
  if (places.error) return <ErrorNote message={(places.error as Error).message} />;
  const rows = places.data ?? [];
  if (rows.length === 0) return <Empty>No campaign is running in the app.</Empty>;

  return (
    <Stack>
      {Object.entries(PLACES).map(([id, label]) => {
        const all = rows.find((r) => r.place === id && r.grp === "*");
        const groups = rows.filter((r) => r.place === id && r.grp !== "*");
        if (!all) return null;
        return (
          <Panel
            key={id}
            title={label}
            description={`${n(all.running)} campaign${all.running === 1 ? "" : "s"} share ${all.size} cards. A buyer sees the ones that match them, the least shown first.${all.capped ? ` At most ${all.size * LIMIT} run in one group of categories.` : ""}`}
          >
            <Table head={["Categories", "Running", "Least views, 7 days", "Middle", "Most"]}>
              {groups.map((r) => (
                <tr key={r.grp} className={ROW_HOVER}>
                  <td className="px-3 py-2.5 text-ink">{GROUPS[r.grp] ?? r.group_name ?? r.grp}</td>
                  <td className="px-3 py-2.5">
                    <span className="tabular-nums">{n(r.running)}</span>{" "}
                    {r.capped && r.running >= r.size * LIMIT ? <Badge tone="critical">full</Badge>
                      : r.capped && r.running >= r.size * (LIMIT - 1) ? <Badge tone="caution">filling up</Badge> : null}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">{n(r.least_views)}</td>
                  <td className="px-3 py-2.5 tabular-nums">{n(r.middle_views)}</td>
                  <td className="px-3 py-2.5 tabular-nums">{n(r.most_views)}</td>
                </tr>
              ))}
            </Table>
          </Panel>
        );
      })}
    </Stack>
  );
}
