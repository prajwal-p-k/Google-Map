// import { OrderLocation } from "./GoogleMapComponent";
// import {
//   OrderLocationDto,
//   OptimizeRouteRequestDto,
//   DriverForOptimizeDto,
//   LatLng,
// } from "./routeTypes";
// import orderServices from "../../services/orders/orderservice";
// import { DriverInfoDto } from "../../models/Delivery-Executive/DeliveryExecutive";
// import { pickDrivers } from "./DriverPicker";

// export type OrderLocationWithSeq = OrderLocation & { sequence?: number };

// export type OptimizedDriverRoute = {
//   driverId: number;
//   driverName: string;
//   color?: string;  
//   phonenumber: string;
//   start?: LatLng;
//   end?: LatLng;
//   stops: OrderLocationWithSeq[]; 
//   totalDistanceKm?: number;
// };

// function parseLatLng(value?: string | null): LatLng {
//   if (!value) throw new Error("Missing lat/lng string.");
//   const parts = value.split(/[, ]+/).map((s) => s.trim()).filter(Boolean);
//   if (parts.length < 2) throw new Error(`Invalid lat/lng string: "${value}"`);
//   const lat = Number(parts[0]);
//   const lng = Number(parts[1]);
//   if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
//     throw new Error(`Invalid lat/lng numbers: "${value}"`);
//   }
//   return { lat, lng };
// }

// export async function getOptimizedRoutesForDrivers(
//   locations: OrderLocation[]
// ): Promise<OptimizedDriverRoute[] | null> {
//   if (locations.length < 2) return null;

//   // const selectedDrivers: DriverInfoDto[] | null = await pickDrivers();
//     const totalTaxable = locations.reduce((sum, loc) => {
//     const t = (loc as any).taxableAmount; // if your OrderLocation doesn't have this field yet
//     return sum + (typeof t === "number" ? t : 0);
//   }, 0);

//   const orderIds = Array.from(new Set(locations.map((l) => String(l.orderId || ""))));

//   const selectedDrivers: DriverInfoDto[] | null = await pickDrivers({
//   selectionCount: locations.length, 
//   taxableAmount: totalTaxable, 
//   orderIds,
// });
//   console.log("Driver selected:", selectedDrivers);
//   if (!selectedDrivers || selectedDrivers.length === 0) return null;

//   let drivers: DriverForOptimizeDto[];
//   try {
//     drivers = selectedDrivers.map((d) => ({
//       driverId: d.driverId,
//       desiriUserId: d.desiriUserId,
//       name: d.name,
//       phonenumber: d.phonenumber,
//       color: d.color ,
//       start: parseLatLng(d.startLocation),
//       end: parseLatLng(d.endLocation),
//     }));
//   } catch (e) {
//     console.error("Invalid driver coordinates:", e);
//     return null;
//   }

//   const dtoLocations: OrderLocationDto[] = locations.map((loc) => ({
//     lat: loc.lat,
//     lng: loc.lng,
//     orderId: loc.orderId,
//     customerName: loc.customerName,
//     amount: loc.amount,
//     taxableAmount: loc.taxableAmount ?? 0,
//     sequence: (loc as OrderLocationWithSeq).sequence ?? 0,
//     totalDistanceKm: loc.totalDistanceKm ?? 0,
//   }));

//   const payload: OptimizeRouteRequestDto = { drivers, locations: dtoLocations };

//   try {
//     console.log("Sending to backend for optimization:", payload);
//     const resp = await orderServices.orderoptimized(payload);
//     console.log("Optimized route received:", resp);

//     const routesRaw = Array.isArray(resp?.routes) ? resp.routes : [];
//     const routes: OptimizedDriverRoute[] = routesRaw.map((r: any) => ({
//       driverId: r.driverId,
//       driverName: r.driverName,
//        color: r.color ?? r.Color ?? undefined,
//        phonenumber: r.phonenumber ?? r.Phonenumber ?? "",
//        start: r.start
//   ? { lat: Number(r.start.lat ?? r.start.Lat), lng: Number(r.start.lng ?? r.start.Lng) }
//   : undefined,
// end: r.end
//   ? { lat: Number(r.end.lat ?? r.end.Lat), lng: Number(r.end.lng ?? r.end.Lng) }
//   : undefined,
//       stops: (Array.isArray(r.stops) ? r.stops : []).map((s: any) => ({
//         lat: Number(s.lat),
//         lng: Number(s.lng),
//         orderId: s.orderId,
//         customerName: s.customerName,
//         sequence: Number(s.sequence ?? 0),
//         totalDistanceKm: Number(s.totalDistanceKm ?? 0),
//       })),
//        totalDistanceKm: Number(r.totalDistanceKm ?? 0),
//     }));

//     if (routes.length === 0) return null;
//     return routes;
//   } catch (error) {
//     console.error("Error optimizing route:", error);
//     return null;
//   }
// }





// getOptimizedRoute.ts
// import { OrderLocation } from "./GoogleMapComponent";
import type { OrderLocation } from "./InfoPopup";
import {
  OrderLocationDto,
  OptimizeRouteRequestDto,
  DriverForOptimizeDto,
  LatLng,
} from "./routeTypes";
import orderServices from "../../services/orders/orderservice";
import { DriverInfoDto } from "../../models/Delivery-Executive/DeliveryExecutive";
import { pickDrivers } from "./DriverPicker";

/* ───────────────── Types ───────────────── */

export type OrderLocationWithSeq = OrderLocation & {
  sequence?: number;
  amount?: number;
  taxableAmount?: number;
  totalDistanceKm?: number;
};

export type OptimizedDriverRoute = {
  driverId: number;
  driverName: string;
  color?: string;
  phonenumber: string;
  start?: LatLng;
  end?: LatLng;
  stops: OrderLocationWithSeq[];
  totalDistanceKm?: number;

  // NEW: per-driver totals computed by matching stop.orderId -> original locations
  totalAmount?: number;
  totalTaxableAmount?: number;
};

/* ───────────────── Helpers ───────────────── */

function parseLatLng(value?: string | null): LatLng {
  if (!value) throw new Error("Missing lat/lng string.");
  const parts = value.split(/[, ]+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) throw new Error(`Invalid lat/lng string: "${value}"`);
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error(`Invalid lat/lng numbers: "${value}"`);
  }
  return { lat, lng };
}

const idKey = (id: unknown) => String(id ?? "");

/* ───────────────── Main ───────────────── */

export async function getOptimizedRoutesForDrivers(
  locations: OrderLocation[]
): Promise<OptimizedDriverRoute[] | null> {
  if (locations.length < 2) return null;

  // Build quick lookups by orderId (from original selection)
  const amountById = new Map<string, number>();
  const taxableById = new Map<string, number>();
  for (const loc of locations) {
    const key = idKey(loc.orderId);
    if (!key) continue;
    amountById.set(key, Number((loc as any).amount ?? 0));
    taxableById.set(key, Number((loc as any).taxableAmount ?? 0));
  }

  // Aggregate for driver picker context (if your picker uses these)
  const totalTaxable = [...taxableById.values()].reduce((s, v) => s + v, 0);
  const orderIds = Array.from(new Set(locations.map((l) => idKey(l.orderId))));

  const selectedDrivers: DriverInfoDto[] | null = await pickDrivers({
    selectionCount: locations.length,
    taxableAmount: totalTaxable,
    orderIds,
  });

  console.log("Driver selected:", selectedDrivers);
  if (!selectedDrivers || selectedDrivers.length === 0) return null;

  let drivers: DriverForOptimizeDto[];
  try {
    drivers = selectedDrivers.map((d) => ({
      driverId: d.driverId,
      desiriUserId: d.desiriUserId,
      name: d.name,
      phonenumber: d.phonenumber,
      color: d.color,
      start: parseLatLng(d.startLocation),
      end: parseLatLng(d.endLocation),
    }));
  } catch (e) {
    console.error("Invalid driver coordinates:", e);
    return null;
  }

  const dtoLocations: OrderLocationDto[] = locations.map((loc) => ({
    lat: loc.lat,
    lng: loc.lng,
    orderId: loc.orderId,
    customerName: loc.customerName,
    amount: (loc as any).amount,                  // keep original amount if present
    taxableAmount: (loc as any).taxableAmount ?? 0,
    sequence: (loc as OrderLocationWithSeq).sequence ?? 0,
    totalDistanceKm: (loc as any).totalDistanceKm ?? 0,
  }));

  const payload: OptimizeRouteRequestDto = { drivers, locations: dtoLocations };

  try {
    console.log("Sending to backend for optimization:", payload);
    const resp = await orderServices.orderoptimized(payload);
    console.log("Optimized route received:", resp);

    const routesRaw = Array.isArray(resp?.routes) ? resp.routes : [];

    const routes: OptimizedDriverRoute[] = routesRaw.map((r: any) => {
      const stopsRaw = Array.isArray(r.stops) ? r.stops : [];

      // Enrich stops with amounts from our lookup (fallback to server fields if provided)
      const stops: OrderLocationWithSeq[] = stopsRaw.map((s: any) => {
        const key = idKey(s.orderId);
        const amount = amountById.get(key) ?? Number(s.amount ?? 0) ?? 0;
        const taxableAmount = taxableById.get(key) ?? Number(s.taxableAmount ?? 0) ?? 0;

        return {
          lat: Number(s.lat),
          lng: Number(s.lng),
          orderId: s.orderId,
          customerName: s.customerName,
          sequence: Number(s.sequence ?? 0),
          totalDistanceKm: Number(s.totalDistanceKm ?? 0),
          amount,
          taxableAmount,
        };
      });

      // Per-driver totals
      const totalAmount = stops.reduce((sum, s) => sum + Number(s.amount ?? 0), 0);
      const totalTaxableAmount = stops.reduce((sum, s) => sum + Number(s.taxableAmount ?? 0), 0);

      const route: OptimizedDriverRoute = {
        driverId: Number(r.driverId),
        driverName: r.driverName,
        color: r.color ?? r.Color ?? undefined,
        phonenumber: r.phonenumber ?? r.Phonenumber ?? "",
        start: r.start
          ? { lat: Number(r.start.lat ?? r.start.Lat), lng: Number(r.start.lng ?? r.start.Lng) }
          : undefined,
        end: r.end
          ? { lat: Number(r.end.lat ?? r.end.Lat), lng: Number(r.end.lng ?? r.end.Lng) }
          : undefined,
        stops,
        totalDistanceKm: Number(r.totalDistanceKm ?? 0),
        totalAmount,
        totalTaxableAmount,
      };

      // Console summary per driver
      console.log(
        `Driver ${route.driverName}: Orders=${stops.length}, ` +
          `Distance=${(route.totalDistanceKm ?? 0).toFixed(2)} km, ` +
          `Total Amount=₹${totalAmount.toFixed(2)} (Taxable=₹${totalTaxableAmount.toFixed(2)})`
      );

      return route;
    });

    if (routes.length === 0) return null;
    return routes;
  } catch (error) {
    console.error("Error optimizing route:", error);
    return null;
  }
}

/* ───────────────── Optional helper ───────────────── */

export function getTotalsForDriver(
  routes: OptimizedDriverRoute[] | null | undefined,
  driverId: number
) {
  const r = routes?.find((x) => x.driverId === driverId);
  return {
    totalAmount: r?.totalAmount ?? 0,
    totalTaxableAmount: r?.totalTaxableAmount ?? 0,
    orderCount: r?.stops?.length ?? 0,
    distanceKm: r?.totalDistanceKm ?? 0,
  };
}


